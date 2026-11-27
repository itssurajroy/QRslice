import { createFileRoute, notFound } from "@tanstack/react-router";
import { getPublicMediaKit } from "@/lib/public.functions";
import { FriendlyError, ProfileNotFound } from "@/components/NotFoundPage";
import { MediaKitView } from "@/components/profile/MediaKitView";
import { PublicProfilePending } from "@/components/profile/PublicProfilePending";

export const Route = createFileRoute("/$username_/media-kit")({
  loader: async ({ params }) => {
    const d = await getPublicMediaKit({ data: { username: params.username } });
    if (!d) throw notFound();
    return d;
  },
  head: ({ loaderData }) => {
    const name = loaderData
      ? loaderData.profile.display_name || `@${loaderData.profile.username}`
      : "Media kit";
    const title = `${name} — Media kit | QRslice`;
    const desc = `Audience, rates and contact details for ${name}.`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  pendingComponent: PublicProfilePending,
  component: MediaKitPage,
  notFoundComponent: ProfileNotFound,
  errorComponent: FriendlyError,
});

function MediaKitPage() {
  const d = Route.useLoaderData();
  return <MediaKitView data={d} />;
}
