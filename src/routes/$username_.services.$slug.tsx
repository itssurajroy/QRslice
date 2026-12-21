import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getPublicHostedPage } from "@/lib/hosted.functions";
import { recordEvent } from "@/lib/public.functions";
import { HostedPageView, HostedSetupNotice } from "@/components/hosted/HostedPageView";
import { FriendlyError, HostedNotFound } from "@/components/NotFoundPage";
import { PublicProfilePending } from "@/components/profile/PublicProfilePending";
import { PUBLIC_HOST } from "@/lib/validation";

// Hosted Services page on the creator link: /{username}/services
// The $username_ prefix keeps this a sibling of /$username (same pattern
// as $username_.media-kit), so it never conflicts with the profile route
// or the /$username_/store/$slug redirect.
export const Route = createFileRoute("/$username_/services/$slug")({
  loader: async ({ params }) => {
    const result = await getPublicHostedPage({
      data: { username: params.username, type: "services", slug: params.slug },
    });
    if (result.status === "not-found") throw notFound();
    return { result, username: params.username };
  },
  head: ({ loaderData }) => {
    const data = loaderData?.result.status === "ok" ? loaderData.result.data : null;
    const name = data
      ? data.page.title || data.profile.display_name || `@${data.profile.username}`
      : "Services";
    const title = `${name} | QRslice`;
    const desc = data?.page.description || `${name} on QRslice.`;
    const canonical = data
      ? `https://${PUBLIC_HOST}/${data.profile.username}/services${data.page.slug ? `/${data.page.slug}` : ""}`
      : undefined;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        ...(data ? [] : [{ name: "robots", content: "noindex" }]),
      ],
      links: canonical ? [{ rel: "canonical", href: canonical }] : [],
    };
  },
  pendingComponent: PublicProfilePending,
  component: HostedServicesPage,
  notFoundComponent: HostedNotFound,
  errorComponent: FriendlyError,
});

function HostedServicesPage() {
  const { result, username } = Route.useLoaderData();
  const record = useServerFn(recordEvent);
  const recordedFor = useRef<string | null>(null);

  // Hosted page views count through the existing profile-view system
  // (block_events type "view"), so no schema change is needed.
  useEffect(() => {
    if (result.status !== "ok") return;
    if (recordedFor.current === result.data.page.id) return;
    recordedFor.current = result.data.page.id;
    record({ data: { profileId: result.data.profile.id, type: "view" } }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.status]);

  if (result.status === "setup-required") {
    return <HostedSetupNotice username={username} />;
  }
  if (result.status !== "ok") return <FriendlyError />;
  return (
    <main id="main-content" tabIndex={-1}>
      <HostedPageView data={result.data} />
    </main>
  );
}
