import { useState, useEffect, useMemo } from "react";
import { Logo } from "@/components/Logo";
import {
  Instagram,
  Youtube,
  Linkedin,
  Twitter,
  Link as LinkIcon,
  ArrowUpRight,
  Heart,
  Mail,
  Music,
  Tag,
  Globe,
  Timer,
  MessageCircle,
  BarChart2,
  X,
  QrCode,
  Play,
  Share2,
} from "lucide-react";
import { UpiPaymentModal } from "./UpiPaymentModal";
import { ProfileSocialBar } from "./ProfileSocialBar";
import { getThemeAnimation } from "@/lib/theme-animations";
import type {
  Block,
  BlockData,
  Profile,
  PublicProduct,
  PriceListItem,
  SocialGridItem,
} from "@/lib/types";
import {
  MIN_RUPEES,
  safeUrl,
  isValidEmail,
  parseVideoUrl,
  parseAudioUrl,
  calculateCountdown,
  sanitizeHtml,
} from "@/lib/validation";
import { isPaid } from "@/lib/plans";
import { themeById } from "@/lib/themes";
import { ProfileQr } from "@/components/qr/ProfileQr";
import { VerifiedBadge } from "./VerifiedBadge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { submitProfileReportFn, submitPollVoteFn } from "@/lib/public.functions";

type P = Omit<Profile, "user_id">;

export type PageActions = {
  onLinkClick?: (block: Block, url: string) => void;
  onLead?: (email: string) => Promise<{ ok: boolean; message: string }>;
};

const NET_ICON: Record<string, typeof Instagram> = {
  instagram: Instagram,
  youtube: Youtube,
  x: Twitter,
  twitter: Twitter,
  linkedin: Linkedin,
  spotify: Music,
  website: Globe,
  mail: Mail,
};

function SocialRow({ items }: { items: { network: string; url: string }[] }) {
  const valid = items.map((i) => ({ ...i, url: safeUrl(i.url) })).filter((i) => i.url);
  if (!valid.length) return null;
  return (
    <div className="flex flex-wrap justify-center gap-2.5">
      {valid.map((s, i) => {
        const Icon = NET_ICON[s.network.toLowerCase()] ?? LinkIcon;
        return (
          <a
            key={i}
            href={s.url!}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.network}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border/50 bg-page-card/90 text-page-fg shadow-sm transition-colors hover:bg-page-btn/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-page-btn focus-visible:ring-offset-2"
          >
            <Icon className="h-5 w-5" />
          </a>
        );
      })}
    </div>
  );
}

function UpiBox({ profile, block, preview }: { profile: P; block?: Block; preview?: boolean }) {
  const [amount, setAmount] = useState<number>(100);
  const [custom, setCustom] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"apps" | "scan">("apps");

  const d = (block?.data ?? {}) as BlockData;
  // Sample UPI id only inside an explicit template UPI block preview, never
  // as a fake default widget on a real profile that has no UPI set up.
  const effectiveUpiId =
    d.upi_id?.trim() || profile.upi_id || (preview && block ? "creator@upi" : null);
  if (!effectiveUpiId) return null;

  const currentAmount = custom ? Number(custom) : amount;

  const pay = (tabPreference: "apps" | "scan" = "apps") => {
    if (!Number.isInteger(currentAmount) || currentAmount < MIN_RUPEES) {
      setErr(`Minimum is ₹${MIN_RUPEES}, whole rupees only.`);
      return;
    }
    setErr(null);
    setModalTab(tabPreference);
    setModalOpen(true);
  };

  return (
    <div className="mt-3 rounded-3xl border border-border/70 bg-page-card/95 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-page-btn/15 text-page-btn">
            <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          </div>
          <h3 className="min-w-0 break-words text-base font-bold leading-snug text-page-fg">
            {block?.title || "Support my work"}
          </h3>
        </div>
        <span className="shrink-0 rounded-full bg-page-btn/10 px-2 py-0.5 text-[11px] font-bold text-page-btn">
          0% platform fee
        </span>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {[50, 100, 250, 500].map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => {
              setAmount(a);
              setCustom("");
            }}
            aria-pressed={!custom && amount === a}
            className={`min-h-11 rounded-2xl border py-2.5 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-page-btn focus-visible:ring-offset-2 ${
              !custom && amount === a
                ? "border-page-btn bg-page-btn text-page-btn-fg shadow-sm"
                : "border-border/60 bg-page/40 text-page-fg hover:border-page-btn/50"
            }`}
          >
            ₹{a}
          </button>
        ))}
      </div>

      <div className="mt-3">
        <input
          inputMode="numeric"
          aria-label="Custom tip amount in rupees"
          placeholder="Custom amount (₹)"
          value={custom}
          onChange={(e) => setCustom(e.target.value.replace(/[^0-9]/g, ""))}
          className="h-11 w-full rounded-2xl border border-border/70 bg-background/90 px-4 text-sm font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-page-btn"
        />
      </div>

      {err && (
        <p role="alert" className="mt-2 text-xs font-semibold leading-relaxed text-destructive">
          {err}
        </p>
      )}

      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => pay("apps")}
          className="flex-1 flex h-12 items-center justify-center gap-2 rounded-2xl bg-page-btn font-bold text-page-btn-fg shadow-md transition-all hover:opacity-95 hover:shadow-lg active:scale-[0.99]"
        >
          <span>
            {"Send ₹"}
            {custom ? Number(custom) || 0 : amount}
            {" via UPI"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => pay("scan")}
          aria-label="Scan with phone camera or UPI app"
          title="Scan with phone camera or UPI app"
          className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border/80 bg-page/50 text-page-fg hover:border-page-btn hover:text-page-btn shadow-xs transition-all flex-shrink-0"
        >
          <QrCode className="h-5 w-5" />
        </button>
      </div>

      <UpiPaymentModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        upiId={effectiveUpiId}
        creatorName={profile.display_name || profile.username}
        amount={currentAmount}
        preview={preview}
        initialTab={modalTab}
      />

      <a
        href={`https://wa.me/?text=${encodeURIComponent(`Check out ${profile.display_name || profile.username}'s page: https://qrslice.com/${profile.username}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 font-bold text-emerald-600 hover:bg-emerald-500/20 transition-all text-xs"
      >
        <MessageCircle className="h-4 w-4" />
        <span>Share on WhatsApp</span>
      </a>

      <p className="mt-2.5 text-center text-[11px] text-page-muted">
        Instant transfer directly to creator's UPI account via GPay, PhonePe, or Paytm.
      </p>
    </div>
  );
}

