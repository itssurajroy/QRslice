import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { ContentRenderer } from "@/components/site/ContentRenderer";
import { getPublishedContent } from "@/lib/site-settings.functions";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/states/StateViews";
import { breadcrumbJsonLd, buildPageHead } from "@/lib/seo";

/** First plain-text paragraph of the guide body, trimmed for a meta description. */
function guideDescription(bodyMarkdown: string): string {
  const text = bodyMarkdown
    .replace(/^#+\s+.*$/gm, "")
    .replace(/[*_`>#-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 155 ? `${text.slice(0, 152).trimEnd()}...` : text;
}

export const Route = createFileRoute("/guides/$slug")({
  // Loader feeds head() so each guide gets its real title, description
  // and canonical instead of one generic title for every slug.
  loader: async ({ params }) => {
    try {
      return await getPublishedContent({ data: { kind: "guide", slug: params.slug } });
    } catch {
      return null;
    }
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "Guide not found | QRslice" }, { name: "robots", content: "noindex" }],
      };
    }
    const description =
      guideDescription(loaderData.bodyMarkdown) ||
      "Practical QR code and link-in-bio guidance from the QRslice team.";
    return buildPageHead({
      title: `${loaderData.title} | QRslice Guides`,
      description,
      path: `/guides/${params.slug}`,
      type: "article",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: loaderData.title,
          description,
          url: `https://qrslice.com/guides/${params.slug}`,
          dateModified: loaderData.updatedAt,
          author: { "@type": "Organization", name: "QRslice" },
          publisher: { "@type": "Organization", name: "QRslice", url: "https://qrslice.com" },
        },
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Guides", path: "/guides" },
          { name: loaderData.title, path: `/guides/${params.slug}` },
        ]),
      ],
    });
  },
  component: GuidePage,
});

function GuidePage() {
  const { slug } = Route.useParams();
  const guideQuery = useQuery({
    queryKey: ["published-guide", slug],
    queryFn: () => getPublishedContent({ data: { kind: "guide", slug } }),
    staleTime: 60_000,
  });
  const guide = guideQuery.data;

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1FF] text-[#17142B]">
      <MarketingNav />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <article className="container-app max-w-3xl py-14">
          <a
            href="/guides"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4328D9] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> All guides
          </a>
          {guideQuery.isLoading ? (
            <div className="mt-8 space-y-4" role="status" aria-label="Loading guide">
              <Skeleton className="h-12 w-2/3 rounded-2xl" />
              <Skeleton className="h-64 rounded-3xl" />
            </div>
          ) : guideQuery.isError ? (
            <EmptyState
              className="mt-10"
              icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
              title="This guide didn't load"
              description="Something went wrong on our end. Try again in a moment."
              action={
                <button
                  type="button"
                  onClick={() => void guideQuery.refetch()}
                  className="inline-flex min-h-11 items-center rounded-full bg-[#5738F5] px-5 text-sm font-extrabold text-white transition hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none"
                >
                  Try again
                </button>
              }
            />
          ) : !guide ? (
            <EmptyState
              className="mt-10"
              icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
              title="Guide not found"
              description="It may have been unpublished or moved. Browse the other guides instead."
              action={
                <a
                  href="/guides"
                  className="inline-flex min-h-11 items-center rounded-full bg-[#5738F5] px-5 text-sm font-extrabold text-white transition hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none"
                >
                  All guides
                </a>
              }
            />
          ) : (
            <>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight">{guide.title}</h1>
              <p className="mt-3 text-sm font-semibold text-muted-foreground">
                Updated {new Date(guide.updatedAt).toLocaleDateString()} · Version {guide.version}
              </p>
              <div className="mt-8 rounded-3xl border border-violet-100 bg-white p-6 shadow-sm sm:p-8">
                <ContentRenderer markdown={guide.bodyMarkdown} />
              </div>
            </>
          )}
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}
