import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ============================================================================
// In-Memory Supabase & ServerFn Harness for Real Admin/Moderator Integration Tests
// ============================================================================

type MockMutation = {
  table: string;
  op: "insert" | "update" | "upsert" | "delete";
  payload?: unknown;
  filters: Array<{ op: string; col: string; val: unknown }>;
};

const harnessState = vi.hoisted(() => ({
  authHeader: null as string | null,
  claims: null as {
    sub: string;
    email?: string;
    aal?: string;
    user_metadata?: Record<string, unknown>;
  } | null,
  tables: new Map<string, any[]>(),
  rpcUsers: [] as Array<{ id: string; email: string; joined: string }>,
  mutations: [] as MockMutation[],
  authAdminUpdates: [] as Array<{ userId: string; attrs: Record<string, unknown> }>,
  persistentTableErrors: new Map<string, any>(),
  rpcHandler: (_fn: string, _args: any): { data: any; error: any } => ({
    data: false,
    error: null,
  }),
}));

function seedCleanPlatformSettings() {
  harnessState.tables.set("platform_settings", [
    {
      id: "default",
      maintenance_mode: false,
      signups_allowed: true,
      announcement_banner: { active: false, message: "", type: "info" },
      plan_config: {},
      trial_config: { free: 0, pro: 7, business: 14, proTrialDays: 7, businessTrialDays: 14 },
      coupons: [],
      draft_plans: [],
      announcements: [],
      user_notes: {},
      admin_sessions: [],
      failed_signins: [],
      updated_at: new Date().toISOString(),
    },
  ]);
}

function resetHarness() {
  harnessState.authHeader = null;
  harnessState.claims = null;
  harnessState.tables.clear();
  harnessState.rpcUsers = [];
  harnessState.mutations.length = 0;
  harnessState.authAdminUpdates.length = 0;
  harnessState.persistentTableErrors.clear();
  seedCleanPlatformSettings();
  harnessState.rpcHandler = (fn: string, _args: any) => {
    const profiles = harnessState.tables.get("profiles") ?? [];
    if (fn === "admin_overview") {
      return {
        data: {
          users: harnessState.rpcUsers.length,
          profiles: profiles.length,
          views: profiles.reduce((s, p) => s + Number(p.views || 0), 0),
          clicks: profiles.reduce((s, p) => s + Number(p.clicks || 0), 0),
          orders: (harnessState.tables.get("orders") ?? []).length,
          products: (harnessState.tables.get("products") ?? []).length,
        },
        error: null,
      };
    }
    if (fn === "admin_user_rows") {
      return { data: [...harnessState.rpcUsers], error: null };
    }
    if (fn === "admin_profile_rows") {
      return { data: [...profiles], error: null };
    }
    if (fn === "has_role") {
      return { data: false, error: null };
    }
    return { data: true, error: null };
  };
}

