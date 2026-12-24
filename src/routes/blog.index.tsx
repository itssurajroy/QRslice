import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { BLOG_POSTS, getBlogPostImage } from "@/lib/blog-posts";
import { buildPageHead, breadcrumbJsonLd } from "@/lib/seo";

const CATEGORIES = ["All", ...Array.from(new Set(BLOG_POSTS.map((p) => p.category)))];

export const Route = createFileRoute("/blog/")({
  head: () =>
    buildPageHead({
      title: "QR Code & Link-in-Bio Guides | QRslice Blog",
      description:
        "Practical guides on UPI payment QR codes, Instagram link-in-bio pages, cafe QR menus, WiFi QR codes, and printing tips for India.",
      path: "/blog",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ]),
      ],
    }),
  component: BlogIndexPage,
});

function BlogIndexPage() {
  const [activeCategory, setActiveCategory] = useState("All");
  const visiblePosts =
    activeCategory === "All"
      ? BLOG_POSTS
      : BLOG_POSTS.filter((post) => post.category === activeCategory);

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground antialiased">
      <MarketingNav />

      <main id="main-content" tabIndex={-1}>
        <section className="border-b-2 border-[#DDD3FF] bg-[#FBFAFF] py-12 sm:py-16">
          <div className="container-app max-w-4xl">
            <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-[#4328D9] uppercase">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              QRslice Guides
            </span>
            <h1 className="mt-4 text-4xl font-black tracking-[-0.035em] text-[#17142B] sm:text-5xl">
              Practical guides for QR codes, UPI, and creator pages.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-[1.7] text-[#4B4763]">
              Clear, no-fluff tutorials built for creators, cafes, freelancers, and small businesses
              in India.
            </p>

            <div className="mt-8 flex flex-wrap gap-2">
              {CATEGORIES.map((category) => {
                const active = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={`min-h-11 rounded-xl border-2 px-4 text-sm font-bold transition ${
                      active
                        ? "border-[#17142B] bg-[#5738F5] text-white shadow-[2px_2px_0_#17142B]"
                        : "border-[#DDD3FF] bg-white text-[#17142B] hover:border-[#5738F5]/60 hover:bg-[#F4F1FF]"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="container-app py-12 sm:py-16">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visiblePosts.map((post) => {
              const img = getBlogPostImage(post.slug);
              return (
                <Link
                  key={post.slug}
                  to="/blog/$slug"
                  params={{ slug: post.slug }}
                  className="qs-card group flex min-w-0 flex-col overflow-hidden p-0 transition hover:-translate-y-1 hover:border-[#17142B] hover:shadow-[4px_4px_0_#5738F5]"
                >
                  <div className="aspect-video w-full overflow-hidden border-b-2 border-[#DDD3FF] bg-[#F4F1FF]">
                    <img
                      src={img.src}
                      alt={img.alt}
                      width={img.width}
                      height={img.height}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="rounded-full border border-[#DDD3FF] bg-[#F4F1FF] px-3 py-1 font-bold text-[#4328D9]">
                        {post.category}
                      </span>
                      <span className="font-medium text-[#4B4763]">{post.readTime}</span>
                    </div>
                    <h2 className="mt-4 text-xl font-black tracking-tight text-[#17142B] group-hover:text-[#4328D9]">
                      {post.title}
                    </h2>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4B4763]">
                      {post.description}
                    </p>
                    <div className="mt-5 flex items-center justify-between border-t border-[#F0ECFF] pt-4 text-xs font-bold text-[#4328D9]">
                      <span>{post.publishedAt}</span>
                      <span className="inline-flex items-center gap-1">
                        Read guide
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
