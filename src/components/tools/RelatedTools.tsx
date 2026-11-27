import { Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { getRelatedTools, getToolById, generateToolJsonLd } from "@/lib/tools-catalog";

export function ToolJsonLd({ toolId }: { toolId: string }) {
  const tool = getToolById(toolId);
  if (!tool) return null;
  const schema = generateToolJsonLd(tool);
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function RelatedTools({
  currentToolId,
  limit = 3,
  className = "",
}: {
  currentToolId: string;
  limit?: number;
  className?: string;
}) {
  const related = getRelatedTools(currentToolId, limit);
  if (!related || related.length === 0) return null;

  return (
    <section className={`mt-16 border-t border-border/70 pt-12 ${className}`}>
      <div className="flex flex-col items-center text-center mb-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary mb-2">
          <Sparkles className="h-3.5 w-3.5" />
          Complementary Tools
        </div>
        <h2 className="text-2xl font-black text-violet-ink sm:text-3xl">Related Free Tools</h2>
        <p className="mt-2 text-xs md:text-sm text-muted-foreground max-w-xl">
          Boost your workflow with complementary 100% free QR, audience, and monetization
          utilities.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {related.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.id}
              to={tool.href}
              className="group relative flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender/80 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-pale px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground border border-border">
                    {tool.badge}
                  </span>
                </div>
                <h3 className="font-bold text-foreground text-sm group-hover:text-primary transition-colors">
                  {tool.name}
                </h3>
                <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {tool.tagline}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-1 text-xs font-bold text-primary">
                <span>{tool.ctaLabel || "Try Tool"}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
