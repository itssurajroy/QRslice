import { createFileRoute, redirect } from "@tanstack/react-router";

// Store/ecommerce is not part of the launch product (future rebuild).
// StoreAdminView is preserved dormant in src/components/admin/; this
// route only redirects old links/bookmarks to the admin overview.
export const Route = createFileRoute("/_authenticated/admin/store")({
  beforeLoad: () => {
    throw redirect({ to: "/admin", replace: true });
  },
});
