import { describe, it, expect, vi, beforeEach } from "vitest";
import { PLANS, isPaid } from "@/lib/plans";
import { canUse, adminDestination, allowedTheme, pageLimit, qrSize } from "@/lib/access";
import { RESERVED_USERNAMES, validateUsername } from "@/lib/validation";

const mocks = vi.hoisted(() => ({
  getAccess: vi.fn(),
  getAdminData: vi.fn(),
  getUser: vi.fn(),
  roleRow: null as { role: string; suspended?: boolean } | null,
  roleError: null as unknown,
  rpc: vi.fn(),
}));

vi.mock("@/lib/admin.functions", () => ({
  getAccess: mocks.getAccess,
  getAdminData: mocks.getAdminData,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getUser: mocks.getUser,
    },
    from: (_table: string) => ({
      select: (_cols: string) => ({
        eq: (_col: string, _val: string) => ({
          maybeSingle: async () => ({ data: mocks.roleRow, error: mocks.roleError }),
        }),
      }),
    }),
    rpc: mocks.rpc,
  },
}));

import { checkAccess, userPlan, planCounts, type AdminData } from "@/lib/admin";

describe("QRslice Admin Panel Overhaul Verification Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.roleRow = null;
    mocks.roleError = null;
    mocks.getUser.mockResolvedValue({ data: { user: null } });
  });

  describe("1. Canonical Pricing Source of Truth & Plan Rules", () => {
    it("enforces canonical pricing across all tiers (Free ₹0, Pro ₹149/mo, Business ₹299/mo)", () => {
      const freePlan = PLANS.find((p) => p.id === "free");
      const proPlan = PLANS.find((p) => p.id === "pro");
      const bizPlan = PLANS.find((p) => p.id === "business");

      expect(freePlan?.monthlyPrice).toBe(0);
      expect(proPlan?.monthlyPrice).toBe(149);
      expect(bizPlan?.monthlyPrice).toBe(299);
    });

    it("calculates annual pricing with honest 20% discount without strikethrough inflation", () => {
      const proPlan = PLANS.find((p) => p.id === "pro");
      const bizPlan = PLANS.find((p) => p.id === "business");

      expect(proPlan?.annualPrice).toBe(1430);
      expect(bizPlan?.annualPrice).toBe(2870);
    });

    it("strictly gates paid tiers via isPaid helper", () => {
      expect(isPaid("free")).toBe(false);
      expect(isPaid("pro")).toBe(true);
      expect(isPaid("business")).toBe(true);
      expect(isPaid(undefined)).toBe(false);
    });
  });

  describe("2. Entitlements, Theme Gating & Routing Helpers (@/lib/access)", () => {
    it("enforces feature gates per plan and grants admin override", () => {
      expect(canUse("free", "store")).toBe(false);
      expect(canUse("pro", "store")).toBe(true);
      expect(canUse("pro", "custom-domain")).toBe(false);
      expect(canUse("pro", "priority-support")).toBe(false);
      expect(canUse("business", "custom-domain")).toBe(true);
      expect(canUse("business", "priority-support")).toBe(true);
      expect(canUse("free", "custom-domain", true)).toBe(true);
      expect(canUse("free", "store", true)).toBe(true);
    });

    it("enforces page limits, QR resolution, and theme eligibility", () => {
      expect(pageLimit("free")).toBe(1);
      expect(pageLimit("pro")).toBe(1);
      expect(pageLimit("business")).toBe(3);
      expect(pageLimit("free", true)).toBe(10);

      expect(qrSize("free")).toBe(512);
      expect(qrSize("pro")).toBe(2048);
      expect(qrSize("free", true)).toBe(2048);

      // Aurora is Pro-only; midnight is a Free classic theme.
      expect(allowedTheme("free", "aurora")).toBe("violet");
      expect(allowedTheme("free", "violet-ink")).toBe("violet-ink");
      expect(allowedTheme("free", "midnight")).toBe("midnight");
      expect(allowedTheme("pro", "aurora")).toBe("aurora");
      expect(allowedTheme("free", "aurora", true)).toBe("aurora");
      expect(allowedTheme("business", "nonexistent-theme")).toBe("violet");
    });

    it("routes visitors accurately via adminDestination", () => {
      expect(adminDestination(false, false)).toBe("/sign-in");
      expect(adminDestination(false, true)).toBe("/sign-in");
      expect(adminDestination(true, false)).toBe("/dashboard");
      expect(adminDestination(true, true)).toBe("/admin");
    });
  });

  describe("3. Reserved Handles & Username Validation (@/lib/validation)", () => {
    it("blocks reserved system/staff usernames and enforces handle rules", () => {
      for (const term of ["admin", "moderator", "support", "dashboard", "qrslice"]) {
        expect(RESERVED_USERNAMES).toContain(term);
        const res = validateUsername(term);
        expect(res.ok).toBe(false);
      }

      expect(validateUsername("ab").ok).toBe(false);
      expect(validateUsername("a".repeat(31)).ok).toBe(false);
      expect(validateUsername("Bad-Handle!").ok).toBe(false);
      expect(validateUsername("suraj_creator99")).toEqual({ ok: true });
    });
  });

  describe("4. Client Access Resolution & Plan Aggregation (@/lib/admin)", () => {
    it("returns server getAccess result directly when server fn succeeds", async () => {
      mocks.getAccess.mockResolvedValueOnce({
        admin: true,
        moderator: true,
        suspended: false,
      });

      const access = await checkAccess();
      expect(access).toEqual({ admin: true, moderator: true, suspended: false });
      expect(mocks.getUser).not.toHaveBeenCalled();
    });

    it("falls back to Supabase auth + user_roles when getAccess throws", async () => {
      mocks.getAccess.mockRejectedValue(new Error("ServerFn unavailable"));

      // Unauthenticated fallback -> all false
      mocks.getUser.mockResolvedValueOnce({ data: { user: null } });
      expect(await checkAccess()).toEqual({ admin: false, moderator: false, suspended: false });

      // Active admin
      mocks.getUser.mockResolvedValueOnce({ data: { user: { id: "u-admin" } } });
      mocks.roleRow = { role: "admin", suspended: false };
      expect(await checkAccess()).toEqual({ admin: true, moderator: true, suspended: false });

      // Active moderator
      mocks.getUser.mockResolvedValueOnce({ data: { user: { id: "u-mod" } } });
      mocks.roleRow = { role: "moderator", suspended: false };
      expect(await checkAccess()).toEqual({ admin: false, moderator: true, suspended: false });

      // Suspended admin -> locked out (admin: false, moderator: false, suspended: true)
      mocks.getUser.mockResolvedValueOnce({ data: { user: { id: "u-admin-susp" } } });
      mocks.roleRow = { role: "admin", suspended: true };
      expect(await checkAccess()).toEqual({ admin: false, moderator: false, suspended: true });

      // Suspended moderator -> locked out
      mocks.getUser.mockResolvedValueOnce({ data: { user: { id: "u-mod-susp" } } });
      mocks.roleRow = { role: "moderator", suspended: true };
      expect(await checkAccess()).toEqual({ admin: false, moderator: false, suspended: true });

      // Missing user_roles row -> regular non-privileged user
      mocks.getUser.mockResolvedValueOnce({ data: { user: { id: "u-regular" } } });
      mocks.roleRow = null;
      expect(await checkAccess()).toEqual({ admin: false, moderator: false, suspended: false });
    });

    it("computes userPlan and planCounts across AdminData", () => {
      const mockAdminData = {
        users: [{ id: "u1" }, { id: "u2" }, { id: "u3" }, { id: "u4" }],
        profiles: [
          { user_id: "u1", plan: "pro" },
          { user_id: "u2", plan: "business" },
          { user_id: "u3", plan: "free" },
          // u4 has no profile -> defaults to "free"
        ],
      } as unknown as AdminData;

      expect(userPlan(mockAdminData, "u1")).toBe("pro");
      expect(userPlan(mockAdminData, "u4")).toBe("free");
      expect(planCounts(mockAdminData)).toEqual([
        { plan: "free", count: 2 },
        { plan: "pro", count: 1 },
        { plan: "business", count: 1 },
      ]);
    });
  });
});
