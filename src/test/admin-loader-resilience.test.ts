import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ADMIN_ROUTE_FILES = [
  "index.tsx",
  "announcements.tsx",
  "moderation.tsx",
  "plans.tsx",
  "profiles.tsx",
  "settings.tsx",
  "support.tsx",
  "users.tsx",
];

describe("Admin route loader resilience", () => {
  it("catches ensureQueryData(adminQuery) rejections so one failed query does not crash /admin", () => {
    for (const file of ADMIN_ROUTE_FILES) {
      const content = readFileSync(
        join(process.cwd(), "src/routes/_authenticated/admin", file),
        "utf8",
      );
      expect(content, `${file} must catch ensureQueryData`).toContain(
        "ensureQueryData(adminQuery).catch(() => null)",
      );
    }
  });
});
