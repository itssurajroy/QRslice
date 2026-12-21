import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { listPublishedGuides } from "@/lib/site-settings.functions";
import { Skeleton } from "@/components/ui/skeleton";
import { breadcrumbJsonLd, buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/guides/")({
  head: () =>
    buildPageHead({
      title: "QR Code & Link-in-Bio Guides | QRslice",
      description:
        "Practical guides for QR codes, link-in-bio pages, restaurant menus, Google reviews and UPI payments for creators and businesses in India.",
      path: "/guides",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "QRslice Guides",
          url: "https://qrslice.com/guides",
        },
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Guides", path: "/guides" },
        ]),
      ],
    }),
  component: GuidesPage,
});

function GuidesPage() {
  const guidesQuery = useQuery({
    queryKey: ["published-guides"],
    queryFn: () => listPublishedGuides(),
    staleTime: 60_000,
  });
  const guides = guidesQuery.data ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1FF] text-[#17142B]">
      <MarketingNav />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <section className="container-app py-14">
          <p className="text-xs font-bold uppercase tracking-widest text-[#5738F5]">Guides</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
            Learn QRslice, step by step
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4B4566]">
            Short, practical guides written by the QRslice team.
          </p>
          {guidesQuery.isLoading ? (
            <div
              className="mt-10 grid gap-4 md:grid-cols-2"
              role="status"
              aria-label="Loading guides"
            >
              <Skeleton className="h-36 rounded-3xl" />
              <Skeleton className="h-36 rounded-3xl" />
            </div>
          ) : guides.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-violet-100 bg-white p-8 text-center shadow-sm">
              <BookOpen className="mx-auto h-8 w-8 text-[#5738F5]" aria-hidden />
              <p className="mt-3 font-bold">No guides published yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                New guides will appear here as soon as they are published.
              </p>
            </div>
          ) : (
            <ul className="mt-10 grid gap-4 md:grid-cols-2">
              {guides.map((guide) => (
                <li key={guide.slug}>
                  <a
                    href={`/guides/${guide.slug}`}
                    className="group flex h-full flex-col rounded-3xl border border-violet-100 bg-white p-6 shadow-sm transition hover:border-violet-300"
                  >
                    <h2 className="text-lg font-extrabold tracking-tight">{guide.title}</h2>
                    <span className="mt-2 text-xs font-semibold text-muted-foreground">
                      Updated {new Date(guide.updatedAt).toLocaleDateString()}
                    </span>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#4328D9]">
                      Read guide
                      <ArrowRight
                        className="h-4 w-4 transition group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
