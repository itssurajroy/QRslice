import { useState } from "react";
import { toast } from "sonner";
import {
  Sparkles,
  Share2,
  Download,
  Mail,
  Eye,
  MousePointerClick,
  ExternalLink,
  Award,
  Globe,
  MapPin,
  Languages,
} from "lucide-react";
import type { MediaKitData } from "@/lib/public.functions";
import { publicUrl, safeUrl } from "@/lib/validation";
import { Button } from "@/components/ui/button";

const fmt = (n: number | null | undefined) => (n == null ? null : n.toLocaleString("en-IN"));

export function MediaKitView({ data }: { data: MediaKitData }) {
  const [avatarError, setAvatarError] = useState(false);
  const { profile, kit, views30, clicks30, links } = data;
  const name = profile.display_name || `@${profile.username}`;

  const socials = [
    ["Instagram", fmt(kit?.instagram_followers), "followers"],
    ["YouTube", fmt(kit?.youtube_subscribers), "subscribers"],
    ["X (Twitter)", fmt(kit?.x_followers), "followers"],
    ["LinkedIn", fmt(kit?.linkedin_followers), "followers"],
  ].filter(([, v]) => v);

  const about = [
    ["Niche / Category", kit?.niche, Award],
    ["Location", kit?.location, MapPin],
    ["Languages", kit?.languages, Languages],
  ].filter(([, v]) => v);

  const ctr = views30 > 0 ? ((clicks30 / views30) * 100).toFixed(1) + "%" : "0.0%";

  return (
    <div className="min-h-screen bg-pale/60 py-10 print:bg-background antialiased">
      <div className="mx-auto max-w-2xl space-y-6 px-4">
        {/* Creator Hero Header */}
        <div className="rounded-3xl border border-border/80 bg-card p-6 md:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            {profile.avatar_url && !avatarError ? (
              <img
                src={profile.avatar_url}
                alt=""
                loading="lazy"
                decoding="async"
                onError={() => setAvatarError(true)}
                className="h-20 w-20 rounded-full object-cover shadow ring-2 ring-primary/20"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-lavender text-2xl font-black text-violet-ink shadow">
                {name.replace("@", "").charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-lavender/80 px-2.5 py-0.5 text-[11px] font-bold text-violet-ink mb-1.5">
                <Sparkles className="h-3 w-3 text-primary" />
                Verified Creator Media Kit
              </div>
              <h1 className="truncate text-2xl font-extrabold text-violet-ink sm:text-3xl">
                {name}
              </h1>
              <a
                href={publicUrl(profile.username)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                {publicUrl(profile.username)}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {profile.bio && (
            <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground leading-relaxed">
              {profile.bio}
            </p>
          )}
        </div>

        {/* 30-Day Performance Bento Grid */}
        <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-violet-ink">
              Audience Engagement (Last 30 Days)
            </h3>
            <span className="text-xs font-semibold text-success bg-success/15 px-2.5 py-0.5 rounded-full">
              Live Verified
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-border bg-pale/40 p-4 text-center">
              <Eye className="mx-auto h-4 w-4 text-primary mb-1" />
              <div className="text-2xl font-black text-violet-ink">
                {views30.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] font-semibold text-muted-foreground mt-0.5">
                Profile Views
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-pale/40 p-4 text-center">
              <MousePointerClick className="mx-auto h-4 w-4 text-primary mb-1" />
              <div className="text-2xl font-black text-violet-ink">
                {clicks30.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] font-semibold text-muted-foreground mt-0.5">
                Link Clicks
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-pale/40 p-4 text-center">
              <Sparkles className="mx-auto h-4 w-4 text-primary mb-1" />
              <div className="text-2xl font-black text-violet-ink">{ctr}</div>
              <div className="text-[11px] font-semibold text-muted-foreground mt-0.5">
                Click-Through Rate
              </div>
            </div>
          </div>
        </div>

        {/* About Creator Meta */}
        {about.length > 0 && (
          <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
            <h3 className="text-base font-bold text-violet-ink mb-3">About the Creator</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {about.map(([k, v, Icon]) => (
                <div
                  key={k as string}
                  className="rounded-2xl border border-border bg-pale/30 p-3.5"
                >
                  <div className="text-[11px] font-semibold text-muted-foreground">
                    {k as string}
                  </div>
                  <div className="mt-1 font-bold text-foreground text-sm">{v as string}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Social Accounts Reach */}
        {socials.length > 0 && (
          <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-violet-ink">Cross-Platform Reach</h3>
              <span className="text-[11px] font-medium text-muted-foreground">
                Self-reported by creator
              </span>
            </div>
            <div className="divide-y divide-border">
              {socials.map(([k, v, unit]) => (
                <div key={k as string} className="flex justify-between items-center py-3">
                  <span className="text-sm font-medium text-foreground">{k}</span>
                  <span className="text-sm font-bold text-violet-ink">
                    {v} {unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Featured Links */}
        {links.length > 0 && (
          <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
            <h3 className="text-base font-bold text-violet-ink mb-3">Active Featured Links</h3>
            <ul className="divide-y divide-border">
              {links.map((l, i) => {
                const u = safeUrl(l.url);
                return (
                  <li key={i} className="py-2.5 flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">{l.title}</span>
                    {u && (
                      <a
                        href={u}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        Visit Link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Sponsorship Inquiries */}
        {kit?.contact_email && (
          <div className="rounded-3xl border-2 border-primary/20 bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary" />
              <h3 className="text-base font-bold text-violet-ink">
                Brand Partnerships & Inquiries
              </h3>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Interested in sponsoring content or booking a collaboration? Reach out directly:
            </p>
            <a
              href={`mailto:${kit.contact_email}?subject=Partnership%20Inquiry%20via%20QRslice`}
              className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow hover:opacity-95"
            >
              <Mail className="h-3.5 w-3.5" />
              Email {kit.contact_email}
            </a>
          </div>
        )}

        {/* Share & Download Actions */}
        <div className="grid grid-cols-2 gap-3 pt-2 print:hidden">
          <Button
            variant="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                toast.success("Media kit URL copied to clipboard!");
              } catch {
                toast.error("Couldn't copy link to clipboard.");
              }
            }}
            className="rounded-2xl py-6 font-semibold"
          >
            <Share2 className="mr-2 h-4 w-4" />
            Share Media Kit
          </Button>
          <Button
            onClick={() => window.print()}
            className="rounded-2xl py-6 font-semibold shadow-md shadow-primary/20"
          >
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