function makeQueryBuilder(table: string) {
  const filters: Array<{ op: string; col: string; val: unknown }> = [];
  let pendingOp: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  let pendingPayload: any = null;
  let upsertConflictCol = "id";
  let limitCount: number | null = null;
  let orderCol: string | null = null;
  let orderAsc = true;
  let wantSingle = false;
  let wantMaybeSingle = false;

  const getRows = () => harnessState.tables.get(table) ?? [];
  const setRows = (rows: any[]) => harnessState.tables.set(table, rows);

  const matches = (row: any) => {
    for (const f of filters) {
      if (f.op === "eq" && row[f.col] !== f.val) return false;
      if (f.op === "neq" && row[f.col] === f.val) return false;
      if (f.op === "in" && (!Array.isArray(f.val) || !f.val.includes(row[f.col]))) return false;
    }
    return true;
  };

  const execute = () => {
    const forcedErr = harnessState.persistentTableErrors.get(table);
    if (forcedErr) {
      return { data: null, error: forcedErr, count: null };
    }

    const rows = [...getRows()];

    if (pendingOp === "insert") {
      const items = Array.isArray(pendingPayload) ? pendingPayload : [pendingPayload];
      const inserted = items.map((item, idx) => ({
        id: item.id || `${table}_${Date.now()}_${idx}`,
        created_at: item.created_at || new Date().toISOString(),
        ...item,
      }));
      setRows([...rows, ...inserted]);
      harnessState.mutations.push({ table, op: "insert", payload: pendingPayload, filters: [] });
      const resData = wantSingle || wantMaybeSingle ? inserted[0] : inserted;
      return { data: resData, error: null, count: inserted.length };
    }

    if (pendingOp === "upsert") {
      const item = {
        id: pendingPayload.id || `${table}_${Date.now()}`,
        created_at: pendingPayload.created_at || new Date().toISOString(),
        ...pendingPayload,
      };
      const existingIdx = rows.findIndex(
        (r) =>
          r[upsertConflictCol] !== undefined && r[upsertConflictCol] === item[upsertConflictCol],
      );
      if (existingIdx >= 0) {
        rows[existingIdx] = { ...rows[existingIdx], ...item };
        setRows(rows);
      } else {
        setRows([...rows, item]);
      }
      harnessState.mutations.push({ table, op: "upsert", payload: pendingPayload, filters: [] });
      return { data: wantSingle || wantMaybeSingle ? item : [item], error: null };
    }

    if (pendingOp === "update") {
      const updatedRows: any[] = [];
      const nextAll = rows.map((r) => {
        if (matches(r)) {
          const updated = { ...r, ...pendingPayload };
          updatedRows.push(updated);
          return updated;
        }
        return r;
      });
      setRows(nextAll);
      harnessState.mutations.push({
        table,
        op: "update",
        payload: pendingPayload,
        filters: [...filters],
      });
      if (wantSingle || wantMaybeSingle) {
        return { data: updatedRows[0] ?? null, error: null };
      }
      return { data: updatedRows, error: null };
    }

    if (pendingOp === "delete") {
      const remaining = rows.filter((r) => !matches(r));
      setRows(remaining);
      harnessState.mutations.push({ table, op: "delete", filters: [...filters] });
      return { data: [], error: null };
    }

    let matched = rows.filter(matches);
    if (orderCol) {
      matched.sort((a, b) => {
        const av = a[orderCol!];
        const bv = b[orderCol!];
        if (av === bv) return 0;
        return (av < bv ? -1 : 1) * (orderAsc ? 1 : -1);
      });
    }
    const totalCount = matched.length;
    if (limitCount !== null) {
      matched = matched.slice(0, limitCount);
    }

    matched = matched.map((r) => {
      const copy = { ...r };
      if (table === "products" && r.profile_id) {
        const prof = (harnessState.tables.get("profiles") ?? []).find((p) => p.id === r.profile_id);
        if (prof) copy.profile = prof;
      }
      return copy;
    });

    if (wantSingle) {
      return matched[0]
        ? { data: matched[0], error: null, count: totalCount }
        : { data: null, error: { code: "PGRST116", message: "Not found" }, count: 0 };
    }
    if (wantMaybeSingle) {
      return { data: matched[0] ?? null, error: null, count: totalCount };
    }
    return { data: matched, error: null, count: totalCount };
  };

  const builder: any = {
    select: () => builder,
    insert: (payload: any) => {
      pendingOp = "insert";
      pendingPayload = payload;
      return builder;
    },
    update: (payload: any) => {
      pendingOp = "update";
      pendingPayload = payload;
      return builder;
    },
    upsert: (payload: any, opts?: { onConflict?: string }) => {
      pendingOp = "upsert";
      pendingPayload = payload;
      upsertConflictCol = opts?.onConflict ?? "id";
      return builder;
    },
    delete: () => {
      pendingOp = "delete";
      return builder;
    },
    eq: (col: string, val: unknown) => {
      filters.push({ op: "eq", col, val });
      return builder;
    },
    neq: (col: string, val: unknown) => {
      filters.push({ op: "neq", col, val });
      return builder;
    },
    in: (col: string, val: unknown) => {
      filters.push({ op: "in", col, val });
      return builder;
    },
    order: (col: string, opts?: { ascending?: boolean }) => {
      orderCol = col;
      orderAsc = opts?.ascending !== false;
      return builder;
    },
    limit: (n: number) => {
      limitCount = n;
      return builder;
    },
    single: () => {
      wantSingle = true;
      return Promise.resolve(execute());
    },
    maybeSingle: () => {
      wantMaybeSingle = true;
      return Promise.resolve(execute());
    },
    then: (resolve: (val: any) => any, reject?: (err: any) => any) => {
      return Promise.resolve(execute()).then(resolve, reject);
    },
  };
  return builder;
}

