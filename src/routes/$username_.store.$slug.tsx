import { createFileRoute, redirect } from "@tanstack/react-router";

// Store/ecommerce is not part of the launch product (future rebuild).
// The original product page is preserved dormant in
// src/components/profile/PublicStorePage.dormant.tsx; old product links
// redirect to the creator's public page.
export const Route = createFileRoute("/$username_/store/$slug")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/$username",
      params: { username: params.username },
      replace: true,
    });
  },
});