function EmailCapture({ block, onLead }: { block: Block; onLead?: PageActions["onLead"] }) {
  const d = (block.data ?? {}) as BlockData;
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mt-2 rounded-3xl border border-border/70 bg-page-card/95 p-5 shadow-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!isValidEmail(email)) {
          setMsg({ ok: false, text: "Please enter a valid email address." });
          return;
        }
        if (!onLead) {
          setMsg({ ok: true, text: "Thanks for joining! (Preview mode)" });
          return;
        }
        setBusy(true);
        const r = await onLead(email).catch(() => ({
          ok: false,
          message: "Something went wrong, please try again.",
        }));
        setBusy(false);
        setMsg({ ok: r.ok, text: r.message });
        if (r.ok) setEmail("");
      }}
    >
      <div className="flex items-center gap-2">
        <Mail className="h-4 w-4 text-page-btn" />
        <h3 className="text-base font-bold text-page-fg">
          {block.title || "Get Exclusive Updates"}
        </h3>
      </div>
      <p className="mt-1 text-xs text-page-muted">
        Join the VIP newsletter for drops, announcements, and direct links.
      </p>

      <div className="mt-3 flex gap-2">
        <input
          type="email"
          required
          aria-label="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          className="h-11 min-w-0 flex-1 rounded-2xl border border-border/70 bg-background/90 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-page-btn"
        />
        <button
          disabled={busy}
          className="rounded-2xl bg-page-btn px-5 text-xs font-bold text-page-btn-fg shadow-sm transition-all hover:opacity-95 disabled:opacity-50"
        >
          {busy ? "Joining..." : d.button_text || "Join Free"}
        </button>
      </div>

      {msg && (
        <p
          className={`mt-2.5 text-xs font-semibold ${msg.ok ? "text-success" : "text-destructive"}`}
        >
          {msg.text}
        </p>
      )}
    </form>
  );
}

// 1. Video Embed Block (YouTube, YouTube Shorts, Vimeo, TikTok)
function VideoEmbedBlock({ block, preview }: { block: Block; preview?: boolean }) {
  const parsed = parseVideoUrl(block.url);
  if (!parsed) {
    if (preview) {
      return (
        <div
          data-testid="video-embed"
          className="overflow-hidden rounded-2xl border border-border/70 bg-page-card/90 p-2.5 shadow-sm"
        >
          {block.title && (
            <p className="px-1.5 py-1 text-xs font-bold text-page-fg truncate mb-1">
              {block.title}
            </p>
          )}
          <div className="aspect-video w-full rounded-xl bg-page-card border border-dashed border-border/80 flex flex-col items-center justify-center text-page-muted gap-2">
            <div className="h-10 w-10 rounded-full bg-page-btn/20 flex items-center justify-center text-page-btn shadow-sm">
              <Play className="h-5 w-5 fill-current ml-0.5" />
            </div>
            <span className="text-xs font-bold text-page-fg">Video Stream Preview</span>
          </div>
        </div>
      );
    }
    return null;
  }
  const isVertical = parsed.aspectRatio === "9:16";

  return (
    <div
      data-testid="video-embed"
      className="overflow-hidden rounded-2xl border border-border/70 bg-page-card/90 p-2.5 shadow-sm"
    >
      {block.title && (
        <p className="px-1.5 py-1 text-xs font-bold text-page-fg truncate mb-1">{block.title}</p>
      )}
      <div
        className={`overflow-hidden rounded-xl bg-page-card ${
          isVertical ? "aspect-[9/16] max-w-[320px] mx-auto" : "aspect-video w-full"
        }`}
      >
        <iframe
          className="h-full w-full border-0"
          src={parsed.embedUrl}
          title={block.title || `${parsed.provider} video`}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    </div>
  );
}