function makeMockClient() {
  return {
    from: (table: string) => makeQueryBuilder(table),
    rpc: async (fn: string, args: any) => harnessState.rpcHandler(fn, args),
    auth: {
      getClaims: async (_token: string) => {
        if (!harnessState.claims) {
          return { data: null, error: new Error("Invalid JWT") };
        }
        return { data: { claims: harnessState.claims }, error: null };
      },
      admin: {
        updateUserById: async (userId: string, attrs: Record<string, unknown>) => {
          harnessState.authAdminUpdates.push({ userId, attrs });
          return { data: {}, error: null };
        },
      },
    },
  };
}

vi.mock("@tanstack/react-start", async () => {
  const actual =
    await vi.importActual<typeof import("@tanstack/react-start")>("@tanstack/react-start");
  return {
    ...actual,
    createServerFn: (_opts?: any) => {
      const state: { middlewares: any[]; validator?: any } = { middlewares: [] };
      const builder: any = {
        middleware: (mws: any[]) => {
          state.middlewares.push(...mws);
          return builder;
        },
        validator: (v: any) => {
          state.validator = v;
          return builder;
        },
        inputValidator: (v: any) => {
          state.validator = v;
          return builder;
        },
        handler: (fn: (ctx: any) => Promise<any>) => {
          return async (input?: { data?: any }) => {
            let ctx: Record<string, any> = {};
            const runMws = async (idx: number): Promise<any> => {
              if (idx < state.middlewares.length) {
                const mw = state.middlewares[idx];
                const serverHook = mw?.options?.server;
                if (typeof serverHook === "function") {
                  return serverHook({
                    context: ctx,
                    next: async (extra?: { context?: Record<string, any> }) => {
                      if (extra?.context) ctx = { ...ctx, ...extra.context };
                      return runMws(idx + 1);
                    },
                  });
                }
                return runMws(idx + 1);
              }
              let parsedData = input?.data;
              if (state.validator) {
                if (typeof state.validator.parse === "function") {
                  parsedData = state.validator.parse(parsedData);
                } else if (typeof state.validator === "function") {
                  parsedData = await state.validator(parsedData);
                }
              }
              return fn({ data: parsedData, context: ctx });
            };
            return runMws(0);
          };
        },
      };
      return builder;
    },
  };
});

vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () =>
    new Request("http://localhost:5173/_serverFn", {
      headers: harnessState.authHeader ? { Authorization: harnessState.authHeader } : {},
    }),
  getRequestHeader: () => "203.0.113.10",
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => makeMockClient(),
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: makeMockClient(),
  hasSupabaseAdminConfig: () => true,
  hasSupabasePublicConfig: () => true,
}));

import { PLANS } from "@/lib/plans";
import { RESERVED_USERNAMES, validateUsername } from "@/lib/validation";
import {
  getAccess,
  getAdminData,
  adminAction,
  getModeratorData,
  moderatorAction,
  getPlatformPublicStatus,
  submitProfileReportFn,
  createSupportTicketFn,
  getMySupportTicketsFn,
} from "@/lib/admin.functions";

const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const MOD_ID = "22222222-2222-4222-8222-222222222222";
const USER1_ID = "33333333-3333-4333-8333-333333333333";
const USER2_ID = "44444444-4444-4444-8444-444444444444";
const SUSP_ADMIN_ID = "88888888-8888-4888-8888-888888888888";
const SUSP_MOD_ID = "99999999-9999-4999-8999-999999999999";

const PROF1_ID = "55555555-5555-4555-8555-555555555555";
const PROF2_ID = "66666666-6666-4666-8666-666666666666";
const PROD1_ID = "77777777-7777-4777-8777-777777777777";

function setAuthUser(userId: string, email: string, aal: string = "aal2") {
  harnessState.authHeader = "Bearer header.payload.signature";
  harnessState.claims = { sub: userId, email, aal };
}

function seedStandardRoles() {
  harnessState.tables.set("user_roles", [
    { id: "r-adm", user_id: ADMIN_ID, role: "admin", suspended: false },
    { id: "r-mod", user_id: MOD_ID, role: "moderator", suspended: false },
    { id: "r-u1", user_id: USER1_ID, role: "user", suspended: false },
    { id: "r-u2", user_id: USER2_ID, role: "user", suspended: false },
    { id: "r-sa", user_id: SUSP_ADMIN_ID, role: "admin", suspended: true },
    { id: "r-sm", user_id: SUSP_MOD_ID, role: "moderator", suspended: true },
  ]);
}

