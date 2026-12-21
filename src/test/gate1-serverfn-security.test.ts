import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import crypto from "node:crypto";

// ============================================================================
// Programmable In-Memory Supabase & Request Harness for Black-Box ServerFn Tests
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
  mutations: [] as MockMutation[],
  rpcHandler: (_fn: string, _args: any): { data: any; error: any } => ({ data: true, error: null }),
  tableErrorOnce: new Map<string, any>(),
}));

function resetHarness() {
  harnessState.authHeader = null;
  harnessState.claims = null;
  harnessState.tables.clear();
  harnessState.mutations.length = 0;
  harnessState.tableErrorOnce.clear();
  harnessState.rpcHandler = () => ({ data: true, error: null });
}

function makeQueryBuilder(table: string, isAdmin: boolean) {
  const filters: Array<{ op: string; col: string; val: unknown }> = [];
  let pendingOp: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  let pendingPayload: any = null;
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
    const forcedErr = harnessState.tableErrorOnce.get(table);
    if (forcedErr) {
      harnessState.tableErrorOnce.delete(table);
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
      setRows([...rows, item]);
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

    // select
    let matched = rows.filter(matches);
    // Simulate public RLS when !isAdmin
    if (!isAdmin) {
      if (table === "products") {
        matched = matched.filter((p) => p.status === "published");
      }
    }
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

    // Hydrate simple foreign joins used by store.functions.ts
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
      if ((table === "payouts" || table === "payout_settings") && r.profile_id) {
        const prof = (harnessState.tables.get("profiles") ?? []).find((p) => p.id === r.profile_id);
        if (prof) copy.profile = prof;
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
      if (pendingOp === "select") {
        selectOpts = opts;
      }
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
    upsert: (payload: any) => {
      pendingOp = "upsert";
      pendingPayload = payload;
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

function makeMockClient(isAdmin: boolean) {
  return {
    from: (table: string) => makeQueryBuilder(table, isAdmin),
    rpc: async (fn: string, args: any) => harnessState.rpcHandler(fn, args),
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
  getRequestHeader: (_name: string) => "203.0.113.42",
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => makeMockClient(false),
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: makeMockClient(true),
  hasSupabaseAdminConfig: () => true,
  hasSupabasePublicConfig: () => true,
}));

// Import modules under test AFTER mocks are established
import {
  completeStorePaidOrder,
  saveStoreProduct,
  getStoreDownloadDetails,
  serveStoreDownload,
  resendStoreDownloadReceipt,
  getPayoutSettings,
  getAdminStoreData,
  getPublicProductBySlug,
  initStoreCheckout,
} from "@/lib/store.functions";
import {
  confirmSubscriptionMock,
  syncSubscriptionWebhookCore,
  createSubscriptionOrder,
  verifySubscriptionPayment,
} from "@/lib/billing.functions";
import { handleRazorpayWebhookRequest, handleCreateOrderRequest } from "@/lib/razorpay.server";
import { createRazorpayOrderFn } from "@/lib/razorpay.functions";
import {
  getAccess,
  getAdminData,
  adminAction,
  getModeratorData,
  moderatorAction,
} from "@/lib/admin.functions";
import {
  getPublicPage,
  recordEvent,
  submitContactMessageFn,
  submitPollVoteFn,
} from "@/lib/public.functions";
import { resolveDynamicQrCore, recordScanTelemetry } from "@/lib/qr.functions";

function setAuthUser(userId: string, email: string, aal: string = "aal2") {
  harnessState.authHeader = "Bearer header.payload.signature";
  harnessState.claims = { sub: userId, email, aal, user_metadata: { full_name: "Test User" } };
}

describe("Gate 1 Black-Box Security, Auth, Payment & Store Integration Suite", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetHarness();
    process.env["SUPABASE_URL"] = "https://example.supabase.co";
    process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test";
    // In-memory harness: explicit dev/test opt-in for memState fallback.
    // Production (and any env without this flag) fails closed instead.
    process.env["NODE_ENV"] = "test";
    process.env["ALLOW_MEM_STATE_FALLBACK"] = "true";
    process.env["RAZORPAY_KEY_ID"] = "rzp_test_key_123";
    process.env["RAZORPAY_KEY_SECRET"] = "test_rzp_secret_key_for_gate1";
    process.env["RAZORPAY_WEBHOOK_SECRET"] = "test_whsec_secret_for_gate1";
    process.env["DOWNLOAD_TOKEN_SECRET"] = "test_download_token_secret_for_gate1";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  // =========================================================================
  // 1. Store Checkout, Ownership, Download Token & Masking
  // =========================================================================
  describe("1. Store Checkout, File Ownership & Download Consumption", () => {
    const orderUuid = "11111111-1111-4111-8111-111111111111";
    const prodUuid = "22222222-2222-4222-8222-222222222222";
    const otherProdUuid = "33333333-3333-4333-8333-333333333333";

    it("rejects completeStorePaidOrder when signature is invalid even if order is already paid", async () => {
      harnessState.tables.set("orders", [
        {
          id: orderUuid,
          profile_id: "prof-1",
          product_id: prodUuid,
          buyer_name: "Alice",
          buyer_email: "alice@example.com",
          amount_inr: 199,
          razorpay_order_id: "order_paid_123",
          razorpay_payment_id: "pay_paid_123",
          status: "paid",
        },
      ]);
      harnessState.tables.set("download_tokens", [
        {
          id: "dt-1",
          order_id: orderUuid,
          token: "dtk_existing_secret_token",
          downloads_used: 0,
          max_downloads: 5,
          expires_at: new Date(Date.now() + 86400000).toISOString(),
        },
      ]);

      await expect(
        completeStorePaidOrder({
          data: {
            productId: prodUuid,
            buyerName: "Alice",
            buyerEmail: "alice@example.com",
            amountInr: 199,
            razorpayOrderId: "order_paid_123",
            razorpayPaymentId: "pay_paid_123",
            razorpaySignature: "forged_bad_signature",
          },
        }),
      ).rejects.toThrow(/verified/i);
    });

    it("rejects completeStorePaidOrder when productId or buyerEmail does not match order", async () => {
      const rzpOrderId = "order_bind_123";
      const rzpPayId = "pay_bind_123";
      const validSig = crypto
        .createHmac("sha256", process.env["RAZORPAY_KEY_SECRET"]!)
        .update(`${rzpOrderId}|${rzpPayId}`)
        .digest("hex");

      harnessState.tables.set("orders", [
        {
          id: orderUuid,
          profile_id: "prof-1",
          product_id: prodUuid,
          buyer_name: "Alice",
          buyer_email: "alice@example.com",
          amount_inr: 199,
          razorpay_order_id: rzpOrderId,
          razorpay_payment_id: null,
          status: "pending",
        },
      ]);

      await expect(
        completeStorePaidOrder({
          data: {
            productId: otherProdUuid,
            buyerName: "Alice",
            buyerEmail: "alice@example.com",
            amountInr: 199,
            razorpayOrderId: rzpOrderId,
            razorpayPaymentId: rzpPayId,
            razorpaySignature: validSig,
          },
        }),
      ).rejects.toThrow(/product/i);

      await expect(
        completeStorePaidOrder({
          data: {
            productId: prodUuid,
            buyerName: "Attacker",
            buyerEmail: "attacker@example.com",
            amountInr: 199,
            razorpayOrderId: rzpOrderId,
            razorpayPaymentId: rzpPayId,
            razorpaySignature: validSig,
          },
        }),
      ).rejects.toThrow(/email/i);
    });

    it("rejects saveStoreProduct for free-plan creators and blocks cross-user storagePath traversal", async () => {
      const userId = "user-creator-1";
      const profId = "prof-creator-1";
      setAuthUser(userId, "creator@example.com");

      // 1. Free plan rejected with 403
      harnessState.tables.set("profiles", [{ id: profId, user_id: userId, plan: "free" }]);
      await expect(
        saveStoreProduct({
          data: {
            profileId: profId,
            title: "My Pack",
            priceInr: 0,
            status: "published",
          },
        }),
      ).rejects.toThrow(/403|Upgrade to Pro/i);

      // 2. Pro plan cannot attach another user's storagePath or '..' traversal
      harnessState.tables.set("profiles", [{ id: profId, user_id: userId, plan: "pro" }]);
      await expect(
        saveStoreProduct({
          data: {
            profileId: profId,
            title: "Stolen Pack",
            priceInr: 0,
            status: "published",
            files: [
              {
                fileName: "secret.pdf",
                storagePath: "victim-user-id/secret.pdf",
              },
            ],
          },
        }),
      ).rejects.toThrow(/403|ownership/i);

      await expect(
        saveStoreProduct({
          data: {
            profileId: profId,
            title: "Traversal Pack",
            priceInr: 0,
            status: "published",
            files: [
              {
                fileName: "secret.pdf",
                storagePath: `${userId}/../victim-user-id/secret.pdf`,
              },
            ],
          },
        }),
      ).rejects.toThrow(/403|ownership/i);

      // 3. Pro plan with valid ${userId}/ prefix succeeds
      const ok = await saveStoreProduct({
        data: {
          profileId: profId,
          title: "Legit Pack",
          priceInr: 0,
          status: "published",
          files: [
            {
              fileName: "guide.pdf",
              storagePath: `${userId}/guide.pdf`,
              sizeBytes: 1024,
              mimeType: "application/pdf",
            },
          ],
        },
      });
      expect(ok.success).toBe(true);
    });

    it("does NOT increment downloads_used on getStoreDownloadDetails, only on serveStoreDownload", async () => {
      harnessState.tables.set("orders", [
        {
          id: orderUuid,
          profile_id: "prof-1",
          product_id: prodUuid,
          buyer_email: "buyer@example.com",
          status: "paid",
        },
      ]);
      harnessState.tables.set("products", [{ id: prodUuid, title: "LUTs Bundle" }]);
      harnessState.tables.set("product_files", [
        {
          id: "file-1",
          product_id: prodUuid,
          file_name: "pack.zip",
          storage_path: "user-1/pack.zip",
          size_bytes: 4096,
          position: 0,
        },
      ]);
      harnessState.tables.set("download_tokens", [
        {
          id: "tok-1",
          order_id: orderUuid,
          token: "dtk_test_non_consuming_token",
          downloads_used: 0,
          max_downloads: 5,
          expires_at: new Date(Date.now() + 86400000).toISOString(),
        },
      ]);

      // Inspecting download details (page mount) never increments downloads_used
      const details = await getStoreDownloadDetails({
        data: { token: "dtk_test_non_consuming_token" },
      });
      expect(details.expired).toBe(false);
      if (!details.expired) {
        expect(details.remainingDownloads).toBe(5);
        expect(details.files).toHaveLength(1);
      }
      expect(harnessState.tables.get("download_tokens")![0].downloads_used).toBe(0);

      // Triggering actual download consumes 1 download atomically
      const dl = await serveStoreDownload({ data: { token: "dtk_test_non_consuming_token" } });
      expect(dl.expired).toBe(false);
      expect(harnessState.tables.get("download_tokens")![0].downloads_used).toBe(1);
      if (!dl.expired) {
        expect(dl.remainingDownloads).toBe(4);
      }

      // Exhaust remaining downloads -> 6th attempt must be blocked
      harnessState.tables.get("download_tokens")![0].downloads_used = 5;
      const exhausted = await serveStoreDownload({
        data: { token: "dtk_test_non_consuming_token" },
      });
      expect(exhausted.expired).toBe(true);
    });

    it("enforces email match on resendStoreDownloadReceipt and supports non-UUID tokens", async () => {
      harnessState.tables.set("orders", [
        {
          id: orderUuid,
          profile_id: "prof-1",
          product_id: prodUuid,
          buyer_name: "Buyer",
          buyer_email: "buyer@example.com",
          amount_inr: 199,
          status: "paid",
        },
      ]);
      harnessState.tables.set("download_tokens", [
        {
          id: "tok-1",
          order_id: orderUuid,
          token: "dtk_old_token_abc",
          downloads_used: 5,
          max_downloads: 5,
          expires_at: new Date(Date.now() - 1000).toISOString(),
        },
      ]);

      // Wrong buyer email must fail
      await expect(
        resendStoreDownloadReceipt({
          data: { email: "stranger@example.com", tokenOrOrderId: "dtk_old_token_abc" },
        }),
      ).rejects.toThrow(/no completed order/i);

      // Matching buyer email with non-UUID token succeeds and issues fresh token
      const res = await resendStoreDownloadReceipt({
        data: { email: "buyer@example.com", tokenOrOrderId: "dtk_old_token_abc" },
      });
      expect(res.success).toBe(true);
      // Prior tokens are revoked; only the fresh HMAC-hashed token remains.
      const tokens = harnessState.tables.get("download_tokens")!;
      expect(tokens).toHaveLength(1);
      expect(tokens[0].token).toMatch(/^dtkh_/);
      expect(tokens[0].token).not.toBe("dtk_old_token_abc");
      expect(tokens[0].downloads_used).toBe(0);
    });

    it("masks bank_account_number and upi_id in getPayoutSettings and getAdminStoreData", async () => {
      const adminId = "admin-uid-1";
      const creatorId = "creator-uid-1";
      const profId = "prof-uid-1";

      harnessState.tables.set("profiles", [
        { id: profId, user_id: creatorId, username: "creator1", plan: "pro" },
      ]);
      harnessState.tables.set("payout_settings", [
        {
          id: "ps-1",
          profile_id: profId,
          method: "bank",
          account_holder_name: "Creator One",
          bank_account_number: "987654321012",
          ifsc: "HDFC0001234",
          upi_id: "secretcreator@okhdfc",
          status: "approved",
        },
      ]);
      harnessState.tables.set("payouts", [
        {
          id: "pay-1",
          profile_id: profId,
          amount_inr: 60000,
          status: "requested",
          requested_at: new Date().toISOString(),
        },
      ]);

      // Creator calling getPayoutSettings receives masked values only
      setAuthUser(creatorId, "creator@example.com");
      const ps = await getPayoutSettings({ data: { profileId: profId } });
      expect(ps?.bank_account_number).toBe("••••••••1012");
      expect(ps?.upi_id).toBe("se••••@okhdfc");
      expect(JSON.stringify(ps)).not.toContain("987654321012");
      expect(JSON.stringify(ps)).not.toContain("secretcreator@okhdfc");

      // Admin calling getAdminStoreData receives masked payout destinations only
      setAuthUser(adminId, "admin@example.com");
      harnessState.rpcHandler = (fn, args) => {
        if (fn === "has_role" && args._user_id === adminId && args._role === "admin") {
          return { data: true, error: null };
        }
        return { data: false, error: null };
      };
      const adminStore = await getAdminStoreData();
      const serialized = JSON.stringify(adminStore);
      expect(serialized).not.toContain("987654321012");
      expect(serialized).not.toContain("secretcreator@okhdfc");
      expect(adminStore.payoutQueue[0]?.payoutDestination).toContain("••••••••1012");
    });
  });

  // =========================================================================
  // 2. Billing Gate & Webhook Idempotency
  // =========================================================================
  describe("2. Subscription Mock Gate & Razorpay Webhook Handling", () => {
    it("rejects confirmSubscriptionMock when ALLOW_MOCK_BILLING is disabled or in production", async () => {
      setAuthUser("user-1", "user@example.com");
      delete process.env["ALLOW_MOCK_BILLING"];
      process.env["NODE_ENV"] = "test";

      await expect(
        confirmSubscriptionMock({
          data: { plan: "pro", billingCycle: "monthly" },
        }),
      ).rejects.toThrow(/403|disabled|Unauthorized/i);

      // Even if ALLOW_MOCK_BILLING=true, production must still reject!
      process.env["ALLOW_MOCK_BILLING"] = "true";
      process.env["NODE_ENV"] = "production";

      await expect(
        confirmSubscriptionMock({
          data: { plan: "business", billingCycle: "annual" },
        }),
      ).rejects.toThrow(/403|disabled|Unauthorized/i);
    });

    it("processes subscription.activated and subscription.cancelled webhooks idempotently with valid HMAC", async () => {
      const userId = "user-sub-1";
      const profId = "prof-sub-1";
      harnessState.tables.set("profiles", [{ id: profId, user_id: userId, plan: "free" }]);
      harnessState.tables.set("subscriptions", []);

      const activatePayload = JSON.stringify({
        event: "subscription.activated",
        payload: {
          subscription: {
            entity: {
              id: "sub_rzp_live_1",
              customer_id: "cust_1",
              status: "active",
              notes: { userId, profileId: profId, plan: "pro", billingCycle: "annual" },
            },
          },
        },
      });
      const actSig = crypto
        .createHmac("sha256", process.env["RAZORPAY_WEBHOOK_SECRET"]!)
        .update(activatePayload)
        .digest("hex");

      // First delivery activates subscription & upgrades profile
      const res1 = await handleRazorpayWebhookRequest(
        new Request("http://localhost:5173/api/webhooks/razorpay", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Razorpay-Signature": actSig },
          body: activatePayload,
        }),
      );
      expect(res1.status).toBe(200);
      expect(harnessState.tables.get("subscriptions")).toHaveLength(1);
      expect(harnessState.tables.get("profiles")![0].plan).toBe("pro");

      // Duplicate delivery is idempotent (updates existing subscription, does not duplicate)
      const res2 = await handleRazorpayWebhookRequest(
        new Request("http://localhost:5173/api/webhooks/razorpay", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Razorpay-Signature": actSig },
          body: activatePayload,
        }),
      );
      expect(res2.status).toBe(200);
      expect(harnessState.tables.get("subscriptions")).toHaveLength(1);

      // Cancellation stops renewal but retains paid access until period end
      const cancelPayload = JSON.stringify({
        event: "subscription.cancelled",
        payload: {
          subscription: {
            entity: {
              id: "sub_rzp_live_1",
              status: "cancelled",
              notes: { userId, profileId: profId, plan: "pro" },
            },
          },
        },
      });
      const cancelSig = crypto
        .createHmac("sha256", process.env["RAZORPAY_WEBHOOK_SECRET"]!)
        .update(cancelPayload)
        .digest("hex");

      const res3 = await handleRazorpayWebhookRequest(
        new Request("http://localhost:5173/api/webhooks/razorpay", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Razorpay-Signature": cancelSig },
          body: cancelPayload,
        }),
      );
      expect(res3.status).toBe(200);
      expect(harnessState.tables.get("subscriptions")![0].status).toBe("cancelled");
      // Annual period is still running, so Pro is retained after cancellation.
      expect(harnessState.tables.get("profiles")![0].plan).toBe("pro");

      // Once the paid period has ended, a redelivered cancellation downgrades to Free.
      harnessState.tables.get("subscriptions")![0].current_period_end = new Date(
        Date.now() - 1000,
      ).toISOString();
      const res4 = await handleRazorpayWebhookRequest(
        new Request("http://localhost:5173/api/webhooks/razorpay", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Razorpay-Signature": cancelSig },
          body: cancelPayload,
        }),
      );
      expect(res4.status).toBe(200);
      expect(harnessState.tables.get("profiles")![0].plan).toBe("free");
    });
  });

  // =========================================================================
  // 3. RBAC, Suspension, Moderator Scoping & Hardcoded Email Removal
  // =========================================================================
  describe("3. RBAC, Suspension, Public Filtering & Dynamic QR Safety", () => {
    it("denies unauthenticated callers and hardcoded developer emails without user_roles", async () => {
      // Unauthenticated
      await expect(getAccess()).rejects.toThrow(/Unauthorized/i);

      // Developer email without admin/moderator role in user_roles gets zero elevated privileges
      const devId = "dev-no-role-uid";
      setAuthUser(devId, "surajrai1204@gmail.com");
      harnessState.tables.set("user_roles", [{ user_id: devId, role: "user", suspended: false }]);
      harnessState.rpcHandler = () => ({ data: false, error: null });

      const access = await getAccess();
      expect(access).toEqual({ admin: false, moderator: false, suspended: false });

      await expect(getAdminData()).rejects.toThrow(/Forbidden/i);
      await expect(
        adminAction({
          data: { action: "reset_analytics", confirmation: "RESET" },
        }),
      ).rejects.toThrow(/Forbidden/i);
    });

    it("rejects suspended users in auth middleware and strips admin/moderator privileges", async () => {
      const suspendedAdminId = "suspended-admin-1";
      setAuthUser(suspendedAdminId, "staff@qrslice.com");
      harnessState.tables.set("user_roles", [
        { user_id: suspendedAdminId, role: "admin", suspended: true },
      ]);

      // Suspension fails closed in requireSupabaseAuth, before getAccess runs.
      await expect(getAccess()).rejects.toThrow(/Forbidden: Account is suspended/i);

      await expect(getAdminData()).rejects.toThrow(/Forbidden/i);
      await expect(getModeratorData()).rejects.toThrow(/Forbidden/i);
    });

    it("enforces moderator scoping (can moderate, cannot run adminAction or role_change)", async () => {
      const modId = "mod-uid-1";
      const targetUid = "11111111-1111-4111-8111-111111111111";
      setAuthUser(modId, "mod@qrslice.com");
      harnessState.tables.set("user_roles", [
        { user_id: modId, role: "moderator", suspended: false },
      ]);
      harnessState.tables.set("profiles", []);
      harnessState.tables.set("products", []);

      const access = await getAccess();
      expect(access).toEqual({ admin: false, moderator: true, suspended: false });

      // Moderator CAN access moderator desk
      const modData = await getModeratorData();
      expect(modData.isAdmin).toBe(false);

      // Moderator CANNOT access admin data or admin mutations
      await expect(getAdminData()).rejects.toThrow(/Forbidden/i);
      await expect(
        adminAction({
          data: { action: "role_change", userId: targetUid, role: "admin" },
        }),
      ).rejects.toThrow(/Forbidden/i);

      // Moderator CANNOT submit disallowed action to moderatorAction
      await expect(
        moderatorAction({
          data: { action: "reset_analytics" } as any,
        }),
      ).rejects.toThrow();
    });

    it("supports admin role_change for admin, moderator, and user and masks buyer_email in getAdminData", async () => {
      const adminId = "admin-uid-99";
      const targetUid = "44444444-4444-4444-8444-444444444444";
      setAuthUser(adminId, "owner@qrslice.com");
      harnessState.tables.set("user_roles", [
        { user_id: adminId, role: "admin", suspended: false },
        { user_id: targetUid, role: "user", suspended: false },
      ]);
      harnessState.tables.set("orders", [
        {
          id: "ord-a1",
          profile_id: "p-1",
          product_id: "pr-1",
          buyer_email: "privatebuyer@gmail.com",
          amount_inr: 299,
          status: "paid",
          created_at: new Date().toISOString(),
        },
      ]);
      harnessState.rpcHandler = (fn) => {
        if (fn === "admin_overview") return { data: { views: 0, clicks: 0 }, error: null };
        if (fn === "admin_user_rows") return { data: [], error: null };
        if (fn === "admin_profile_rows") return { data: [], error: null };
        return { data: true, error: null };
      };

      await adminAction({
        data: { action: "role_change", userId: targetUid, role: "moderator" },
      });
      const updatedRole = harnessState.tables
        .get("user_roles")!
        .find((r) => r.user_id === targetUid);
      expect(updatedRole?.role).toBe("moderator");

      const adminData = await getAdminData();
      expect(adminData.orders[0]?.buyer_email).toBe("p•••@gmail.com");
      expect(JSON.stringify(adminData.orders)).not.toContain("privatebuyer@gmail.com");
    });

    it("excludes inactive profiles and unpublished products in getPublicPage", async () => {
      harnessState.tables.set("profiles", [
        {
          id: "prof-inactive",
          user_id: "u-1",
          username: "hiddenuser",
          active: false,
          plan: "pro",
        },
        {
          id: "prof-active",
          user_id: "u-2",
          username: "visibleuser",
          active: true,
          plan: "pro",
          verified_badge: "blue",
          verified_at: new Date().toISOString(),
          verified_category: "creator",
        },
      ]);
      harnessState.tables.set("blocks", []);
      harnessState.tables.set("products", [
        {
          id: "p-pub",
          profile_id: "prof-active",
          title: "Published Pack",
          slug: "published-pack",
          price_inr: 99,
          status: "published",
        },
        {
          id: "p-draft",
          profile_id: "prof-active",
          title: "Secret Draft",
          slug: "secret-draft",
          price_inr: 99,
          status: "draft",
        },
      ]);

      expect(await getPublicPage({ data: { username: "hiddenuser" } })).toBeNull();

      const pub = await getPublicPage({ data: { username: "visibleuser" } });
      expect(pub).not.toBeNull();
      expect(pub!.profile.verified_badge).toBe("blue");
      expect(pub!.products.map((p) => p.title)).toEqual(["Published Pack"]);
    });

    it("rejects inactive/suspended profiles and unsafe destinationUrls in resolveDynamicQrCore", async () => {
      harnessState.tables.set("profiles", [
        { id: "p-inactive", user_id: "u-in", active: false },
        { id: "p-susp", user_id: "u-susp", active: true },
        { id: "p-ok", user_id: "u-ok", active: true },
      ]);
      harnessState.tables.set("user_roles", [
        { user_id: "u-susp", role: "user", suspended: true },
        { user_id: "u-ok", role: "user", suspended: false },
      ]);
      harnessState.tables.set("dynamic_qrs", [
        {
          id: "qr-in",
          profile_id: "p-inactive",
          code: "inactive-prof",
          destination_url: "https://example.com",
          title: "T1",
          is_active: true,
        },
        {
          id: "qr-susp",
          profile_id: "p-susp",
          code: "suspended-prof",
          destination_url: "https://example.com",
          title: "T2",
          is_active: true,
        },
        {
          id: "qr-xss",
          profile_id: "p-ok",
          code: "xss-dest",
          destination_url: "javascript:alert(1)",
          title: "T3",
          is_active: true,
        },
        {
          id: "qr-ssrf",
          profile_id: "p-ok",
          code: "ssrf-dest",
          destination_url: "https://169.254.169.254/latest/meta-data",
          title: "T4",
          is_active: true,
        },
        {
          id: "qr-good",
          profile_id: "p-ok",
          code: "good-dest",
          destination_url: "https://qrslice.com/pricing",
          title: "T5",
          is_active: true,
        },
      ]);

      expect((await resolveDynamicQrCore("inactive-prof")).isActive).toBe(false);
      expect((await resolveDynamicQrCore("suspended-prof")).isActive).toBe(false);
      expect((await resolveDynamicQrCore("xss-dest")).isActive).toBe(false);
      expect((await resolveDynamicQrCore("ssrf-dest")).isActive).toBe(false);

      const ok = await resolveDynamicQrCore("good-dest");
      expect(ok.found).toBe(true);
      expect(ok.isActive).toBe(true);
      expect(ok.destinationUrl).toBe("https://qrslice.com/pricing");
    });

    it("enforces hit_rate rate limiting and input validation on public mutations and scan telemetry", async () => {
      harnessState.tables.set("profiles", [{ id: "p-1", active: true }]);
      harnessState.tables.set("blocks", [
        {
          id: "poll-1",
          profile_id: "p-1",
          type: "poll",
          active: true,
          data: { poll_options: [{ id: "opt-a", label: "A", votes: 0 }] },
        },
      ]);

      // Invalid contact inputs rejected
      await expect(
        submitContactMessageFn({
          data: {
            name: "A",
            email: "bad-email",
            subject: "Hi",
            message: "short",
          },
        }),
      ).rejects.toThrow();

      // Invalid poll option rejected
      await expect(
        submitPollVoteFn({
          data: { profileId: "p-1", blockId: "poll-1", optionId: "nonexistent" },
        }),
      ).rejects.toThrow(/Invalid poll option/i);

      // When hit_rate returns false, mutations are rate-limited / blocked
      harnessState.rpcHandler = (fn) => {
        if (fn === "hit_rate") return { data: false, error: null };
        return { data: true, error: null };
      };

      const ev = await recordEvent({ data: { profileId: "p-1", type: "view" } });
      expect(ev.ok).toBe(false);

      await expect(
        submitContactMessageFn({
          data: {
            name: "Rohan",
            email: "rohan@example.com",
            subject: "Support Question",
            message: "This is a valid support message.",
          },
        }),
      ).rejects.toThrow(/Too many messages/i);

      await expect(
        submitPollVoteFn({
          data: { profileId: "p-1", blockId: "poll-1", optionId: "opt-a" },
        }),
      ).rejects.toThrow(/Too many poll/i);

      await recordScanTelemetry({
        code: "c1",
        qrId: "q1",
        profileId: "p-1",
        timestamp: new Date().toISOString(),
      });
      expect(harnessState.mutations.filter((m) => m.table === "dynamic_qr_scans")).toHaveLength(0);
    });
  });

  // =========================================================================
  // 4. Round 2 Payment, Sandbox Isolation, Subscription & Store Plan Hardening
  // =========================================================================
  describe("4. Sandbox Order Isolation, Subscription Verification & Paid Store Gating", () => {
    it("strips reserved notes keys and tags purpose='sandbox_tool' in handleCreateOrderRequest and createRazorpayOrderFn, and ignores them in webhooks", async () => {
      const attackerUid = "attacker-uid-1";
      setAuthUser(attackerUid, "attacker@example.com");
      // Sandbox order creation is admin-only: a non-admin is rejected outright.
      harnessState.tables.set("user_roles", [
        { user_id: attackerUid, role: "user", suspended: false },
      ]);

      const capturedPayloads: Array<Record<string, any>> = [];
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
        const url = typeof input === "string" ? input : input instanceof Request ? input.url : "";
        if (url.includes("api.razorpay.com/v1/orders")) {
          const parsedBody = init?.body ? JSON.parse(String(init.body)) : {};
          capturedPayloads.push(parsedBody);
          return new Response(
            JSON.stringify({
              id: `order_sandbox_api_${capturedPayloads.length}`,
              amount: parsedBody.amount,
              currency: parsedBody.currency,
              receipt: parsedBody.receipt,
              status: "created",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        throw new Error(`Unexpected fetch URL in test: ${url}`);
      });

      try {
        // Non-admin cannot use the sandbox server function at all.
        await expect(
          createRazorpayOrderFn({ data: { amount: 100, currency: "INR", notes: {} } }),
        ).rejects.toThrow(/Admin access required/i);
        // Promote to admin: even an admin cannot forge reserved notes keys.
        harnessState.tables.set("user_roles", [
          { user_id: attackerUid, role: "admin", suspended: false },
        ]);

        // 1. /api/create-order HTTP handler strips reserved keys and forces purpose='sandbox_tool'
        const req = new Request("http://localhost:5173/api/create-order", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer header.payload.signature",
          },
          body: JSON.stringify({
            amount: 50000,
            currency: "INR",
            notes: {
              type: "subscription",
              plan: "business",
              billingCycle: "annual",
              productId: "prod-123",
              userId: "victim-uid",
              profileId: "victim-prof",
              orderId: "ord-forged",
              purpose: "subscription",
              customNote: "safe-label",
            },
          }),
        });

        const apiRes = await handleCreateOrderRequest(req);
        expect(apiRes.status).toBe(200);

        // 2. createRazorpayOrderFn server function strips reserved keys and forces purpose='sandbox_tool'
        const fnRes = await createRazorpayOrderFn({
          data: {
            amount: 25000,
            currency: "INR",
            notes: {
              type: "subscription",
              plan: "pro",
              billingCycle: "monthly",
              productId: "prod-999",
              userId: "victim-uid",
              profileId: "victim-prof",
              orderId: "ord-forged-2",
              purpose: "store_order",
              memo: "demo-test",
            },
          },
        });
        expect(fnRes.order_id).toBe("order_sandbox_api_2");

        expect(capturedPayloads).toHaveLength(2);
        for (const payload of capturedPayloads) {
          const notes = payload.notes;
          expect(notes.purpose).toBe("sandbox_tool");
          expect(notes.authenticatedUserId).toBe(attackerUid);
          expect(notes.type).toBeUndefined();
          expect(notes.plan).toBeUndefined();
          expect(notes.billingCycle).toBeUndefined();
          expect(notes.productId).toBeUndefined();
          expect(notes.userId).toBeUndefined();
          expect(notes.profileId).toBeUndefined();
          expect(notes.orderId).toBeUndefined();
        }
        expect(capturedPayloads[0]!.notes.customNote).toBe("safe-label");
        expect(capturedPayloads[1]!.notes.memo).toBe("demo-test");

        // 3. handleRazorpayWebhookRequest must ignore any event tagged with purpose='sandbox_tool'
        harnessState.tables.set("profiles", [
          { id: "prof-v", user_id: "victim-uid", plan: "free" },
        ]);
        harnessState.tables.set("subscriptions", []);

        const sandboxWebhookPayload = JSON.stringify({
          event: "payment.captured",
          payload: {
            payment: {
              entity: {
                id: "pay_sandbox_1",
                order_id: "order_sandbox_api_1",
                amount: 287000,
                currency: "INR",
                notes: {
                  purpose: "sandbox_tool",
                  type: "subscription",
                  userId: "victim-uid",
                  plan: "business",
                  billingCycle: "annual",
                },
              },
            },
          },
        });
        const sig = crypto
          .createHmac("sha256", process.env["RAZORPAY_WEBHOOK_SECRET"]!)
          .update(sandboxWebhookPayload)
          .digest("hex");

        const whRes = await handleRazorpayWebhookRequest(
          new Request("http://localhost:5173/api/webhooks/razorpay", {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Razorpay-Signature": sig },
            body: sandboxWebhookPayload,
          }),
        );
        expect(whRes.status).toBe(200);
        const whJson = await whRes.json();
        expect(whJson.ignored).toBe("sandbox_tool");
        expect(harnessState.tables.get("subscriptions")).toHaveLength(0);
        expect(harnessState.tables.get("profiles")![0].plan).toBe("free");
      } finally {
        fetchSpy.mockRestore();
      }
    });

    it("rejects underpaid and non-INR subscription webhooks in syncSubscriptionWebhookCore", async () => {
      const userId = "user-underpaid-1";
      const profId = "prof-underpaid-1";
      harnessState.tables.set("profiles", [{ id: profId, user_id: userId, plan: "free" }]);
      harnessState.tables.set("subscriptions", []);

      // 1. Underpaid payment.captured: ₹10 (1000 paise) for Pro monthly (₹149)
      const underpaidRes = await syncSubscriptionWebhookCore({
        event: "payment.captured",
        payload: {
          payment: {
            entity: {
              id: "pay_under_1",
              order_id: "order_under_1",
              amount: 1000,
              currency: "INR",
              notes: { userId, profileId: profId, plan: "pro", billingCycle: "monthly" },
            },
          },
        },
      });
      expect(underpaidRes.ignored).toMatch(/Underpaid payment amount/i);
      expect(harnessState.tables.get("subscriptions")).toHaveLength(0);
      expect(harnessState.tables.get("profiles")![0].plan).toBe("free");

      // 2. Non-INR currency (USD) on order.paid even if numeric amount >= 1430
      const nonInrRes = await syncSubscriptionWebhookCore({
        event: "order.paid",
        payload: {
          order: {
            entity: {
              id: "order_usd_1",
              amount: 143000,
              currency: "USD",
              notes: { userId, profileId: profId, plan: "pro", billingCycle: "annual" },
            },
          },
        },
      });
      expect(nonInrRes.ignored).toMatch(/Non-INR order currency/i);
      expect(harnessState.tables.get("subscriptions")).toHaveLength(0);
      expect(harnessState.tables.get("profiles")![0].plan).toBe("free");

      // 3. Underpaid order.paid for Business annual (₹1430 < ₹2870)
      const underpaidOrderRes = await syncSubscriptionWebhookCore({
        event: "order.paid",
        payload: {
          order: {
            entity: {
              id: "order_under_biz",
              amount: 143000,
              currency: "INR",
              notes: { userId, profileId: profId, plan: "business", billingCycle: "annual" },
            },
          },
        },
      });
      expect(underpaidOrderRes.ignored).toMatch(/Underpaid order amount/i);
      expect(harnessState.tables.get("subscriptions")).toHaveLength(0);
      expect(harnessState.tables.get("profiles")![0].plan).toBe("free");
    });

    it("enforces fail-closed verifySubscriptionPayment when neither intent nor remoteOrder confirms amount/currency/plan/user", async () => {
      const userId = "user-sub-verify-1";
      const profId = "prof-sub-verify-1";
      setAuthUser(userId, "subscriber@example.com");
      harnessState.tables.set("profiles", [{ id: profId, user_id: userId, plan: "free" }]);
      harnessState.tables.set("user_roles", [{ user_id: userId, role: "user", suspended: false }]);
      harnessState.tables.set("subscriptions", []);

      const unknownOrderId = "order_unknown_no_intent";
      const paymentId = "pay_valid_hmac_1";
      const validSig = crypto
        .createHmac("sha256", process.env["RAZORPAY_KEY_SECRET"]!)
        .update(`${unknownOrderId}|${paymentId}`)
        .digest("hex");

      // 1. Valid HMAC signature, no local intent, remote Razorpay GET returns 404 -> MUST FAIL CLOSED
      const fetch404 = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify({ error: { description: "Order not found" } }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        }),
      );
      try {
        await expect(
          verifySubscriptionPayment({
            data: {
              plan: "business",
              billingCycle: "annual",
              profileId: profId,
              razorpayOrderId: unknownOrderId,
              razorpayPaymentId: paymentId,
              razorpaySignature: validSig,
            },
          }),
        ).rejects.toThrow(/Unable to verify order amount, plan, and ownership/i);
        expect(harnessState.tables.get("profiles")![0].plan).toBe("free");
      } finally {
        fetch404.mockRestore();
      }

      // 2. Remote Razorpay order belongs to a different user or has sandbox_tool purpose -> MUST FAIL
      const fetchMismatch = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: unknownOrderId,
            status: "paid",
            amount: 287000,
            amount_paid: 287000,
            currency: "INR",
            notes: {
              purpose: "sandbox_tool",
              userId,
              plan: "business",
              billingCycle: "annual",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
      try {
        await expect(
          verifySubscriptionPayment({
            data: {
              plan: "business",
              billingCycle: "annual",
              profileId: profId,
              razorpayOrderId: unknownOrderId,
              razorpayPaymentId: paymentId,
              razorpaySignature: validSig,
            },
          }),
        ).rejects.toThrow(/Sandbox tool orders cannot activate subscriptions/i);
      } finally {
        fetchMismatch.mockRestore();
      }

      // 3. Remote Razorpay order has underpaid amount -> MUST FAIL
      const fetchUnderpaid = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: unknownOrderId,
            status: "paid",
            amount: 14900,
            amount_paid: 14900,
            currency: "INR",
            notes: {
              type: "subscription",
              userId,
              plan: "business",
              billingCycle: "annual",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
      try {
        await expect(
          verifySubscriptionPayment({
            data: {
              plan: "business",
              billingCycle: "annual",
              profileId: profId,
              razorpayOrderId: unknownOrderId,
              razorpayPaymentId: paymentId,
              razorpaySignature: validSig,
            },
          }),
        ).rejects.toThrow(/Order amount or currency mismatch/i);
      } finally {
        fetchUnderpaid.mockRestore();
      }

      // 4. Remote Razorpay order confirms all fields -> SUCCEEDS and activates plan
      const fetchConfirm = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: unknownOrderId,
            status: "paid",
            amount: 287000,
            amount_paid: 287000,
            currency: "INR",
            notes: {
              type: "subscription",
              userId,
              plan: "business",
              billingCycle: "annual",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
      try {
        const ok = await verifySubscriptionPayment({
          data: {
            plan: "business",
            billingCycle: "annual",
            profileId: profId,
            razorpayOrderId: unknownOrderId,
            razorpayPaymentId: paymentId,
            razorpaySignature: validSig,
          },
        });
        expect(ok.success).toBe(true);
        expect(ok.plan).toBe("business");
        expect(ok.amount).toBe(2870);
        expect(harnessState.tables.get("profiles")![0].plan).toBe("business");
        expect(harnessState.tables.get("subscriptions")).toHaveLength(1);
      } finally {
        fetchConfirm.mockRestore();
      }
    });

    it("exercises createSubscriptionOrder and Razorpay webhook real server logic", async () => {
      const userId = "user-create-sub-1";
      const profId = "prof-create-sub-1";
      setAuthUser(userId, "procreator@example.com");
      harnessState.tables.set("profiles", [{ id: profId, user_id: userId, plan: "free" }]);
      harnessState.tables.set("user_roles", [{ user_id: userId, role: "user", suspended: false }]);
      harnessState.tables.set("subscriptions", []);

      // 1. createSubscriptionOrder creates server-side Razorpay order with canonical ₹1,430 amount
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
        const url = typeof input === "string" ? input : input instanceof Request ? input.url : "";
        if (url === "https://api.razorpay.com/v1/orders") {
          const body = JSON.parse(String(init?.body || "{}"));
          return new Response(
            JSON.stringify({
              id: "order_sub_real_1430",
              amount: body.amount,
              currency: body.currency,
              status: "created",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(JSON.stringify({}), { status: 404 });
      });

      try {
        const order = await createSubscriptionOrder({
          data: { plan: "pro", billingCycle: "annual", profileId: profId },
        });
        expect(order.sandbox).toBe(false);
        expect(order.orderId).toBe("order_sub_real_1430");
        expect(order.amountInr).toBe(1430);
        expect(order.amountPaise).toBe(143000);
        expect(order.currency).toBe("INR");

        // Verify payment using recorded intent (even if remote fetch returns 404, intent confirms!)
        const sig = crypto
          .createHmac("sha256", process.env["RAZORPAY_KEY_SECRET"]!)
          .update(`${order.orderId}|pay_sub_real_1`)
          .digest("hex");
        const verified = await verifySubscriptionPayment({
          data: {
            plan: "pro",
            billingCycle: "annual",
            profileId: profId,
            razorpayOrderId: order.orderId,
            razorpayPaymentId: "pay_sub_real_1",
            razorpaySignature: sig,
          },
        });
        expect(verified.success).toBe(true);
        expect(harnessState.tables.get("profiles")![0].plan).toBe("pro");
      } finally {
        fetchSpy.mockRestore();
      }

      // 2. Suspended account cannot create subscription order
      harnessState.tables.set("user_roles", [{ user_id: userId, role: "user", suspended: true }]);
      await expect(
        createSubscriptionOrder({
          data: { plan: "pro", billingCycle: "monthly", profileId: profId },
        }),
      ).rejects.toThrow(/suspended/i);

      // 3. Razorpay webhook verifies signature and handles subscription.cancelled
      const cancelBody = JSON.stringify({
        event: "subscription.cancelled",
        payload: {
          subscription: {
            entity: {
              id: "order_sub_real_1430",
              status: "cancelled",
              notes: { userId, profileId: profId, plan: "pro", billingCycle: "annual" },
            },
          },
        },
      });
      const badRes = await handleRazorpayWebhookRequest(
        new Request("http://localhost:5173/api/webhooks/razorpay", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Razorpay-Signature": "invalid_sig" },
          body: cancelBody,
        }),
      );
      expect(badRes.status).toBe(401);

      // Paid period already over, so cancellation must downgrade to Free
      // (inside the period, cancelled subscriptions retain paid access).
      for (const sub of harnessState.tables.get("subscriptions") ?? []) {
        sub.current_period_end = new Date(Date.now() - 1000).toISOString();
      }
      const validWhSig = crypto
        .createHmac("sha256", process.env["RAZORPAY_WEBHOOK_SECRET"]!)
        .update(cancelBody)
        .digest("hex");
      const whRes = await handleRazorpayWebhookRequest(
        new Request("http://localhost:5173/api/webhooks/razorpay", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Razorpay-Signature": validWhSig },
          body: cancelBody,
        }),
      );
      expect(whRes.status).toBe(200);
      expect(harnessState.tables.get("profiles")![0].plan).toBe("free");
    });

    it("rejects free-plan creators in getPublicProductBySlug and initStoreCheckout", async () => {
      const freeUid = "free-creator-uid";
      const freeProfId = "free-creator-prof";
      const freeProdId = "44444444-4444-4444-8444-444444444444";

      harnessState.tables.set("profiles", [
        {
          id: freeProfId,
          user_id: freeUid,
          username: "freecreator",
          display_name: "Free Creator",
          active: true,
          plan: "free",
        },
      ]);
      harnessState.tables.set("user_roles", [{ user_id: freeUid, role: "user", suspended: false }]);
      harnessState.tables.set("products", [
        {
          id: freeProdId,
          profile_id: freeProfId,
          title: "Downgraded Pack",
          slug: "downgraded-pack",
          price_inr: 199,
          pay_what_you_want: false,
          status: "published",
        },
      ]);

      await expect(
        getPublicProductBySlug({ data: { username: "freecreator", slug: "downgraded-pack" } }),
      ).rejects.toThrow(/paid plan|403/i);

      await expect(
        initStoreCheckout({
          data: {
            productId: freeProdId,
            buyerName: "Buyer One",
            buyerEmail: "buyer@example.com",
            amountInr: 199,
          },
        }),
      ).rejects.toThrow(/paid plan|403/i);
    });
  });
});
