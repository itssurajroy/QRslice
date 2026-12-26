import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Star, MessageSquareQuote, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getApprovedTestimonialsFn, submitTestimonialFn } from "@/lib/social.functions";

export interface RealTestimonial {
  id: string;
  name: string;
  role: string | null;
  quote: string;
  rating: number | null;
}

interface TestimonialsSectionProps {
  items: RealTestimonial[];
  onSubmit?: (payload: {
    name: string;
    role?: string;
    quote: string;
    rating: number;
  }) => Promise<void>;
}

export function TestimonialsSection({ items, onSubmit }: TestimonialsSectionProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [quote, setQuote] = useState("");
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmit) return;
    setBusy(true);
    try {
      await onSubmit({
        name: name.trim(),
        role: role.trim() || undefined,
        quote: quote.trim(),
        rating,
      });
      setSubmitted(true);
      setOpen(false);
      toast.success("Thanks! Your review has been submitted for moderation.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit review.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-16">
      <div className="text-center space-y-2 mb-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 text-violet-800 px-3 py-1 text-xs font-bold border border-violet-200">
          <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
          Community Feedback
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">What real users say</h2>
        <p className="text-sm text-muted-foreground max-w-lg mx-auto">
          Every review shown here is submitted by an actual QRslice user and approved before
          publishing.
        </p>
      </div>

      {items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {items.map((t) => (
            <blockquote
              key={t.id}
              className="rounded-2xl border border-border bg-card p-5 space-y-3 shadow-xs"
            >
              {t.rating ? (
                <div
                  className="flex items-center gap-0.5 text-amber-500"
                  aria-label={`${t.rating} out of 5 stars`}
                >
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  ))}
                </div>
              ) : null}
              <p className="text-sm leading-relaxed text-foreground">&ldquo;{t.quote}&rdquo;</p>
              <footer className="text-xs text-muted-foreground">
                <span className="font-bold text-foreground">{t.name}</span>
                {t.role ? <span> · {t.role}</span> : null}
              </footer>
            </blockquote>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-border bg-card p-8 sm:p-10 text-center space-y-3 shadow-xs">
          <p className="text-base font-bold">No published reviews yet</p>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            We don&apos;t publish fake testimonials. If you use QRslice for your creator page, cafe,
            or business, share your honest experience below.
          </p>
        </div>
      )}

      {onSubmit && !submitted && (
        <div className="mt-6 text-center">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen((v) => !v)}
            className="min-h-[44px] rounded-xl font-bold text-xs"
          >
            {open ? "Close form" : "Share your feedback"}
          </Button>
        </div>
      )}

      {submitted && (
        <p className="mt-4 inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-emerald-600">
          <Check className="h-4 w-4" aria-hidden="true" />
          Review submitted for moderation. Thank you!
        </p>
      )}

      {open && onSubmit && !submitted && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 mx-auto max-w-lg rounded-2xl border border-border bg-card p-5 space-y-3 shadow-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="min-h-[40px] rounded-xl border border-border bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-primary"
            />
            <input
              type="text"
              maxLength={80}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Role / business (optional)"
              className="min-h-[40px] rounded-xl border border-border bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <textarea
            required
            minLength={10}
            maxLength={400}
            rows={3}
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            placeholder="How are you using QRslice?"
            className="w-full rounded-xl border border-border bg-background p-3 text-xs outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="flex items-center justify-between">
            <label className="text-xs text-muted-foreground flex items-center gap-2">
              Rating
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="rounded-lg border border-border bg-background px-2 py-1 text-xs"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} ★
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="submit"
              disabled={busy}
              size="sm"
              className="min-h-[40px] rounded-xl font-bold text-xs"
            >
              {busy ? "Submitting..." : "Submit review"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

/**
 * Self-contained homepage wrapper that fetches ONLY approved real testimonials
 * from Supabase via getApprovedTestimonialsFn and submits pending reviews via submitTestimonialFn.
 */
export function LiveTestimonialsSection() {
  const [items, setItems] = useState<RealTestimonial[]>([]);
  const fetchApproved = useServerFn(getApprovedTestimonialsFn);
  const submitReview = useServerFn(submitTestimonialFn);

  useEffect(() => {
    let cancelled = false;
    fetchApproved()
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) {
          setItems(rows);
        }
      })
      .catch(() => {
        // Non-blocking: keeps honest empty state if fetch fails.
      });
    return () => {
      cancelled = true;
    };
  }, [fetchApproved]);

  const handleSubmit = async (payload: {
    name: string;
    role?: string;
    quote: string;
    rating: number;
  }) => {
    await submitReview({ data: payload });
  };

  return <TestimonialsSection items={items} onSubmit={handleSubmit} />;
}