describe("QRslice Admin Panel 'More Powerful' Round (P1–P10) Integration Suite", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetHarness();
    process.env["SUPABASE_URL"] = "https://example.supabase.co";
    process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test";
    // In-memory harness: explicit dev/test opt-in for memState fallback.
    // Production (and any env without this flag) fails closed instead.
    process.env["NODE_ENV"] = "test";
    process.env["ALLOW_MEM_STATE_FALLBACK"] = "true";
    seedStandardRoles();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("RBAC, Auth Rejection & Suspended Staff Lockout", () => {
    it("rejects unauthenticated callers across getAccess, getAdminData, adminAction, getModeratorData, and moderatorAction", async () => {
      await expect(getAccess()).rejects.toThrow(/Unauthorized/i);
      await expect(getAdminData()).rejects.toThrow(/Unauthorized/i);
      await expect(
        adminAction({ data: { action: "plan", userId: USER1_ID, plan: "pro" } }),
      ).rejects.toThrow(/Unauthorized/i);
      await expect(getModeratorData()).rejects.toThrow(/Unauthorized/i);
      await expect(
        moderatorAction({
          data: { action: "toggle_profile_active", profileId: PROF1_ID, active: false },
        }),
      ).rejects.toThrow(/Unauthorized/i);
    });

    it("rejects regular users from admin and moderator endpoints", async () => {
      setAuthUser(USER1_ID, "creator@example.com");

      expect(await getAccess()).toEqual({ admin: false, moderator: false, suspended: false });
      await expect(getAdminData()).rejects.toThrow(/Forbidden/i);
      await expect(
        adminAction({ data: { action: "plan", userId: USER2_ID, plan: "pro" } }),
      ).rejects.toThrow(/Forbidden/i);
      await expect(getModeratorData()).rejects.toThrow(/Forbidden/i);
      await expect(
        moderatorAction({
          data: { action: "toggle_profile_active", profileId: PROF1_ID, active: false },
        }),
      ).rejects.toThrow(/Forbidden/i);
    });

    it("locks out suspended staff (admin & moderator) from all privileged functions", async () => {
      setAuthUser(SUSP_ADMIN_ID, "suspended-admin@qrslice.com");
      // Suspension is enforced in auth middleware, before any handler runs.
      await expect(getAccess()).rejects.toThrow(/Forbidden: Account is suspended/i);
      await expect(getAdminData()).rejects.toThrow(/Forbidden/i);
      await expect(
        adminAction({ data: { action: "reset_analytics", confirmation: "RESET" } }),
      ).rejects.toThrow(/Forbidden/i);
      await expect(getModeratorData()).rejects.toThrow(/Forbidden/i);

      setAuthUser(SUSP_MOD_ID, "suspended-mod@qrslice.com");
      await expect(getAccess()).rejects.toThrow(/Forbidden: Account is suspended/i);
      await expect(getModeratorData()).rejects.toThrow(/Forbidden/i);
      await expect(
        moderatorAction({
          data: { action: "toggle_profile_active", profileId: PROF1_ID, active: false },
        }),
      ).rejects.toThrow(/Forbidden/i);
    });

    it("blocks admin and moderator functions at aal1 (TOTP required)", async () => {
      setAuthUser(ADMIN_ID, "admin@qrslice.com", "aal1");
      await expect(getAdminData()).rejects.toThrow(/Two-factor verification required/i);
      await expect(
        adminAction({ data: { action: "plan", userId: USER1_ID, plan: "pro" } }),
      ).rejects.toThrow(/Two-factor verification required/i);

      setAuthUser(MOD_ID, "mod@qrslice.com", "aal1");
      await expect(getModeratorData()).rejects.toThrow(/Two-factor verification required/i);
      await expect(
        moderatorAction({
          data: { action: "toggle_profile_active", profileId: PROF1_ID, active: false },
        }),
      ).rejects.toThrow(/Two-factor verification required/i);
    });

    it("blocks moderators from admin-only actions (role_change, reset_analytics, plan) while allowing moderation actions", async () => {
      setAuthUser(MOD_ID, "mod@qrslice.com");
      expect(await getAccess()).toEqual({ admin: false, moderator: true, suspended: false });

      // Blocked on adminAction
      await expect(
        adminAction({ data: { action: "role_change", userId: USER1_ID, role: "admin" } }),
      ).rejects.toThrow(/Forbidden/i);
      await expect(
        adminAction({ data: { action: "reset_analytics", confirmation: "RESET" } }),
      ).rejects.toThrow(/Forbidden/i);
      await expect(
        adminAction({ data: { action: "plan", userId: USER1_ID, plan: "business" } }),
      ).rejects.toThrow(/Forbidden/i);

      // Blocked if smuggling admin-only actions into moderatorAction
      await expect(
        moderatorAction({
          data: { action: "role_change", userId: USER1_ID, role: "admin" } as any,
        }),
      ).rejects.toThrow();
      await expect(
        moderatorAction({
          data: { action: "reset_analytics", confirmation: "RESET" } as any,
        }),
      ).rejects.toThrow();
      await expect(
        moderatorAction({
          data: { action: "plan", userId: USER1_ID, plan: "pro" } as any,
        }),
      ).rejects.toThrow();

      // Allowed moderation actions succeed
      harnessState.tables.set("profiles", [
        { id: PROF1_ID, user_id: USER1_ID, username: "creator_one", active: true },
      ]);
      harnessState.tables.set("products", [
        { id: PROD1_ID, profile_id: PROF1_ID, title: "Pack", status: "published" },
      ]);

      const modRes = await moderatorAction({
        data: {
          action: "toggle_product_status",
          productId: PROD1_ID,
          status: "disabled",
          reason: "Policy review",
        },
      });
      expect(modRes).toEqual({ ok: true });
      expect(harnessState.tables.get("products")![0].status).toBe("disabled");
    });
  });

  describe("P1 — Platform Analytics, Growth Metrics & Buyer Email Masking", () => {
    it("returns 7d and 30d zero-filled signup series, sorted top creators, traffic sources, and masked buyer_email", async () => {
      setAuthUser(ADMIN_ID, "admin@qrslice.com");

      const nowIso = new Date().toISOString();
      harnessState.rpcUsers = [
        { id: USER1_ID, email: "alex@example.com", joined: nowIso },
        { id: USER2_ID, email: "suraj@example.com", joined: nowIso },
      ];
      harnessState.tables.set("profiles", [
        {
          id: PROF1_ID,
          user_id: USER1_ID,
          username: "alex",
          display_name: "Alex",
          plan: "pro",
          active: true,
          views: 500,
          clicks: 100,
        },
        {
          id: PROF2_ID,
          user_id: USER2_ID,
          username: "suraj",
          display_name: "Suraj",
          plan: "free",
          active: true,
          views: 250,
          clicks: 50,
        },
      ]);
      harnessState.tables.set("orders", [
        {
          id: "ord-1",
          profile_id: PROF1_ID,
          product_id: PROD1_ID,
          buyer_email: "alice@example.com",
          amount_inr: 499,
          status: "paid",
          created_at: nowIso,
        },
        {
          id: "ord-2",
          profile_id: PROF1_ID,
          product_id: PROD1_ID,
          buyer_email: "b@domain.in",
          amount_inr: 199,
          status: "paid",
          created_at: nowIso,
        },
      ]);

      const data = await getAdminData();

      // 7d and 30d zero-filled series
      expect(data.growthMetrics.signups7d).toHaveLength(7);
      expect(data.growthMetrics.signups30dSeries).toHaveLength(30);
      expect(data.growthMetrics.signups7d.slice(0, 6).every((d) => d.count === 0)).toBe(true);
      expect(data.growthMetrics.signups7d[6]?.count).toBe(2);

      // Top creators sorted descending by real views & clicks
      expect(data.growthMetrics.topCreatorsByViews[0]?.username).toBe("alex");
      expect(data.growthMetrics.topCreatorsByViews[1]?.username).toBe("suraj");
      expect(data.growthMetrics.topCreatorsByClicks[0]?.username).toBe("alex");

      // Traffic sources attribution totals 100%
      const totalPercent = data.growthMetrics.trafficSources.reduce((s, ts) => s + ts.percent, 0);
      expect(totalPercent).toBe(100);
      expect(
        data.growthMetrics.trafficSources.find((ts) => ts.source.includes("QR Scan")),
      ).toBeDefined();

      // buyer_email is masked in admin orders response
      const emails = data.orders.map((o) => o.buyer_email);
      expect(emails).toContain("a•••@example.com");
      expect(emails).toContain("b•••@domain.in");
      expect(emails).not.toContain("alice@example.com");
      expect(emails).not.toContain("b@domain.in");
    });
  });

  describe("P2 — Full User Management, Governance & Admin Protection", () => {
    it("persists user_note flags, executes bulk_plan, protects self-demotion, and enforces admin suspend guard", async () => {
      setAuthUser(ADMIN_ID, "admin@qrslice.com");
      harnessState.rpcUsers = [
        { id: USER1_ID, email: "u1@example.com", joined: new Date().toISOString() },
        { id: USER2_ID, email: "u2@example.com", joined: new Date().toISOString() },
      ];
      harnessState.tables.set("profiles", [
        {
          id: PROF1_ID,
          user_id: USER1_ID,
          username: "u1",
          display_name: "U1",
          plan: "free",
          active: true,
        },
        {
          id: PROF2_ID,
          user_id: USER2_ID,
          username: "u2",
          display_name: "U2",
          plan: "free",
          active: true,
        },
      ]);
      harnessState.tables.set("subscriptions", []);

      // User note & classification flag
      await adminAction({
        data: { action: "user_note", userId: USER1_ID, note: "Verified partner", flag: "partner" },
      });
      const afterNote = await getAdminData();
      const u1Row = afterNote.users.find((u) => u.id === USER1_ID);
      expect(u1Row?.flag).toBe("partner");
      expect(u1Row?.internalNote).toBe("Verified partner");

      // Bulk plan upgrade
      await adminAction({
        data: {
          action: "bulk_plan",
          userIds: [USER1_ID, USER2_ID],
          plan: "pro",
          reason: "Promo cohort",
        },
      });
      const profiles = harnessState.tables.get("profiles")!;
      expect(profiles.every((p) => p.plan === "pro")).toBe(true);
      expect(harnessState.tables.get("subscriptions")!).toHaveLength(2);

      // Self-demotion blocked
      await expect(
        adminAction({ data: { action: "role_change", userId: ADMIN_ID, role: "user" } }),
      ).rejects.toThrow(/revoke your own Administrator/i);

      // Role change for another user succeeds
      await adminAction({
        data: { action: "role_change", userId: USER1_ID, role: "moderator" },
      });
      const u1Role = harnessState.tables
        .get("user_roles")!
        .find((r) => r.user_id === USER1_ID)?.role;
      expect(u1Role).toBe("moderator");

      // Admin cannot be suspended
      await expect(
        adminAction({ data: { action: "suspend", userId: ADMIN_ID, suspended: true } }),
      ).rejects.toThrow(/owner account cannot be suspended/i);

      // Creator with user_roles row can be suspended and restored with audit log
      await adminAction({
        data: {
          action: "suspend",
          userId: USER2_ID,
          suspended: true,
          reason: "Terms of service violation",
        },
      });
      const u2RoleRow = harnessState.tables.get("user_roles")!.find((r) => r.user_id === USER2_ID);
      expect(u2RoleRow?.suspended).toBe(true);
      expect(harnessState.authAdminUpdates.at(-1)).toEqual({
        userId: USER2_ID,
        attrs: { ban_duration: "876000h" },
      });
    });
  });

  describe("P3 — Moderation Queue, Reserved Handles & Report Lifecycle", () => {
    it("validates reserved handles via validateUsername and processes profile reports end-to-end", async () => {
      for (const term of ["admin", "moderator", "support", "dashboard"]) {
        expect(RESERVED_USERNAMES).toContain(term);
        expect(validateUsername(term).ok).toBe(false);
      }
      expect(validateUsername("suraj").ok).toBe(true);
      expect(validateUsername("creativestudio").ok).toBe(true);

      harnessState.tables.set("profiles", [
        {
          id: PROF1_ID,
          user_id: USER1_ID,
          username: "spammer99",
          display_name: "Spammer",
          plan: "free",
          active: true,
        },
      ]);
      harnessState.tables.set("profile_reports", []);

      await submitProfileReportFn({
        data: {
          profileId: PROF1_ID,
          username: "spammer99",
          reason: "spam",
          reporterEmail: "Reporter@Example.com",
          details: "Phishing link",
        },
      });

      const reports = harnessState.tables.get("profile_reports")!;
      expect(reports).toHaveLength(1);
      expect(reports[0].status).toBe("pending");

      // Admin takedown deactivates profile and resolves report
      setAuthUser(ADMIN_ID, "admin@qrslice.com");
      await adminAction({
        data: {
          action: "profile_report_action",
          reportId: reports[0].id,
          resolution: "takedown",
          reason: "Confirmed spam",
        },
      });

      expect(harnessState.tables.get("profiles")![0].active).toBe(false);
      expect(harnessState.tables.get("profile_reports")![0].status).toBe("resolved");
    });
  });

  describe("P4 & P5 — Revenue Operations, Pricing & PGRST205 Fallback", () => {
    it("enforces canonical PLANS pricing and manages coupons, trials, draft plans, and plan_features", async () => {
      const freePlan = PLANS.find((p) => p.id === "free");
      const proPlan = PLANS.find((p) => p.id === "pro");
      const bizPlan = PLANS.find((p) => p.id === "business");
      expect(freePlan?.monthlyPrice).toBe(0);
      expect(proPlan?.monthlyPrice).toBe(149);
      expect(bizPlan?.monthlyPrice).toBe(299);

      setAuthUser(ADMIN_ID, "admin@qrslice.com");

      await adminAction({
        data: {
          action: "coupon_create",
          code: "WELCOME20",
          discountPercent: 20,
          expiresDays: 30,
        },
      });
      await adminAction({
        data: { action: "coupon_toggle", code: "WELCOME20", status: "disabled" },
      });
      await adminAction({
        data: { action: "trial_config", freeDays: 0, proDays: 14, businessDays: 14 },
      });
      await adminAction({
        data: {
          action: "plan_features",
          plan: "pro",
          perks: ["Everything in Free", "Priority CDN Caching"],
          limitPages: 1,
        },
      });

      const data = await getAdminData();
      const coupon = data.coupons.find((c) => c.code === "WELCOME20");
      expect(coupon?.discountPercent).toBe(20);
      expect(coupon?.status).toBe("disabled");
      expect(coupon?.active).toBe(false);
      expect(data.trialConfig.pro).toBe(14);
      expect(data.trialConfig.proTrialDays).toBe(14);
      expect(data.trialConfig.businessTrialDays).toBe(14);
      expect(data.planSettings.pro?.perks).toContain("Priority CDN Caching");

      await adminAction({ data: { action: "coupon_delete", code: "WELCOME20" } });
      const afterDelete = await getAdminData();
      expect(afterDelete.coupons.find((c) => c.code === "WELCOME20")).toBeUndefined();
    });

    it("falls back gracefully to in-memory state when DB tables return PGRST205", async () => {
      const pgrst205 = {
        code: "PGRST205",
        message: "Could not find the table 'public.platform_settings' in the schema cache",
      };
      harnessState.persistentTableErrors.set("platform_settings", pgrst205);
      harnessState.persistentTableErrors.set("admin_audit_logs", pgrst205);
      harnessState.persistentTableErrors.set("support_messages", pgrst205);
      harnessState.persistentTableErrors.set("profile_reports", pgrst205);

      setAuthUser(ADMIN_ID, "admin@qrslice.com");

      // Without the explicit dev opt-in, PGRST205 fails closed (no silent
      // in-memory fallback in production-like environments).
      delete process.env["ALLOW_MEM_STATE_FALLBACK"];
      await expect(getAdminData()).rejects.toThrow(/could not be saved/i);
      process.env["ALLOW_MEM_STATE_FALLBACK"] = "true";

      await expect(
        adminAction({
          data: {
            action: "platform_settings",
            maintenanceMode: true,
            announcementBanner: {
              active: true,
              message: "Scheduled maintenance on Sunday 2:00 AM IST",
              type: "warning",
            },
          },
        }),
      ).resolves.toEqual({ ok: true });

      const pubStatus = await getPlatformPublicStatus();
      expect(pubStatus.maintenanceMode).toBe(true);
      expect(pubStatus.announcementBanner).toEqual({
        active: true,
        message: "Scheduled maintenance on Sunday 2:00 AM IST",
        type: "warning",
      });

      const adminData = await getAdminData();
      expect(adminData.platformSettings.maintenanceMode).toBe(true);
      expect(adminData.auditLogs.length).toBeGreaterThan(0);

      // Reset maintenance mode cleanly in memory
      await adminAction({
        data: {
          action: "platform_settings",
          maintenanceMode: false,
          announcementBanner: { active: false, message: "", type: "info" },
        },
      });
    });
  });

  describe("P6 & P7 — Communications & Support Inbox", () => {
    it("creates support tickets, validates non-empty admin replies, and publishes announcements", async () => {
      harnessState.tables.set("support_messages", []);

      setAuthUser(USER1_ID, "creator@example.com");
      await expect(
        createSupportTicketFn({ data: { subject: "Help", message: "   " } }),
      ).rejects.toThrow(/empty/i);

      const ticketRes = await createSupportTicketFn({
        data: { subject: "Custom domain setup", message: "Need DNS help." },
      });
      expect(ticketRes.ok).toBe(true);

      const myTickets = await getMySupportTicketsFn();
      expect(myTickets).toHaveLength(1);
      expect(myTickets[0]?.status).toBe("open");

      setAuthUser(ADMIN_ID, "admin@qrslice.com");

      // Empty reply rejected by Zod validator
      await expect(
        adminAction({
          data: { action: "support_reply", messageId: ticketRes.ticketId, replyText: "" },
        }),
      ).rejects.toThrow();

      await adminAction({
        data: {
          action: "support_reply",
          messageId: ticketRes.ticketId,
          replyText: "Hello creator, we have reviewed your ticket.",
        },
      });

      const updatedTickets = harnessState.tables.get("support_messages")!;
      expect(updatedTickets[0].status).toBe("answered");
      expect(updatedTickets[0].replies).toHaveLength(1);

      await adminAction({
        data: {
          action: "announcement_create",
          title: "Platform Maintenance",
          message: "Sunday 2 AM IST window",
          audience: "all",
          severity: "warning",
          publishNow: true,
        },
      });

      const data = await getAdminData();
      expect(data.announcements[0]?.title).toBe("Platform Maintenance");
      expect(data.platformSettings.announcementBanner.active).toBe(true);
    });
  });

  describe("P8, P9, P10 — Heuristics, Analytics Purge & Session Security", () => {
    it("detects empty-spam handles and rapid block bursts via real getAdminData heuristics", async () => {
      setAuthUser(ADMIN_ID, "admin@qrslice.com");
      harnessState.tables.set("profiles", [
        {
          id: PROF1_ID,
          user_id: USER1_ID,
          username: "instant_crypto_gains",
          display_name: "Crypto",
          plan: "free",
          active: true,
        },
        {
          id: PROF2_ID,
          user_id: USER2_ID,
          username: "suraj_photo",
          display_name: "Suraj",
          plan: "pro",
          active: true,
        },
      ]);

      const base = new Date("2026-11-18T10:00:00Z").getTime();
      harnessState.tables.set(
        "blocks",
        [0, 10, 20, 30, 45].map((sec, idx) => ({
          id: `blk-${idx}`,
          profile_id: PROF2_ID,
          type: "link",
          title: `Link ${idx}`,
          data: { url: "https://example.com" },
          created_at: new Date(base + sec * 1000).toISOString(),
        })),
      );

      const data = await getAdminData();
      const rule1 = data.heuristics.find((h) => h.id === "h_empty_spam");
      const rule2 = data.heuristics.find((h) => h.id === "h_rapid_blocks");

      expect(rule1?.flaggedCount).toBe(1);
      expect(rule1?.flaggedProfiles[0]?.username).toBe("instant_crypto_gains");
      expect(rule2?.flaggedCount).toBe(1);
      expect(rule2?.flaggedProfiles[0]?.username).toBe("suraj_photo");
    });

    it("requires exact RESET confirmation for analytics purge and protects current admin session", async () => {
      setAuthUser(ADMIN_ID, "admin@qrslice.com");
      harnessState.tables.set("block_events", [
        { id: "ev-1", profile_id: PROF1_ID, type: "view", created_at: new Date().toISOString() },
      ]);

      for (const bad of ["reset", "Reset", "RESET "]) {
        await expect(
          adminAction({ data: { action: "reset_analytics", confirmation: bad } }),
        ).rejects.toThrow(/Confirmation mismatch/i);
      }
      expect(harnessState.tables.get("block_events")).toHaveLength(1);

      await adminAction({ data: { action: "reset_analytics", confirmation: "RESET" } });
      expect(harnessState.tables.get("block_events")).toHaveLength(0);

      // Session revocation protects current session and revokes non-current sessions
      const settingsRow = harnessState.tables.get("platform_settings")![0];
      settingsRow.admin_sessions = [
        {
          id: "s-1",
          adminEmail: "admin@qrslice.com",
          ipHash: "h1",
          userAgent: "Chrome Windows",
          lastActive: new Date().toISOString(),
          isCurrent: true,
        },
        {
          id: "s-2",
          adminEmail: "admin@qrslice.com",
          ipHash: "h2",
          userAgent: "Safari iOS",
          lastActive: new Date().toISOString(),
          isCurrent: false,
        },
      ];

      await expect(
        adminAction({ data: { action: "session_revoke", sessionId: "s-1" } }),
      ).rejects.toThrow(/Cannot revoke your current/i);

      await adminAction({ data: { action: "session_revoke", sessionId: "s-2" } });
      const data = await getAdminData();
      expect(data.adminSessions).toHaveLength(1);
      expect(data.adminSessions[0]?.id).toBe("s-1");
    });
  });
});
