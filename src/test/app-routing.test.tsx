import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each([
    ["/admin", "/_authenticated/admin/"],
    ["/admin/users", "/_authenticated/admin/users"],
    ["/admin/profiles", "/_authenticated/admin/profiles"],
    ["/admin/plans", "/_authenticated/admin/plans"],
    ["/admin/settings", "/_authenticated/admin/settings"],
    ["/dashboard", "/_authenticated/dashboard/"],
    ["/dashboard/qr", "/_authenticated/dashboard/qr"],
    ["/dashboard/store", "/_authenticated/dashboard/store"],
    ["/dashboard/media-kit", "/_authenticated/dashboard/media-kit"],
    ["/dashboard/leads", "/_authenticated/dashboard/leads"],
    ["/r/test-code", "/r/$code"],
    ["/sign-in", "/sign-in"],
    ["/sign-up", "/sign-up"],
    ["/pricing", "/pricing"],
    ["/features", "/features"],
    ["/about", "/about"],
    ["/tools", "/tools/"],
    ["/tools/qr-generator", "/tools/qr-generator"],
    ["/tools/income-calculator", "/tools/income-calculator"],
    ["/tools/utm-builder", "/tools/utm-builder"],
    ["/tools/bio-generator", "/tools/bio-generator"],
    ["/tools/invoice-generator", "/tools/invoice-generator"],
    ["/tools/rate-calculator", "/tools/rate-calculator"],
    ["/tools/url-qr-generator", "/tools/url-qr-generator"],
    ["/tools/upi-qr-generator", "/tools/upi-qr-generator"],
    ["/tools/wifi-qr-generator", "/tools/wifi-qr-generator"],
    ["/tools/whatsapp-qr-generator", "/tools/whatsapp-qr-generator"],
    ["/tools/vcard-qr-generator", "/tools/vcard-qr-generator"],
    ["/tools/custom-qr-generator", "/tools/custom-qr-generator"],
    ["/tools/link-in-bio-qr-generator", "/tools/link-in-bio-qr-generator"],
    ["/tools/qr-code-scanner", "/tools/qr-code-scanner"],
    ["/terms", "/terms"],
    ["/privacy", "/privacy"],
    ["/refund-policy", "/refund-policy"],
    ["/cookie-policy", "/cookie-policy"],
    ["/contact", "/contact"],
    ["/moderator", "/_authenticated/moderator"],
    ["/forgot-password", "/forgot-password"],
    ["/reset-password", "/reset-password"],
    ["/s/test-short", "/s/$code"],
    ["/d/dtk_test123", "/d/$token"],
    ["/creator_one/media-kit", "/$username_/media-kit"],
    ["/creator_one/store/notion-pack", "/$username_/store/$slug"],
    ["/creator_one", "/$username"],
  ])("matches %s to %s without route collision", (path, routeId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(path).at(-1)?.routeId).toBe(routeId);
  });
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
