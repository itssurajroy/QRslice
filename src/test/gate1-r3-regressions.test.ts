import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { act, createElement, type ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DEFAULT_SETTINGS } from "@/lib/site-settings";

// Logo/PublicPageView read site settings via react-query (provider lives in
// __root in the app). Pre-seed defaults so SSR and hydration render the
// same first paint without a network fetch.
function withQueryClient(element: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(["public-site-settings"], {
    integrations: DEFAULT_SETTINGS.integrations,
    site: DEFAULT_SETTINGS.site,
    plans: DEFAULT_SETTINGS.plans,
  });
  return createElement(QueryClientProvider, { client }, element);
}

// ============================================================================
// Programmable In-Memory Supabase & ServerFn Harness for Regression Tests
// ============================================================================

const harnessState = vi.hoisted(() => ({
  authHeader: null as string | null,
  claims: null as {
    sub: string;
    email?: string;
    aal?: string;
    user_metadata?: Record<string, unknown>;
  } | null,
  adminConfigured: true,
  tables: new Map<string, any[]>(),
  rpcCalls: [] as Array<{ fn: string; args: any }>,
  rpcHandler: (_fn: string, _args: any): { data: any; error: any } => ({ data: true, error: null }),
  tableErrorOnce: new Map<string, any>(),
  persistentTableErrors: new Map<string, any>(),
}));

function resetHarness() {
  harnessState.authHeader = null;
  harnessState.claims = null;
  harnessState.adminConfigured = true;
  harnessState.tables.clear();
  harnessState.rpcCalls.length = 0;
  harnessState.tableErrorOnce.clear();
  harnessState.persistentTableErrors.clear();
  harnessState.rpcHandler = (fn: string) => {
    if (fn === "consume_download_token") {
      return { data: null, error: { code: "PGRST202", message: "Function not found" } };
    }
    if (fn === "has_role") {
      return { data: false, error: null };
    }
    if (fn === "admin_overview") {
      return {
        data: { users: 0, profiles: 0, views: 0, clicks: 0, orders: 0, products: 0 },
        error: null,
      };
    }
    if (fn === "admin_user_rows" || fn === "admin_profile_rows") {
      return { data: [], error: null };
    }
    return { data: true, error: null };
  };
}

