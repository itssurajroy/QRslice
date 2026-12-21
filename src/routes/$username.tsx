import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Wrench } from "lucide-react";
import {
  getPlatformStatusFn,
  getPublicPage,
  recordEvent,
  submitLead,
} from "@/lib/public.functions";
import { getPublicHostedLinks } from "@/lib/hosted.functions";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { PublicProfilePending } from "@/components/profile/PublicProfilePending";
import { FriendlyError, ProfileNotFound } from "@/components/NotFoundPage";
import { PUBLIC_HOST, safeUrl } from "@/lib/validation";
import { generateProfileSchema } from "@/lib/media";
import { supabase } from "@/integrations/supabase/client";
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
      // Escape "<" so user-controlled name/bio cannot close the script tag.
      children: JSON.stringify(schema).replace(/</g, "\\u003c"),
    },
  ];

  return { meta, links, scripts };
}

export const Route = createFileRoute("/$username")({
  loader: async ({ params }) => {
    let serviceUnavailable = false;
    const [data, platformStatus, hostedLinks] = await Promise.all([
      getPublicPage({ data: { username: params.username } }).catch(() => {
        serviceUnavailable = true;
        return null;
      }),
      getPlatformStatusFn().catch(() => ({
        maintenanceMode: false,
        signupsAllowed: true,
        announcementBanner: "",
      })),
      getPublicHostedLinks({ data: { username: params.username } }).catch(() => []),
    ]);
    if (serviceUnavailable) {
      return {
        serviceUnavailable: true as const,
        profile: null,
        blocks: [],
        products: [],
        views: 0,
        hostedLinks: [],
        maintenanceMode: Boolean(platformStatus?.maintenanceMode),
      };
    }
    if (!data) throw notFound();
    return {
      ...data,
      hostedLinks,
      serviceUnavailable: false as const,
      maintenanceMode: Boolean(platformStatus?.maintenanceMode),
    };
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
  const [isStaff, setIsStaff] = useState(false);

  useEffect(() => {
    if (!data.maintenanceMode) return;
    let active = true;
    void supabase.auth
      .getUser()
      .then(async ({ data: authData }) => {
        if (!active || !authData?.user) return;
        const { data: roleRow } = await supabase
          .from("user_roles")
          .select("role, suspended")
          .eq("user_id", authData.user.id)
          .maybeSingle();
        if (!active) return;
        const staff =
          !roleRow?.suspended && (roleRow?.role === "admin" || roleRow?.role === "moderator");
        setIsStaff(Boolean(staff));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [data.maintenanceMode]);

  const viewRecordedFor = useRef<string | null>(null);
  useEffect(() => {
    if (data.serviceUnavailable || !data.profile) return;
    if (data.maintenanceMode && !isStaff) return;
    if (viewRecordedFor.current === data.profile.id) return;
    viewRecordedFor.current = data.profile.id;
    record({ data: { profileId: data.profile.id, type: "view" } }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.serviceUnavailable, data.profile?.id, data.maintenanceMode, isStaff]);

  if (data.serviceUnavailable || !data.profile) {
    return <FriendlyError />;
  }

  if (data.maintenanceMode && !isStaff) {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-dvh flex-col items-center justify-center bg-[#F4F1FF] px-4 py-10 text-center text-[#17142B] [font-family:'Plus_Jakarta_Sans',system-ui,sans-serif]"
      >
        <div className="w-full max-w-md space-y-4 rounded-3xl border border-[#DDD3FF] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(23,20,43,0.18)] sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEEAFE] text-[#5738F5]">
            <Wrench className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-balance text-2xl font-extrabold tracking-tight text-[#17142B]">
            Scheduled maintenance
          </h1>
          <p className="text-sm leading-relaxed text-[#52525B]">
            QRslice is undergoing brief scheduled maintenance. Creator pages will be back online
            shortly.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#DDD3FF] bg-white px-5 py-2 text-sm font-bold text-[#4328D9] transition hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
            >
              Back to QRslice
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen">
      {data.maintenanceMode && isStaff && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-1.5 text-center text-xs font-semibold text-amber-900 dark:text-amber-200">
          Maintenance mode is active — visible to staff only.
        </div>
      )}
      <PublicPageView
        profile={data.profile}
        blocks={data.blocks}
        products={[]}
        views={data.views}
        hostedLinks={data.hostedLinks}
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
    </main>
  );
}
