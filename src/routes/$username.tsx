import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getPublicPage, recordEvent, submitLead } from "@/lib/public.functions";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { PublicProfilePending } from "@/components/profile/PublicProfilePending";
import { FriendlyError, ProfileNotFound } from "@/components/NotFoundPage";
import { PUBLIC_HOST, safeUrl } from "@/lib/validation";
import { generateProfileSchema } from "@/lib/media";
import type { Profile } from "@/lib/types";

export function buildProfileHead(profile: Omit<Profile, "user_id"> | null | undefined) {
  if (!profile) {
    return {
      meta: [{ title: "Page not found | QRslice" }, { name: "robots", content: "noindex" }],
    };
  }
  const name = profile.display_name || `@${profile.username}`;
  const title = (profile as any).meta_title || `${name} | QRslice`;
  const desc =
    (profile as any).meta_description ||
    profile.bio ||
    `${name}'s links, videos, and music on QRslice.`;
  const host = profile.custom_domain || PUBLIC_HOST;
  const canonicalUrl =
    host.startsWith("http://") || host.startsWith("https://")
      ? `${host}/${profile.username}`
      : `https://${host}/${profile.username}`;
  const schema = generateProfileSchema(profile, host);
  const avatar = safeUrl((profile as any).og_image_url || profile.avatar_url);

  const meta: Array<Record<string, string>> = [
    { title },
    { name: "description", content: desc },
    { property: "og:title", content: title },
    { property: "og:description", content: desc },
    { property: "og:type", content: "profile" },
    { property: "og:url", content: canonicalUrl },
    { property: "og:site_name", content: "QRslice" },
    { name: "twitter:card", content: avatar ? "summary_large_image" : "summary" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: desc },
  ];

  if (avatar) {
    meta.push(
      { property: "og:image", content: avatar },
      { name: "twitter:image", content: avatar },
    );
  }

  const links = [{ rel: "canonical", href: canonicalUrl }];
  const scripts = [
    {
      type: "application/ld+json",
      children: JSON.stringify(schema),
    },
  ];

  return { meta, links, scripts };
}

export const Route = createFileRoute("/$username")({
  loader: async ({ params }) => {
    const data = await getPublicPage({ data: { username: params.username } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    return buildProfileHead(loaderData?.profile);
  },
  pendingComponent: PublicProfilePending,
  component: ProfilePage,
  notFoundComponent: ProfileNotFound,
  errorComponent: FriendlyError,
});

function ProfilePage() {
  const data = Route.useLoaderData();
  const record = useServerFn(recordEvent);
  const lead = useServerFn(submitLead);
  const schema = generateProfileSchema(data.profile);

  useEffect(() => {
    record({ data: { profileId: data.profile.id, type: "view" } }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.profile.id]);

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <PublicPageView
        profile={data.profile}
        blocks={data.blocks}
        products={data.products}
        views={data.views}
        actions={{
          onLinkClick: (b, url) => {
            window.open(url, "_blank", "noopener,noreferrer");
            record({ data: { profileId: data.profile.id, blockId: b.id, type: "click" } }).catch(
              () => {},
            );
          },
          onLead: (email) => lead({ data: { profileId: data.profile.id, email } }),
        }}
      />
    </div>
  );
}