function makeQueryBuilder(table: string) {
  const filters: Array<{ op: string; col: string; val: unknown }> = [];
  let pendingOp: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  let pendingPayload: any = null;
  let upsertConflictCol = "id";
  let selectOpts: { count?: string; head?: boolean } | undefined;
  let limitCount: number | null = null;
  let orderCol: string | null = null;
  let orderAsc = true;
  let wantSingle = false;
  let wantMaybeSingle = false;

  const getRows = () => {
    const explicit = harnessState.tables.get(table);
    if (explicit) return explicit;
    if (table === "public_profiles") {
      // Emulate the public_profiles view: active profiles whose account is
      // not suspended, with user_id / upi_id never exposed.
      const suspendedUserIds = new Set(
        (harnessState.tables.get("user_roles") ?? [])
          .filter((r) => r.suspended)
          .map((r) => r.user_id),
      );
      return (harnessState.tables.get("profiles") ?? [])
        .filter((p) => p.active === true && !suspendedUserIds.has(p.user_id))
        .map((p) => {
          const { user_id: _userId, upi_id: _upiId, ...rest } = p;
          return rest;
        });
    }
    return [];
  };
  const setRows = (rows: any[]) => harnessState.tables.set(table, rows);

  const matches = (row: any) => {
    for (const f of filters) {
      if (f.op === "eq" && row[f.col] !== f.val) return false;
      if (f.op === "neq" && row[f.col] === f.val) return false;
      if (f.op === "in" && (!Array.isArray(f.val) || !f.val.includes(row[f.col]))) return false;
      if (f.op === "lt" && !(row[f.col] < (f.val as any))) return false;
      if (f.op === "gte" && !(row[f.col] >= (f.val as any))) return false;
    }
    return true;
  };

  const execute = () => {
    const onceErr = harnessState.tableErrorOnce.get(table);
    if (onceErr) {
      harnessState.tableErrorOnce.delete(table);
      return { data: null, error: onceErr, count: null };
    }
    const persistentErr = harnessState.persistentTableErrors.get(table);
    if (persistentErr) {
      return { data: null, error: persistentErr, count: null };
    }

    const rows = [...getRows()];

    if (pendingOp === "insert") {
      const items = Array.isArray(pendingPayload) ? pendingPayload : [pendingPayload];
      const inserted = items.map((item, idx) => ({
        id: item.id || `${table}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${idx}`,
        created_at: item.created_at || new Date().toISOString(),
        ...item,
      }));
      setRows([...rows, ...inserted]);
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
        const merged = { ...rows[existingIdx], ...item };
        rows[existingIdx] = merged;
        setRows(rows);
        return { data: wantSingle || wantMaybeSingle ? merged : [merged], error: null };
      }
      setRows([...rows, item]);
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
      if (wantSingle || wantMaybeSingle) {
        return { data: updatedRows[0] ?? null, error: null };
      }
      return { data: updatedRows, error: null };
    }

    if (pendingOp === "delete") {
      setRows(rows.filter((r) => !matches(r)));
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
      if (table === "download_tokens" && r.order_id) {
        const ord = (harnessState.tables.get("orders") ?? []).find((o) => o.id === r.order_id);
        if (ord) copy.order = ord;
      }
      return copy;
    });

    if (selectOpts?.head) {
      return { data: null, error: null, count: totalCount };
    }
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
    select: (_cols?: string, opts?: { count?: string; head?: boolean }) => {
      if (pendingOp === "select") selectOpts = opts;
      return builder;
    },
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
    lt: (col: string, val: unknown) => {
      filters.push({ op: "lt", col, val });
      return builder;
    },
    gte: (col: string, val: unknown) => {
      filters.push({ op: "gte", col, val });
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
    rpc: async (fn: string, args: any) => {
      harnessState.rpcCalls.push({ fn, args });
      return harnessState.rpcHandler(fn, args);
    },
    auth: {
      getClaims: async (_token: string) => {
        if (!harnessState.claims) {
          return { data: null, error: new Error("Invalid JWT") };
        }
        return { data: { claims: harnessState.claims }, error: null };
      },
      admin: {
        updateUserById: async () => ({ data: {}, error: null }),
      },
    },
    storage: {
      from: (_bucket: string) => ({
        createSignedUrl: async (path: string, _exp: number) => ({
          data: { signedUrl: `https://storage.example.test/signed/${encodeURIComponent(path)}` },
          error: null,
        }),
      }),
    },
  };
}

vi.mock("@tanstack/react-start", async () => {
  const actual =
    await vi.importActual<typeof import("@tanstack/react-start")>("@tanstack/react-start");
  return {
    ...actual,
    useServerFn: (fn: any) => fn,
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
  getRequestHeader: () => "198.51.100.77",
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: any) => createElement("a", { href: to, ...props }, children),
  useRouter: () => ({
    invalidate: async () => {},
    navigate: async () => {},
    history: { back: () => {} },
  }),
  useNavigate: () => async () => {},
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => makeMockClient(),
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: makeMockClient(),
  hasSupabaseAdminConfig: () => harnessState.adminConfigured,
  hasSupabasePublicConfig: () => true,
}));

import { isSafeUrl, safeUrl } from "@/lib/validation";
import {
  saveStoreProduct,
  savePayoutSettings,
  serveStoreDownload,
  requestStorePayout,
  initStoreCheckout,
} from "@/lib/store.functions";
import { syncSubscriptionWebhookCore, verifySubscriptionPayment } from "@/lib/billing.functions";
import { createProductOrder } from "@/lib/monetization.functions";
import { adminAction, moderatorAction, getAdminData } from "@/lib/admin.functions";
import {
  getPublicPage,
  recordEvent,
  submitProfileReportFn,
  submitContactMessageFn,
  submitPollVoteFn,
  submitLead,
} from "@/lib/public.functions";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { ProfileNotFound, FriendlyError } from "@/components/NotFoundPage";
import type { Block, Profile } from "@/lib/types";

