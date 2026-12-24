import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { getBlogPost, getBlogPostImage } from "@/lib/blog-posts";
import { buildPageHead, breadcrumbJsonLd, faqJsonLd, SITE_URL } from "@/lib/seo";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getBlogPost(params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ loaderData }) => {
    const post = loaderData?.post;
    if (!post) {
      return buildPageHead({
        title: "Article Not Found | QRslice",
        description: "The requested guide could not be found.",
        path: "/blog",
      });
    }
    const url = `${SITE_URL}/blog/${post.slug}`;
    const img = getBlogPostImage(post.slug);
    return buildPageHead({
      title: `${post.title} | QRslice`,
      description: post.description,
      path: `/blog/${post.slug}`,
      type: "article",
      image: img.absoluteUrl,
      imageAlt: img.alt,
      imageWidth: img.width,
      imageHeight: img.height,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.description,
          image: [img.absoluteUrl],
          datePublished: post.publishedAt,
          dateModified: post.publishedAt,
          author: { "@type": "Organization", name: post.author, url: SITE_URL },
          publisher: { "@type": "Organization", name: "QRslice", url: SITE_URL },
          mainEntityOfPage: url,
        },
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: post.title, path: `/blog/${post.slug}` },
        ]),
        ...(post.faqs.length > 0 ? [faqJsonLd(post.faqs)] : []),
      ],
    });
  },
  component: BlogPostPage,
});

function BlogPostPage() {
  const { post } = Route.useLoaderData();
  const img = getBlogPostImage(post.slug);

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground antialiased">
      <MarketingNav />

      <main id="main-content" tabIndex={-1} className="container-app py-10 sm:py-16">
        <article className="mx-auto max-w-3xl">
          <Link
            to="/blog"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#4328D9] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All guides
          </Link>

          <header className="mt-4 border-b-2 border-[#DDD3FF] pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-[#DDD3FF] bg-[#F4F1FF] px-3 py-1 font-bold text-[#4328D9]">
                {post.category}
              </span>
              <span className="font-medium text-[#4B4763]">{post.readTime}</span>
              <span className="text-[#4B4763]">· {post.publishedAt}</span>
              <span className="text-[#4B4763]">· {post.author}</span>
            </div>
            <h1 className="mt-4 text-3xl font-black tracking-[-0.03em] text-[#17142B] sm:text-5xl">
              {post.title}
            </h1>
            <figure className="mt-6 overflow-hidden rounded-2xl border-2 border-[#17142B] bg-[#F4F1FF] shadow-[4px_4px_0_#5738F5]">
              <img
                src={img.src}
                alt={img.alt}
                width={img.width}
                height={img.height}
                loading="eager"
                decoding="async"
                className="aspect-[16/9] w-full object-cover object-center"
              />
              <figcaption className="border-t-2 border-[#17142B] bg-[#FBFAFF] px-4 py-2.5 text-xs font-semibold text-[#4B4763]">
                {img.alt}
              </figcaption>
            </figure>
          </header>

          {/* Direct answer lead for readers and answer engines */}
          <div className="qs-card mt-8 rounded-2xl border-2 border-[#17142B] bg-[#FBFAFF] p-5 shadow-[4px_4px_0_#5738F5] sm:p-6">
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#4328D9] uppercase">
              Quick Answer
            </p>
            <p className="mt-2 text-base font-medium leading-[1.7] text-[#17142B]">
              {post.directAnswer}
            </p>
          </div>

          <div className="mt-10 space-y-10">
            {post.sections.map((section, idx) => (
              <section key={section.heading} className="space-y-4">
                <h2 className="text-2xl font-black tracking-tight text-[#17142B]">
                  {section.heading}
                </h2>
                {section.paragraphs.map((p, i) => (
                  <p key={i} className="text-base leading-[1.8] text-[#4B4763]">
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="list-disc space-y-2 pl-5 text-base leading-[1.7] text-[#4B4763] marker:text-[#5738F5]">
                    {section.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
                {idx === 0 && (
                  <figure className="mt-6 overflow-hidden rounded-2xl border-2 border-[#DDD3FF] bg-[#F4F1FF] shadow-[3px_3px_0_#E4DEFF]">
                    <img
                      src={img.src}
                      alt={`${img.alt} — visual summary`}
                      width={img.width}
                      height={img.height}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[16/9] w-full object-cover object-center"
                    />
                    <figcaption className="border-t border-[#DDD3FF] bg-white px-4 py-2 text-xs text-[#4B4763]">
                      QRslice visual reference · {post.category}
                    </figcaption>
                  </figure>
                )}
              </section>
            ))}
          </div>

          {post.faqs.length > 0 && (
            <section className="mt-12 border-t-2 border-[#DDD3FF] pt-10">
              <h2 className="text-2xl font-black tracking-tight text-[#17142B]">
                Frequently Asked Questions
              </h2>
              <div className="mt-5 space-y-4">
                {post.faqs.map((faq) => (
                  <div
                    key={faq.q}
                    className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-[3px_3px_0_#E4DEFF]"
                  >
                    <h3 className="text-base font-extrabold text-[#17142B]">{faq.q}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B4763]">{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="mt-12 border-t-2 border-[#DDD3FF] pt-8">
            <h2 className="text-sm font-bold tracking-wider text-[#4328D9] uppercase">
              Related on QRslice
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {post.relatedLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-[#17142B] bg-white px-4 text-sm font-bold text-[#17142B] shadow-[2px_2px_0_#5738F5] transition hover:-translate-y-0.5 hover:bg-[#F4F1FF]"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border-2 border-[#DDD3FF] bg-[#FBFAFF] p-5 text-xs leading-relaxed text-[#4B4763]">
              <p className="font-bold text-[#17142B]">
                Written by {post.author} · Published {post.publishedAt}
              </p>
              <p className="mt-1">
                Learn more about QRslice or reach us for corrections and feedback:
              </p>
              <div className="mt-3 flex flex-wrap gap-4 font-bold text-[#4328D9]">
                <Link to="/about" className="hover:underline">
                  About
                </Link>
                <Link to="/contact" className="hover:underline">
                  Contact
                </Link>
                <Link to="/privacy" className="hover:underline">
                  Privacy Policy
                </Link>
                <Link to="/terms" className="hover:underline">
                  Terms of Service
                </Link>
              </div>
            </div>
          </section>
        </article>
      </main>

      <MarketingFooter />
    </div>
  );
}