// 2. Audio Embed Block (Spotify, SoundCloud, Apple Music)
function AudioEmbedBlock({ block }: { block: Block }) {
  const parsed = parseAudioUrl(block.url);
  if (!parsed) return null;

  return (
    <div
      data-testid="audio-embed"
      className="overflow-hidden rounded-2xl border border-border/70 bg-page-card/90 p-2.5 shadow-sm"
    >
      {block.title && (
        <p className="px-1.5 py-1 text-xs font-bold text-page-fg truncate mb-1.5">{block.title}</p>
      )}
      <div className="overflow-hidden rounded-xl bg-page-card">
        <iframe
          className="w-full rounded-xl border-0"
          style={{ height: `${parsed.height}px` }}
          src={parsed.embedUrl}
          title={block.title || `${parsed.provider} player`}
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        />
      </div>
    </div>
  );
}

// 3. Price List Block
function PriceListBlock({
  block,
  preview,
  onLinkClick,
}: {
  block: Block;
  preview?: boolean;
  onLinkClick?: (b: Block, url: string) => void;
}) {
  const d = (block.data ?? {}) as BlockData;
  const items: PriceListItem[] = Array.isArray(d.items) ? d.items : [];

  if (!items.length && !block.title) return null;

  return (
    <div
      data-testid="price-list-block"
      className="rounded-3xl border border-border/70 bg-page-card/95 p-5 shadow-sm"
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-page-btn/15 text-page-btn">
          <Tag className="h-3.5 w-3.5" />
        </div>
        <h3 className="text-base font-bold text-page-fg">{block.title || "Services & Pricing"}</h3>
      </div>

      <div className="divide-y divide-border/60">
        {items.map((item, idx) => {
          const sym = item.currency === "USD" ? "$" : "₹";
          const actionUrl = safeUrl(item.url);
          return (
            <div
              key={item.id ?? idx}
              className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <h4 className="text-sm font-bold text-page-fg truncate">{item.title}</h4>
                </div>
                {item.description && (
                  <p className="mt-0.5 text-xs text-page-muted line-clamp-2">{item.description}</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-1.5 flex-none">
                <span className="text-sm font-extrabold text-page-btn">
                  {item.price !== undefined && item.price !== null ? `${sym}${item.price}` : ""}
                </span>
                {actionUrl && (
                  <a
                    href={actionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (preview) {
                        e.preventDefault();
                        return;
                      }
                      if (onLinkClick) {
                        e.preventDefault();
                        onLinkClick(block, actionUrl);
                      }
                    }}
                    className="rounded-xl bg-page-btn/15 px-3 py-1 text-[11px] font-bold text-page-btn transition-colors hover:bg-page-btn hover:text-page-btn-fg"
                  >
                    {item.button_text || "Order"}
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 4. Countdown Timer Block
function CountdownBlock({
  block,
  preview,
  onLinkClick,
}: {
  block: Block;
  preview?: boolean;
  onLinkClick?: (b: Block, url: string) => void;
}) {
  const d = (block.data ?? {}) as BlockData;
  const targetDate = d.target_date || "";
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { days, hours, minutes, seconds, isExpired } =
    now === null
      ? {
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          isExpired: !targetDate || isNaN(new Date(targetDate).getTime()),
        }
      : calculateCountdown(targetDate, now);
  const title = block.title || d.label || "Limited Drop Countdown";
  const expiredMsg = d.expired_message || "Drop is Live!";
  const ctaUrl = safeUrl(block.url);

  return (
    <div
      data-testid="countdown-block"
      className="rounded-3xl border border-border/70 bg-page-card/95 p-5 shadow-sm text-center"
    >
      <div className="flex items-center justify-center gap-1.5 mb-2">
        <Timer className="h-4 w-4 text-page-btn" />
        <h3 className="text-sm font-bold uppercase tracking-wider text-page-fg">{title}</h3>
      </div>

      {isExpired ? (
        <div className="py-2">
          <div className="inline-flex items-center gap-2 rounded-2xl bg-page-btn/15 px-4 py-2 text-sm font-bold text-page-btn">
            <span>{expiredMsg}</span>
          </div>
        </div>
      ) : (
        <div className="my-2 grid grid-cols-4 gap-2">
          {[
            { val: days, label: "DAYS" },
            { val: hours, label: "HOURS" },
            { val: minutes, label: "MINS" },
            { val: seconds, label: "SECS" },
          ].map((unit, i) => (
            <div
              key={i}
              className="flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-page/40 py-2.5 shadow-inner"
            >
              <span className="font-mono text-xl sm:text-2xl font-black text-page-fg">
                {String(unit.val).padStart(2, "0")}
              </span>
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-page-muted mt-0.5">
                {unit.label}
              </span>
            </div>
          ))}
        </div>
      )}

      {ctaUrl && d.button_text && (
        <a
          href={ctaUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (preview) {
              e.preventDefault();
              return;
            }
            if (onLinkClick) {
              e.preventDefault();
              onLinkClick(block, ctaUrl);
            }
          }}
          className="mt-3.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-page-btn font-bold text-page-btn-fg shadow-sm transition hover:opacity-95"
        >
          <span>{d.button_text}</span>
          <ArrowUpRight className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}

// 5. Custom HTML Block (Pro/Business)
function CustomHtmlBlock({ block, preview }: { block: Block; preview?: boolean }) {
  const d = (block.data ?? {}) as BlockData;
  const raw = d.html || "";
  const sanitized = sanitizeHtml(raw);

  if (!sanitized) {
    if (preview) {
      return (
        <div className="rounded-2xl border border-dashed border-border/70 p-4 text-center text-xs text-page-muted">
          Empty Custom HTML Block
        </div>
      );
    }
    return null;
  }

  return (
    <div
      data-testid="custom-html-block"
      className="relative rounded-2xl border border-border/70 bg-page-card/90 p-4 shadow-sm overflow-x-auto"
    >
      {preview && (
        <span className="absolute top-2 right-2 rounded-full bg-page-btn/10 px-2 py-0.5 text-[9px] font-bold text-page-btn">
          HTML
        </span>
      )}
      {block.title && <p className="px-0.5 pb-2 text-xs font-bold text-page-fg">{block.title}</p>}
      <div
        className="prose prose-sm max-w-none text-page-fg [&_a]:text-page-btn [&_a]:underline"
        dangerouslySetInnerHTML={{ __html: sanitized }}
      />
    </div>
  );
}

// 6. Social Grid Block
function SocialGridBlock({
  block,
  preview,
  onLinkClick,
}: {
  block: Block;
  preview?: boolean;
  onLinkClick?: (b: Block, url: string) => void;
}) {
  const d = (block.data ?? {}) as BlockData;
  const items: SocialGridItem[] =
    d.grid_items && d.grid_items.length > 0
      ? d.grid_items
      : (d.socials || []).map((s) => ({ network: s.network, url: s.url, label: s.network }));

  const valid = items.filter((item) => safeUrl(item.url));
  if (!valid.length) return null;

  const cols = d.columns === 3 ? "grid-cols-3" : d.columns === 4 ? "grid-cols-4" : "grid-cols-2";

  return (
    <div
      data-testid="social-grid-block"
      className="rounded-3xl border border-border/70 bg-page-card/95 p-4 shadow-sm"
    >
      {block.title && (
        <p className="px-1 pb-2.5 text-xs font-bold text-page-muted uppercase tracking-wider">
          {block.title}
        </p>
      )}
      <div className={`grid gap-2.5 ${cols}`}>
        {valid.map((item, i) => {
          const net = item.network ?? "website";
          const Icon = NET_ICON[net.toLowerCase()] ?? LinkIcon;
          const url = safeUrl(item.url)!;
          return (
            <a
              key={item.id ?? i}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (preview) {
                  e.preventDefault();
                  return;
                }
                if (onLinkClick) {
                  e.preventDefault();
                  onLinkClick(block, url);
                }
              }}
              className="group flex items-center gap-2.5 rounded-2xl border border-border/50 bg-page/40 p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-page-btn hover:bg-page-card shadow-sm"
            >
              <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-page-btn/15 text-page-btn transition-transform group-hover:scale-105">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-page-fg">
                  {item.label || net.charAt(0).toUpperCase() + net.slice(1)}
                </p>
                {item.handle && (
                  <p className="truncate text-[10px] text-page-muted">{item.handle}</p>
                )}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}

// 7. Poll Block (Engagement - Free)
function PollBlock({
  block,
  profileId,
  preview,
}: {
  block: Block;
  profileId: string;
  preview?: boolean;
}) {
  const d = (block.data ?? {}) as BlockData;
  const initialOptions = useMemo(
    () =>
      d.poll_options && d.poll_options.length > 0
        ? d.poll_options
        : [
            { id: "opt-1", text: "Option A", votes: 0 },
            { id: "opt-2", text: "Option B", votes: 0 },
          ],
    [d.poll_options],
  );

  const storageKey = `qrslice_poll_${block.id}`;
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      setSelectedId(localStorage.getItem(storageKey));
    } catch {
      setSelectedId(null);
    }
  }, [storageKey]);

  const [options, setOptions] = useState(initialOptions);
  const [voting, setVoting] = useState(false);
  const submitVote = useServerFn(submitPollVoteFn);

  useEffect(() => {
    setOptions(initialOptions);
  }, [initialOptions]);

  const handleVote = async (optId: string) => {
    if (selectedId || voting) return;
    setSelectedId(optId);
    setVoting(true);

    // Optimistic UI update
    setOptions((prev) =>
      prev.map((opt) => (opt.id === optId ? { ...opt, votes: (opt.votes || 0) + 1 } : opt)),
    );

    if (!preview && typeof window !== "undefined") {
      try {
        localStorage.setItem(storageKey, optId);
      } catch {
        // ignore storage quota errors
      }
    }

    if (!preview) {
      try {
        const res = await submitVote({
          data: { profileId, blockId: block.id, optionId: optId },
        });
        if (res?.counts) {
          setOptions((prev) =>
            prev.map((opt) => ({
              ...opt,
              votes: res.counts[opt.id] ?? opt.votes ?? 0,
            })),
          );
        }
        if (res?.alreadyVoted) {
          toast.info("Your vote was already recorded.");
        }
      } catch {
        // Graceful localStorage fallback already applied optimistically
      }
    }

    setVoting(false);
  };

  const totalVotes = options.reduce((acc, curr) => acc + (curr.votes || 0), 0);

  return (
    <div
      data-testid="poll-block"
      className="rounded-3xl border border-border/70 bg-page-card/95 p-5 shadow-sm"
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-page-btn/15 text-page-btn">
          <BarChart2 className="h-3.5 w-3.5" />
        </div>
        <h3 className="text-base font-bold text-page-fg">
          {block.title || d.poll_question || "Community Poll"}
        </h3>
      </div>

      <div className="space-y-2.5">
        {options.map((opt) => {
          const percent = totalVotes > 0 ? Math.round(((opt.votes || 0) / totalVotes) * 100) : 0;
          const isSelected = selectedId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={!!selectedId || voting}
              onClick={() => handleVote(opt.id)}
              className={`relative overflow-hidden w-full text-left rounded-2xl border p-3.5 transition-all ${
                isSelected
                  ? "border-page-btn bg-page-btn/10"
                  : "border-border/60 bg-page/40 hover:border-page-btn/40"
              }`}
            >
              {selectedId && (
                <div
                  className="absolute inset-y-0 left-0 bg-page-btn/20 transition-all duration-500 rounded-2xl"
                  style={{ width: `${percent}%` }}
                />
              )}
              <div className="relative flex items-center justify-between text-xs font-bold text-page-fg">
                <span className="truncate pr-2">{opt.text}</span>
                {selectedId ? (
                  <span className="flex-none text-page-btn font-extrabold">{percent}%</span>
                ) : (
                  <span className="flex-none text-page-muted font-normal text-[11px]">Vote</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-page-muted">
        <span>
          {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
        </span>
        {selectedId && <span className="text-page-btn font-semibold">Thanks for voting!</span>}
      </div>
    </div>
  );
}

// 8. Announcement Bar (Engagement - Free)
function AnnouncementBlock({
  block,
  preview,
  onLinkClick,
}: {
  block: Block;
  preview?: boolean;
  onLinkClick?: (b: Block, url: string) => void;
}) {
  const d = (block.data ?? {}) as BlockData;
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  const msg = block.title || d.announcement_message || "Special Announcement!";
  const badge = d.announcement_badge || "ANNOUNCEMENT";
  const link = safeUrl(d.announcement_link || block.url);
  const btnText = d.announcement_button_text || "View";

  return (
    <div
      data-testid="announcement-block"
      className="relative flex items-center justify-between gap-3 rounded-2xl border border-page-btn/40 bg-page-card/95 px-4 py-3 shadow-md"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="flex-none rounded-full bg-page-btn px-2 py-0.5 text-[10px] font-black uppercase text-page-btn-fg tracking-wider">
          {badge}
        </span>
        <p className="truncate text-xs font-bold text-page-fg">{msg}</p>
      </div>

      <div className="flex items-center gap-2 flex-none">
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (preview) {
                e.preventDefault();
                return;
              }
              if (onLinkClick) {
                e.preventDefault();
                onLinkClick(block, link);
              }
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-page-btn px-3 py-1 text-xs font-bold text-page-btn-fg shadow-sm transition hover:opacity-90"
          >
            <span>{btnText}</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-lg p-1 text-page-muted hover:text-page-fg transition"
          aria-label="Dismiss announcement"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function PublicPageView({
  profile,
  blocks,
  views,
  actions,
  preview,
  hostedLinks,
}: {
  profile: P;
  blocks: Block[];
  // Accepted for caller compatibility; store products are not rendered.
  products?: PublicProduct[];
  views?: number;
  actions?: PageActions;
  preview?: boolean;
  /** Published hosted pages (menu, pay, ...) linked from this profile. */
  hostedLinks?: { type: string; slug: string; title: string }[];
}) {
  // Single theme registry (lib/themes): 12 Free + 6 Pro. Unknown ids and
  // Pro themes on a Free plan fall back to Violet on the live page.
  const themeDef = themeById(profile.theme);
  const theme = preview
    ? (themeDef?.id ?? "violet")
    : themeDef && (!themeDef.pro || isPaid(profile.plan))
      ? themeDef.id
      : "violet";
  const themeAnim = getThemeAnimation(theme);
  // A custom background colour (Pro) replaces the theme gradient entirely.
  const bgStyle =
    isPaid(profile.plan) && profile.background
      ? { backgroundColor: profile.background, backgroundImage: "none" }
      : undefined;

  const sharePage = async () => {
    const url = `https://qrslice.com/${profile.username}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: profile.display_name || `@${profile.username}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Page link copied");
    } catch {
      // User dismissed the share sheet; nothing to report.
    }
  };

  const socials = [
    { network: "instagram", url: profile.instagram ?? "" },
    { network: "youtube", url: profile.youtube ?? "" },
    { network: "x", url: profile.x_url ?? "" },
    { network: "linkedin", url: profile.linkedin ?? "" },
  ];

  const anyQrBlock = blocks.some((b) => b.type === "qr");
  const anyUpiBlock = blocks.some((b) => b.type === "upi");

  // Multi-Page Navigation for Business Plan
  const isBusiness = profile.plan === "business";
  const [activeTab, setActiveTab] = useState<"links" | "about" | "contact">("links");
  const [avatarError, setAvatarError] = useState(false);

  // Trust & safety report modal
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Spam or misleading content");
  const [reportEmail, setReportEmail] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const submitReport = useServerFn(submitProfileReportFn);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportSubmitting(true);
    try {
      await submitReport({
        data: {
          profileId: profile.id,
          username: profile.username,
          reason: reportReason,
          reporterEmail: reportEmail.trim() || "anonymous@qrslice.com",
          details: reportDetails.trim() || undefined,
        },
      });
      toast.success("Thank you for your report. Our trust & safety team will review it.");
      setReportModalOpen(false);
      setReportDetails("");
    } catch (err: any) {
      toast.error(err.message || "Failed to submit report. Please try again.");
    } finally {
      setReportSubmitting(false);
    }
  };

  const BUSINESS_TABS = [
    { id: "links" as const, label: "Links" },
    { id: "about" as const, label: "About" },
    { id: "contact" as const, label: "Contact" },
  ];

  // Plan Entitlements block filter
  const isBlockEntitled = (b: Block) => {
    if (!b.active) return false;
    const d = (b.data ?? {}) as BlockData;
    // Link scheduling & expiry filter (live visitor mode)
    if (!preview) {
      const start = d.scheduled_start || (d as any).scheduled_at;
      const end = d.scheduled_end || (d as any).expires_at;
      if (start) {
        const sDate = new Date(start);
        if (!isNaN(sDate.getTime()) && sDate.getTime() > Date.now()) return false;
      }
      if (end) {
        const eDate = new Date(end);
        if (!isNaN(eDate.getTime()) && eDate.getTime() < Date.now()) return false;
      }
    }
    // Legacy store product blocks are hidden (store is a future rebuild).
    if (b.type === "product") return false;
    // Pro/Business locked block types
    if (["price_list", "custom_html", "audio", "email"].includes(b.type) && !isPaid(profile.plan)) {
      return false;
    }
    // Business locked block types
    if (b.type === "countdown" && profile.plan !== "business") {
      return false;
    }
    return true;
  };

  // Tab filter for Business Plan
  const matchesCurrentTab = (b: Block) => {
    if (!isBusiness) return true;
    const d = (b.data ?? {}) as BlockData;
    // If block explicitly assigned to a tab
    if (d.tab) {
      if (d.tab === "all") return true;
      // Legacy "shop" tab assignment now shows on Links.
      if (d.tab === "shop") return activeTab === "links";
      return d.tab === activeTab;
    }
    // Default tab distribution
    switch (activeTab) {
      case "links":
        return [
          "link",
          "video",
          "audio",
          "countdown",
          "header",
          "image",
          "social",
          "poll",
          "announcement",
          "price_list",
        ].includes(b.type);
      case "about":
        return ["header", "image", "custom_html", "qr"].includes(b.type);
      case "contact":
        return ["email", "upi", "social_grid", "social"].includes(b.type);
      default:
        return true;
    }
  };

  const visibleBlocks = blocks
    .filter(isBlockEntitled)
    .filter(matchesCurrentTab)
    .sort((a, b) => {
      const aPinned = ((a.data ?? {}) as BlockData).is_pinned ? 1 : 0;
      const bPinned = ((b.data ?? {}) as BlockData).is_pinned ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      return (a.position ?? 0) - (b.position ?? 0);
    });
  const isEmptyPage = visibleBlocks.length === 0;

  return (
    <div
      className={`theme-${theme} page-theme-surface relative min-h-dvh w-full overflow-x-clip text-page-fg antialiased [font-family:'Plus_Jakarta_Sans',system-ui,sans-serif] ${preview ? "" : "sm:py-10"}`}
      style={bgStyle}
    >
      {/* Animated theme background layer (GPU-cheap transform/opacity, reduced-motion off) */}
      <div
        aria-hidden="true"
        data-theme-animation={themeAnim.id}
        className={`${themeAnim.className} pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_15%_15%,rgba(124,58,237,0.12),transparent_42%),radial-gradient(circle_at_85%_80%,rgba(236,72,153,0.08),transparent_40%)]`}
      />
      <div
        className={`relative mx-auto flex w-full max-w-[560px] flex-col gap-3.5 px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-8 sm:max-w-[620px] ${
          preview
            ? ""
            : "sm:rounded-3xl sm:border sm:border-page-fg/15 sm:bg-page-card sm:px-6 sm:py-10 sm:shadow-[0_12px_32px_-16px_rgba(23,20,43,0.18)]"
        }`}
      >
        {/* Banner + share */}
        <div className="relative">
          <div aria-hidden className="h-24 overflow-hidden rounded-3xl bg-page-btn sm:h-32" />
          {!preview && (
            <button
              type="button"
              onClick={sharePage}
              aria-label="Share this page"
              className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-page-card text-page-fg shadow-sm transition-colors hover:bg-page-btn/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-page-btn focus-visible:ring-offset-2"
            >
              <Share2 className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
        {/* Creator Header Profile Card */}
        <div className="mb-2 -mt-14 flex flex-col items-center text-center sm:-mt-16">
          <div className="relative">
            {safeUrl(profile.avatar_url) && !avatarError ? (
              <img
                src={safeUrl(profile.avatar_url)!}
                alt={profile.display_name || profile.username}
                loading="lazy"
                decoding="async"
                onError={() => setAvatarError(true)}
                className="h-24 w-24 rounded-full object-cover shadow-md sm:h-28 sm:w-28 ring-4 ring-page-card"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-page-card text-3xl font-bold text-page-fg shadow-md ring-4 ring-page-card sm:h-28 sm:w-28">
                {(profile.display_name || profile.username).charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="mt-4 flex max-w-full items-center justify-center gap-1.5 px-2">
            {preview ? (
              <h2 className="min-w-0 break-words text-balance text-xl font-extrabold leading-tight tracking-tight text-page-fg sm:text-2xl">
                {profile.display_name || `@${profile.username}`}
              </h2>
            ) : (
              <h1 className="min-w-0 break-words text-balance text-xl font-extrabold leading-tight tracking-tight text-page-fg sm:text-2xl">
                {profile.display_name || `@${profile.username}`}
              </h1>
            )}
            {profile.verified_badge && profile.verified_badge !== "none" && (
              <VerifiedBadge
                badge={profile.verified_badge}
                username={profile.username}
                category={profile.verified_category}
                size="md"
              />
            )}
          </div>
          <p className="mt-1 max-w-full break-all px-2 text-[13px] font-semibold normal-case tracking-wide text-page-muted">
            @{profile.username}
          </p>
          {!preview && <ProfileSocialBar profileId={profile.id} username={profile.username} />}

          {profile.bio && (
            <p className="mt-2.5 max-w-sm whitespace-pre-line break-words px-2 text-sm leading-relaxed text-page-fg/80">
              {profile.bio}
            </p>
          )}

          {socials.some((s) => safeUrl(s.url)) && (
            <div className="mt-4">
              <SocialRow items={socials} />
            </div>
          )}
        </div>

        {/* Multi-Page Navigation Tabs for Business Plan */}
        {isBusiness && (
          <nav
            aria-label="Creator page tabs"
            className="flex items-center justify-center gap-1 rounded-2xl border border-border/70 bg-page-card/90 p-1.5 shadow-sm"
          >
            {BUSINESS_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-11 flex-1 rounded-xl px-2 py-2.5 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-page-btn ${
                    active
                      ? "bg-page-btn text-page-btn-fg shadow-sm"
                      : "text-page-muted hover:bg-page-fg/5 hover:text-page-fg"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Content Blocks */}
        {isEmptyPage && (
          <div className="rounded-3xl border border-dashed border-page-fg/25 bg-page-card px-6 py-10 text-center">
            <p className="text-base font-bold text-page-fg">Links coming soon</p>
            <p className="mx-auto mt-1 max-w-xs break-words text-sm leading-relaxed text-page-muted">
              {profile.display_name || `@${profile.username}`} is setting up this page. Check back
              shortly for links and updates.
            </p>
          </div>
        )}
        {(() => {
          return visibleBlocks.map((b, idx) => {
            const d = (b.data ?? {}) as BlockData;
            const prevCollection =
              idx > 0 ? (visibleBlocks[idx - 1]?.data as BlockData)?.collection : null;
            const showCollectionHeader =
              b.type === "link" && !!d.collection && d.collection !== prevCollection;

            switch (b.type) {
              case "link": {
                let url = safeUrl(b.url);
                if (!url || !b.title) return null;

                if (d.utm?.enabled) {
                  try {
                    const u = new URL(url);
                    if (d.utm.source) u.searchParams.set("utm_source", d.utm.source);
                    if (d.utm.medium) u.searchParams.set("utm_medium", d.utm.medium);
                    if (d.utm.campaign) u.searchParams.set("utm_campaign", d.utm.campaign);
                    url = u.toString();
                  } catch {
                    // retain base safe url
                  }
                }

                return (
                  <div key={b.id} className="space-y-2">
                    {showCollectionHeader && (
                      <div className="pt-3 pb-1">
                        <h3 className="text-left text-xs font-bold uppercase tracking-wider text-page-muted">
                          {d.collection}
                        </h3>
                      </div>
                    )}
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (preview) {
                          e.preventDefault();
                          return;
                        }
                        if (actions?.onLinkClick) {
                          e.preventDefault();
                          actions.onLinkClick(b, url);
                        }
                      }}
                      title={b.title}
                      className="page-link group relative flex min-h-14 items-center justify-between gap-3 bg-page-btn px-5 py-3.5 font-bold text-page-btn-fg transition-colors hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-page-btn focus-visible:ring-offset-2"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {d.icon && (
                          <span aria-hidden="true" className="flex-none text-lg leading-none">
                            {d.icon}
                          </span>
                        )}
                        <span className="truncate text-sm leading-snug sm:text-base">
                          {b.title}
                        </span>
                      </div>
                      <ArrowUpRight className="h-4 w-4 flex-none opacity-70 transition-opacity group-hover:opacity-100" />
                    </a>
                  </div>
                );
              }
              case "header":
                return b.title ? (
                  <div key={b.id} className="pt-3 pb-1">
                    <h2 className="text-left text-sm font-bold uppercase tracking-wider text-page-muted">
                      {b.title}
                    </h2>
                  </div>
                ) : null;
              case "image": {
                const src = safeUrl(b.image_url);
                if (!src) return null;
                return (
                  <figure
                    key={b.id}
                    className="overflow-hidden rounded-2xl border border-border/70 bg-page-card/80 p-2 shadow-sm"
                  >
                    <img
                      src={src}
                      alt={d.caption || ""}
                      loading="lazy"
                      decoding="async"
                      className="w-full rounded-xl object-cover"
                    />
                    {d.caption && (
                      <figcaption className="mt-2 text-center text-xs text-page-muted">
                        {d.caption}
                      </figcaption>
                    )}
                  </figure>
                );
              }
              case "video":
                return <VideoEmbedBlock key={b.id} block={b} preview={preview} />;
              case "audio":
                return <AudioEmbedBlock key={b.id} block={b} />;
              case "price_list":
                return (
                  <PriceListBlock
                    key={b.id}
                    block={b}
                    preview={preview}
                    onLinkClick={actions?.onLinkClick}
                  />
                );
              case "countdown":
                return (
                  <CountdownBlock
                    key={b.id}
                    block={b}
                    preview={preview}
                    onLinkClick={actions?.onLinkClick}
                  />
                );
              case "custom_html":
                return <CustomHtmlBlock key={b.id} block={b} preview={preview} />;
              case "social_grid":
                return (
                  <SocialGridBlock
                    key={b.id}
                    block={b}
                    preview={preview}
                    onLinkClick={actions?.onLinkClick}
                  />
                );
              case "poll":
                return <PollBlock key={b.id} block={b} profileId={profile.id} preview={preview} />;
              case "announcement":
                return (
                  <AnnouncementBlock
                    key={b.id}
                    block={b}
                    preview={preview}
                    onLinkClick={actions?.onLinkClick}
                  />
                );
              case "social":
                return <SocialRow key={b.id} items={d.socials ?? []} />;
              case "upi":
                return <UpiBox key={b.id} profile={profile} block={b} preview={preview} />;
              case "email":
                return (
                  <EmailCapture
                    key={b.id}
                    block={b}
                    onLead={preview ? undefined : actions?.onLead}
                  />
                );
              case "qr":
                return (
                  <ProfileQr
                    key={b.id}
                    username={profile.username}
                    plan={profile.plan}
                    color={profile.qr_color}
                    compact
                  />
                );
              default:
                return null;
            }
          });
        })()}

        {/* Default UPI and QR widgets (when not already added as custom blocks) */}
        {(!isBusiness || activeTab === "contact") && !anyUpiBlock && (
          <UpiBox profile={profile} preview={preview} />
        )}
        {(!isBusiness || activeTab === "about") && !anyQrBlock && (
          <ProfileQr username={profile.username} plan={profile.plan} color={profile.qr_color} />
        )}

        {typeof views === "number" && (
          <p className="mt-4 text-center text-xs font-medium text-page-muted">
            {views.toLocaleString("en-IN")} {views === 1 ? "page view" : "page views"}
          </p>
        )}

        {!preview && hostedLinks && hostedLinks.length > 0 && (
          <nav aria-label="Hosted pages" className="mt-5 flex flex-wrap justify-center gap-2">
            {hostedLinks.map((link) => (
              <a
                key={link.type}
                href={`/${profile.username}/${link.type}${link.slug ? `/${link.slug}` : ""}`}
                className="inline-flex min-h-11 items-center rounded-full border border-page-fg/15 bg-page-fg/[0.04] px-4 py-2 text-sm font-extrabold text-page-fg transition-colors hover:bg-page-fg/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-page-btn"
              >
                {link.title || link.type.charAt(0).toUpperCase() + link.type.slice(1)}
              </a>
            ))}
          </nav>
        )}

        {(!isPaid(profile.plan) || !profile.remove_branding) && (
          <div className="mt-4 flex justify-center">
            <a
              href="/sign-up?ref=creator_footer"
              className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-page-fg/10 bg-page-fg/[0.04] px-4 py-2 text-center text-xs font-semibold leading-snug text-page-muted shadow-xs transition-colors hover:bg-page-fg/[0.08] hover:text-page-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-page-btn"
            >
              <Logo variant="icon" size="xs" link={false} />
              <span>Create your free QR &amp; link in bio</span>
              <span aria-hidden="true" className="opacity-40">
                •
              </span>
              <span className="font-bold normal-case">QRslice</span>
            </a>
          </div>
        )}

        {/* Public Trust & Safety Footer Link */}
        <div className="mt-4 flex justify-center pb-3">
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="rounded-full px-3 py-2 text-[11px] font-medium text-page-muted transition-colors hover:text-page-fg hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-page-btn"
          >
            Report this page
          </button>
        </div>
      </div>

      {/* Trust & Safety Report Dialog */}
      <Dialog open={reportModalOpen} onOpenChange={setReportModalOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground">
              Report @{profile.username}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReportSubmit} className="space-y-4 pt-1">
            <p className="text-xs text-muted-foreground">
              Please help us keep QRslice safe by reporting content that violates platform safety,
              impersonation, or spam guidelines.
            </p>
            <div>
              <label
                htmlFor="report-reason"
                className="text-xs font-bold text-foreground block mb-1"
              >
                Reason
              </label>
              <select
                id="report-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="Spam or misleading content">Spam or misleading content</option>
                <option value="Impersonation or copyright violation">
                  Impersonation or copyright violation
                </option>
                <option value="Harmful or illegal goods / services">
                  Harmful or illegal goods / services
                </option>
                <option value="Abusive language or harassment">
                  Abusive language or harassment
                </option>
                <option value="Other security or policy violation">
                  Other security or policy violation
                </option>
              </select>
            </div>
            <div>
              <label
                htmlFor="report-email"
                className="text-xs font-bold text-foreground block mb-1"
              >
                Your Email (optional)
              </label>
              <Input
                id="report-email"
                type="email"
                placeholder="name@example.com"
                value={reportEmail}
                onChange={(e) => setReportEmail(e.target.value)}
                className="text-xs rounded-xl"
              />
            </div>
            <div>
              <label
                htmlFor="report-details"
                className="text-xs font-bold text-foreground block mb-1"
              >
                Additional Details (optional)
              </label>
              <Textarea
                id="report-details"
                rows={3}
                placeholder="Describe why this page violates guidelines..."
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="text-xs rounded-xl"
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setReportModalOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={reportSubmitting}
                className="text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
              >
                {reportSubmitting ? "Submitting..." : "Submit Report"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