function setAuthUser(userId: string, email: string, aal: string = "aal2") {
  harnessState.authHeader = "Bearer header.payload.signature";
  harnessState.claims = { sub: userId, email, aal, user_metadata: { full_name: "Test User" } };
}

describe("Gate 1 R1–R4 Hardening & Regression Suite", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetHarness();
    process.env["SUPABASE_URL"] = "https://example.supabase.co";
    process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test";
    // In-memory harness: explicit dev/test opt-in for memState fallback.
    // Production (and any env without this flag) fails closed instead.
    process.env["NODE_ENV"] = "test";
    process.env["ALLOW_MEM_STATE_FALLBACK"] = "true";
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = "sb_secret_test_key";
    process.env["RAZORPAY_KEY_ID"] = "rzp_test_key";
    process.env["RAZORPAY_KEY_SECRET"] = "rzp_test_secret";
    process.env["DOWNLOAD_TOKEN_SECRET"] = "test_download_token_secret_for_r3";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    localStorage.clear();
  });

  // =========================================================================
  // 1. SSRF & URL Guard
  // =========================================================================
  describe("1. SSRF & URL Guard (isSafeUrl, safeUrl)", () => {
    it("rejects IPv4-compatible IPv6, NAT64, and 6to4 private/metadata addresses", () => {
      const blocked = [
        "https://[::169.254.169.254]/",
        "https://[::127.0.0.1]/",
        "https://[::7f00:1]/",
        "https://[::10.0.0.1]/",
        "https://[::192.168.1.1]/",
        "https://[64:ff9b::169.254.169.254]/",
        "https://[2002:a9fe:a9fe::]/",
      ];
      for (const url of blocked) {
        expect(isSafeUrl(url)).toBe(false);
        expect(safeUrl(url)).toBeNull();
      }
    });

    it("rejects trailing-dot localhost/internal FQDNs and userinfo on localhost while allowing clean local dev URLs", () => {
      expect(isSafeUrl("https://localhost./")).toBe(false);
      expect(isSafeUrl("https://metadata.google.internal./")).toBe(false);
      expect(isSafeUrl("https://foo.internal./")).toBe(false);
      expect(isSafeUrl("https://foo.local./")).toBe(false);
      expect(isSafeUrl("http://evil.com@localhost/")).toBe(false);
      expect(isSafeUrl("http://evil.com@127.0.0.1/")).toBe(false);

      expect(isSafeUrl("http://localhost:3000/")).toBe(true);
      expect(isSafeUrl("http://127.0.0.1:3000/")).toBe(true);
      expect(safeUrl("https://qrslice.com/pricing")).toBe("https://qrslice.com/pricing");
    });
  });

  // =========================================================================
  // 2. Store, Payout & Billing Hardening
  // =========================================================================
  describe("2. Store, Payout & Billing Hardening", () => {
    it("rejects %2e%2e traversal, backslashes, and control chars in saveStoreProduct storagePath", async () => {
      const userId = "user-store-1";
      const profileId = "prof-store-1";
      setAuthUser(userId, "creator@example.com");
      harnessState.tables.set("profiles", [{ id: profileId, user_id: userId, plan: "pro" }]);

      for (const badPath of [
        `${userId}/%2e%2e/victim/secret.pdf`,
        `${userId}\\secret.pdf`,
        `${userId}/file\x00.pdf`,
      ]) {
        await expect(
          saveStoreProduct({
            data: {
              profileId,
              title: "Bad File Path",
              priceInr: 0,
              status: "published",
              files: [{ fileName: "secret.pdf", storagePath: badPath }],
            },
          }),
        ).rejects.toThrow(/403|ownership/i);
      }
    });

    it("rejects masked strings and invalid formats in savePayoutSettings", async () => {
      const userId = "user-payout-1";
      const profileId = "prof-payout-1";
      setAuthUser(userId, "creator@example.com");
      harnessState.tables.set("profiles", [{ id: profileId, user_id: userId, plan: "pro" }]);

      await expect(
        savePayoutSettings({
          data: {
            profileId,
            method: "bank",
            accountHolderName: "Aarav",
            bankAccountNumber: "••••••••1234",
            ifsc: "HDFC0001234",
          },
        }),
      ).rejects.toThrow(/Masked payout values/i);

      await expect(
        savePayoutSettings({
          data: {
            profileId,
            method: "upi",
            accountHolderName: "Aarav",
            upiId: "su••••@okhdfcbank",
          },
        }),
      ).rejects.toThrow(/Masked payout values/i);

      await expect(
        savePayoutSettings({
          data: {
            profileId,
            method: "bank",
            accountHolderName: "Aarav",
            bankAccountNumber: "123",
            ifsc: "BADIFSC",
          },
        }),
      ).rejects.toThrow(/valid bank account/i);

      await expect(
        savePayoutSettings({
          data: {
            profileId,
            method: "upi",
            accountHolderName: "Aarav",
            upiId: "not-a-upi",
          },
        }),
      ).rejects.toThrow(/valid UPI ID/i);
    });

    it("enforces atomic max_downloads under 10 concurrent serveStoreDownload calls", async () => {
      const orderId = "ord-conc-1";
      const prodId = "prod-conc-1";
      harnessState.tables.set("orders", [{ id: orderId, product_id: prodId, status: "paid" }]);
      harnessState.tables.set("product_files", [
        {
          id: "pf-1",
          product_id: prodId,
          file_name: "pack.zip",
          storage_path: "u1/pack.zip",
          position: 0,
        },
      ]);
      harnessState.tables.set("download_tokens", [
        {
          id: "dt-conc-1",
          order_id: orderId,
          token: "dtk_concurrent_5_cap",
          downloads_used: 0,
          max_downloads: 5,
          expires_at: new Date(Date.now() + 86400000).toISOString(),
        },
      ]);

      const results = await Promise.all(
        Array.from({ length: 10 }, () =>
          serveStoreDownload({ data: { token: "dtk_concurrent_5_cap" } }),
        ),
      );

      const successes = results.filter((r) => !r.expired);
      expect(successes.length).toBeLessThanOrEqual(5);
      expect(successes.length).toBe(5);
      expect(harnessState.tables.get("download_tokens")![0].downloads_used).toBe(5);
    });

    it("allows at most 1 payout row under concurrent requestStorePayout calls", async () => {
      const userId = "user-payout-conc";
      const profileId = "prof-payout-conc";
      setAuthUser(userId, "creator@example.com");
      harnessState.tables.set("profiles", [{ id: profileId, user_id: userId, plan: "pro" }]);
      harnessState.tables.set("payout_settings", [
        { id: "ps-1", profile_id: profileId, status: "approved", method: "upi", upi_id: "ok@upi" },
      ]);
      const tenDaysAgo = new Date(Date.now() - 10 * 86400000).toISOString();
      harnessState.tables.set("orders", [
        {
          id: "ord-elig-1",
          profile_id: profileId,
          status: "paid",
          amount_inr: 1000,
          creator_amount_inr: 980,
          created_at: tenDaysAgo,
        },
      ]);
      harnessState.tables.set("payouts", []);

      const settled = await Promise.allSettled([
        requestStorePayout({ data: { profileId } }),
        requestStorePayout({ data: { profileId } }),
      ]);

      const fulfilled = settled.filter((s) => s.status === "fulfilled");
      const rejected = settled.filter((s) => s.status === "rejected") as PromiseRejectedResult[];
      expect(fulfilled.length).toBe(1);
      expect(String(rejected[0]?.reason)).toMatch(/already have a payout request/i);
      expect(harnessState.tables.get("payouts")!.length).toBe(1);
    });

    it("rejects invalid/extreme PWYW amounts and enforces ₹1 minimum when min_price_inr = 0", async () => {
      const prodId = "prod-pwyw-1";
      harnessState.tables.set("profiles", [
        { id: "prof-pwyw", user_id: "u-pwyw", active: true, plan: "pro" },
      ]);
      harnessState.tables.set("products", [
        {
          id: prodId,
          profile_id: "prof-pwyw",
          title: "PWYW Guide",
          price_inr: 100,
          pay_what_you_want: true,
          min_price_inr: 0,
          status: "published",
        },
      ]);
      harnessState.tables.set("orders", []);

      for (const bad of [Infinity, -Infinity, NaN, -10]) {
        await expect(
          initStoreCheckout({
            data: {
              productId: prodId,
              buyerName: "Buyer",
              buyerEmail: "buyer@example.com",
              amountInr: bad,
            },
          }),
        ).rejects.toThrow(/Invalid payment amount/i);
      }

      await expect(
        initStoreCheckout({
          data: {
            productId: prodId,
            buyerName: "Buyer",
            buyerEmail: "buyer@example.com",
            amountInr: 500001,
          },
        }),
      ).rejects.toThrow(/5,00,000/);

      // Mock Razorpay order creation (no real network in tests).
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
        const url = typeof input === "string" ? input : input instanceof Request ? input.url : "";
        if (url.includes("api.razorpay.com/v1/orders")) {
          const body = JSON.parse(String(init?.body || "{}"));
          return new Response(
            JSON.stringify({
              id: "order_pwyw_1",
              amount: body.amount,
              currency: body.currency,
              status: "created",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        throw new Error(`Unexpected fetch URL in test: ${url}`);
      });
      try {
        const res = await initStoreCheckout({
          data: {
            productId: prodId,
            buyerName: "Buyer",
            buyerEmail: "buyer@example.com",
            amountInr: 0,
          },
        });
        expect(res.isFree).toBe(false);
        if (!res.isFree && !res.paymentDisabled) {
          // min_price_inr = 0 still enforces the ₹1 floor.
          expect(res.amountInr).toBe(1);
          expect(res.amountPaise).toBe(100);
        } else {
          throw new Error("Expected a payable Razorpay checkout");
        }
      } finally {
        fetchSpy.mockRestore();
      }
    });

    it("rejects payment.captured and order.paid webhooks with omitted/undefined amount", async () => {
      harnessState.tables.set("profiles", [{ id: "p-sub", user_id: "u-sub", plan: "free" }]);
      harnessState.tables.set("subscriptions", []);

      const payRes = await syncSubscriptionWebhookCore({
        event: "payment.captured",
        payload: {
          payment: {
            entity: {
              id: "pay_no_amt",
              order_id: "ord_no_amt",
              currency: "INR",
              notes: { userId: "u-sub", profileId: "p-sub", plan: "pro", billingCycle: "monthly" },
            },
          },
        },
      });
      expect(payRes.ignored).toMatch(/Missing or invalid payment amount/i);

      const ordRes = await syncSubscriptionWebhookCore({
        event: "order.paid",
        payload: {
          order: {
            entity: {
              id: "ord_no_amt_2",
              currency: "INR",
              notes: {
                userId: "u-sub",
                profileId: "p-sub",
                plan: "business",
                billingCycle: "annual",
              },
            },
          },
        },
      });
      expect(ordRes.ignored).toMatch(/Missing or invalid order amount/i);
      expect(harnessState.tables.get("subscriptions")).toHaveLength(0);
    });

    it("rejects unbacked sandbox order IDs in verifySubscriptionPayment", async () => {
      setAuthUser("u-forged", "forged@example.com");
      await expect(
        verifySubscriptionPayment({
          data: {
            plan: "pro",
            billingCycle: "monthly",
            razorpayOrderId: "order_sandbox_forged_without_intent",
            razorpayPaymentId: "pay_forged_1",
          },
        }),
      ).rejects.toThrow(
        /Sandbox subscription payments are disabled|Invalid or missing sandbox order intent/i,
      );
    });

    it("rejects draft products and free-plan creators in createProductOrder", async () => {
      harnessState.tables.set("profiles", [
        { id: "prof-free", user_id: "u-free", active: true, plan: "free" },
      ]);
      harnessState.tables.set("products", [
        {
          id: "prod-draft",
          profile_id: "prof-free",
          title: "Draft",
          price_inr: 0,
          status: "draft",
        },
        {
          id: "prod-free-plan",
          profile_id: "prof-free",
          title: "FreePlan",
          price_inr: 0,
          status: "published",
        },
      ]);

      await expect(
        createProductOrder({ data: { productId: "prod-draft", buyerEmail: "b@example.com" } }),
      ).rejects.toThrow(/not found or unavailable/i);

      await expect(
        createProductOrder({ data: { productId: "prod-free-plan", buyerEmail: "b@example.com" } }),
      ).rejects.toThrow(/403|paid plan/i);
    });
  });

  // =========================================================================
  // 3. Admin & Moderator RBAC Edge Cases
  // =========================================================================
  describe("3. Admin & Moderator RBAC Edge Cases", () => {
    const ADMIN_UID = "11111111-1111-4111-8111-111111111111";
    const MOD_UID = "22222222-2222-4222-8222-222222222222";
    const NO_ROLE_UID = "33333333-3333-4333-8333-333333333333";
    const ADMIN_PROF_ID = "44444444-4444-4444-8444-444444444444";

    beforeEach(() => {
      harnessState.tables.set("user_roles", [
        { id: "ur-1", user_id: ADMIN_UID, role: "admin", suspended: false },
        { id: "ur-2", user_id: MOD_UID, role: "moderator", suspended: false },
      ]);
      harnessState.tables.set("profiles", [
        {
          id: ADMIN_PROF_ID,
          user_id: ADMIN_UID,
          username: "admin_owner",
          active: true,
          plan: "business",
        },
      ]);
    });

    it("suspends a user without an existing user_roles row via upsert while still protecting admins", async () => {
      setAuthUser(ADMIN_UID, "admin@qrslice.com");

      await expect(
        adminAction({ data: { action: "suspend", userId: ADMIN_UID, suspended: true } }),
      ).rejects.toThrow(/owner account cannot be suspended/i);

      await adminAction({
        data: { action: "suspend", userId: NO_ROLE_UID, suspended: true, reason: "Abuse" },
      });

      const createdRole = harnessState.tables
        .get("user_roles")!
        .find((r) => r.user_id === NO_ROLE_UID);
      expect(createdRole).toBeDefined();
      expect(createdRole.suspended).toBe(true);
      expect(createdRole.role).toBe("user");
    });

    it("blocks a non-admin moderator from taking down or deactivating an admin profile", async () => {
      setAuthUser(MOD_UID, "mod@qrslice.com");

      await expect(
        moderatorAction({
          data: { action: "toggle_profile_active", profileId: ADMIN_PROF_ID, active: false },
        }),
      ).rejects.toThrow(/Moderators cannot act on admin accounts/i);

      await expect(
        moderatorAction({
          data: {
            action: "takedown_and_resolve",
            reportId: "rep-adm-1",
            profileId: ADMIN_PROF_ID,
            reason: "Attempted hijack",
          },
        }),
      ).rejects.toThrow(/Moderators cannot act on admin accounts/i);

      expect(harnessState.tables.get("profiles")![0].active).toBe(true);
    });

    it("normalizes case & whitespace in coupon_toggle and coupon_delete", async () => {
      setAuthUser(ADMIN_UID, "admin@qrslice.com");
      harnessState.tables.set("platform_settings", [{ id: "default", coupons: [] }]);

      await adminAction({
        data: { action: "coupon_create", code: "LAUNCH50", discountPercent: 50, expiresDays: 30 },
      });

      await adminAction({
        data: { action: "coupon_toggle", code: " launch50 ", status: "disabled" },
      });
      let data = await getAdminData();
      expect(data.coupons.find((c) => c.code === "LAUNCH50")?.status).toBe("disabled");

      await adminAction({
        data: { action: "coupon_delete", code: "launch50" },
      });
      data = await getAdminData();
      expect(data.coupons.find((c) => c.code === "LAUNCH50")).toBeUndefined();
    });

    it("masks leads and orders buyer_email in getAdminData and avoids Billing opens soon stub text", async () => {
      setAuthUser(ADMIN_UID, "admin@qrslice.com");
      harnessState.tables.set("orders", [
        {
          id: "o-mask-1",
          profile_id: ADMIN_PROF_ID,
          product_id: "p-1",
          buyer_email: "buyer.secret@example.com",
          amount_inr: 199,
          status: "paid",
          created_at: new Date().toISOString(),
        },
      ]);
      harnessState.tables.set("leads", [
        {
          id: "l-mask-1",
          profile_id: ADMIN_PROF_ID,
          email: "lead.secret@example.com",
          created_at: new Date().toISOString(),
        },
      ]);

      const data = await getAdminData();
      expect(data.orders[0]?.buyer_email).toBe("b•••@example.com");
      expect(data.leads[0]?.email).toBe("l•••@example.com");
      expect(JSON.stringify(data.planSettings)).not.toMatch(/Billing opens soon/i);
    });
  });

  // =========================================================================
  // 4. Public SSR, Hydration & Rate Limiting
  // =========================================================================
  describe("4. Public SSR, Hydration, PGRST205 & Rate Limiting", () => {
    it("invokes hit_rate RPC when hasSupabaseAdminConfig() is true even without SUPABASE_SERVICE_ROLE_KEY, and enforces memory rate limits when unconfigured", async () => {
      delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
      expect(process.env["SUPABASE_SERVICE_ROLE_KEY"]).toBeUndefined();

      harnessState.tables.set("profiles", [{ id: "p-rl-1", active: true, plan: "pro" }]);
      harnessState.tables.set("blocks", [
        {
          id: "b-poll-rl",
          profile_id: "p-rl-1",
          type: "poll",
          active: true,
          data: { poll_options: [{ id: "opt-1", text: "Yes", votes: 0 }] },
        },
      ]);

      // Configured: must call hit_rate RPC across all 5 public endpoints
      harnessState.adminConfigured = true;
      await recordEvent({ data: { profileId: "p-rl-1", type: "view" } });
      await submitProfileReportFn({
        data: { profileId: "p-rl-1", username: "rluser", reason: "spam" },
      });
      await submitContactMessageFn({
        data: {
          name: "User",
          email: "u@example.com",
          subject: "Hello",
          message: "Need some help please.",
        },
      });
      await submitPollVoteFn({
        data: { profileId: "p-rl-1", blockId: "b-poll-rl", optionId: "opt-1" },
      });
      await submitLead({ data: { profileId: "p-rl-1", email: "fan@example.com" } });

      const hitRateCalls = harnessState.rpcCalls.filter((c) => c.fn === "hit_rate");
      // Per-profile + global caps: recordEvent 2, report 2, contact 1,
      // poll 2, lead 2.
      expect(hitRateCalls.length).toBe(9);

      // Unconfigured: falls back to bounded in-memory rate limiter (submitLead cap = 5)
      harnessState.adminConfigured = false;
      harnessState.rpcCalls.length = 0;

      for (let i = 0; i < 5; i++) {
        const res = await submitLead({
          data: { profileId: "p-rl-1", email: `fan${i}@example.com` },
        });
        expect(res.ok).toBe(true);
      }
      const blockedLead = await submitLead({
        data: { profileId: "p-rl-1", email: "fan6@example.com" },
      });
      expect(blockedLead.ok).toBe(false);
      expect(blockedLead.message).toMatch(/Too many tries/i);
      expect(harnessState.rpcCalls).toHaveLength(0);
    });

    it("returns null cleanly from getPublicPage on PGRST205 without throwing 500", async () => {
      // getPublicPage reads the public_profiles view now.
      harnessState.persistentTableErrors.set("public_profiles", {
        code: "PGRST205",
        message: "Could not find the table 'public.public_profiles' in the schema cache",
      });
      harnessState.persistentTableErrors.set("profiles", {
        code: "PGRST205",
        message: "Could not find the table 'public.profiles' in the schema cache",
      });

      await expect(
        getPublicPage({ data: { username: "nonexistent_table_user" } }),
      ).resolves.toBeNull();
    });

    it("hydrates PublicPageView SSR output cleanly with pre-populated poll localStorage and CountdownBlock, and omits h1 in preview mode", () => {
      const profile: Omit<Profile, "user_id"> = {
        id: "prof-ssr-1",
        username: "ssrcreator",
        display_name: "SSR Creator",
        bio: "Testing SSR hydration",
        avatar_url: null,
        theme: "violet",
        background: null,
        upi_id: null,
        instagram: null,
        youtube: null,
        x_url: null,
        linkedin: null,
        plan: "business",
        custom_domain: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        active: true,
        remove_branding: false,
        qr_color: null,
        verified_badge: "none",
        verified_at: null,
        verified_category: null,
      };
      const blocks: Block[] = [
        {
          id: "poll-ssr-1",
          profile_id: "prof-ssr-1",
          position: 0,
          type: "poll",
          title: "Pick a format",
          url: null,
          image_url: null,
          price_inr: null,
          product_id: null,
          active: true,
          created_at: new Date().toISOString(),
          data: {
            poll_options: [
              { id: "opt-a", text: "Video", votes: 3 },
              { id: "opt-b", text: "Audio", votes: 1 },
            ],
          } as any,
        },
        {
          id: "cd-ssr-1",
          profile_id: "prof-ssr-1",
          position: 1,
          type: "countdown",
          title: "Launch Drop",
          url: "https://qrslice.com",
          image_url: null,
          price_inr: null,
          product_id: null,
          active: true,
          created_at: new Date().toISOString(),
          data: {
            target_date: new Date(Date.now() + 86400000).toISOString(),
            button_text: "Notify Me",
          } as any,
        },
      ];

      // 1. Render SSR HTML (no localStorage vote read during SSR)
      const ssrHtml = renderToString(
        withQueryClient(createElement(PublicPageView, { profile, blocks, products: [] })),
      );

      // 2. Client has pre-existing poll vote in localStorage before hydration
      localStorage.setItem("qrslice_poll_poll-ssr-1", "opt-a");
      const container = document.createElement("div");
      container.innerHTML = ssrHtml;
      document.body.appendChild(container);

      const recoverableErrors: unknown[] = [];
      const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      let root: ReturnType<typeof hydrateRoot> | undefined;
      try {
        act(() => {
          root = hydrateRoot(
            container,
            withQueryClient(createElement(PublicPageView, { profile, blocks, products: [] })),
            {
              onRecoverableError: (err) => recoverableErrors.push(err),
            },
          );
        });

        expect(recoverableErrors).toHaveLength(0);
        const hydrationCalls = errSpy.mock.calls.filter((args) =>
          String(args[0] ?? "")
            .toLowerCase()
            .includes("hydrat"),
        );
        expect(hydrationCalls).toHaveLength(0);
      } finally {
        errSpy.mockRestore();
        act(() => {
          root?.unmount();
        });
        container.remove();
      }

      // 3. preview={true} renders zero <h1> elements
      const { container: previewContainer } = render(
        withQueryClient(
          createElement(PublicPageView, { profile, blocks, products: [], preview: true }),
        ),
      );
      expect(previewContainer.querySelectorAll("h1")).toHaveLength(0);
    });

    it("renders <main id='main-content'> in ProfileNotFound and FriendlyError", () => {
      const r1 = render(withQueryClient(createElement(ProfileNotFound)));
      expect(r1.container.querySelector("main#main-content")).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/doesn't exist/i);
      r1.unmount();

      const r2 = render(withQueryClient(createElement(FriendlyError)));
      expect(r2.container.querySelector("main#main-content")).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/didn't load/i);
    });
  });
});
