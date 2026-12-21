import { createFileRoute, redirect } from "@tanstack/react-router";

// Store/ecommerce is not part of the launch product (future rebuild).
// The original page is preserved dormant in
// src/components/dashboard/StorePage.dormant.tsx; this route only
// redirects old links/bookmarks to the dashboard home.
export const Route = createFileRoute("/_authenticated/dashboard/store")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard", replace: true });
  },
});
