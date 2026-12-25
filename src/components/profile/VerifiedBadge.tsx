import { useState } from "react";
import { Check, ShieldCheck, ExternalLink, Info } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export interface VerifiedBadgeProps {
  badge: "blue" | "gold" | "none" | string | null | undefined;
  username: string;
  category?: string | null;
  size?: "sm" | "md" | "lg";
}

export function VerifiedBadge({ badge, username, category, size = "md" }: VerifiedBadgeProps) {
  const [modalOpen, setModalOpen] = useState(false);

  if (!badge || badge === "none") return null;

  const isGold = badge === "gold";

  const sizeClasses = {
    sm: "h-3.5 w-3.5",
    md: "h-4.5 w-4.5",
    lg: "h-5 w-5",
  }[size];

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setModalOpen(true);
        }}
        title={
          isGold ? `Official Gold Verified Badge • @${username}` : `Verified Creator • @${username}`
        }
        className="qs-verified-tick inline-flex items-center justify-center transition-transform hover:scale-110 focus:outline-hidden cursor-pointer"
        aria-label={isGold ? "Official Gold Verified Badge — Founder / Official" : "Verified Badge"}
      >
        {isGold ? (
          // Gold Starburst Verified Seal (animated pop-in + gentle pulse + shine sweep)
          <span className="qs-verified-wrap relative flex items-center justify-center overflow-hidden rounded-full">
            <svg
              className={`${sizeClasses} qs-verified-pulse drop-shadow-xs`}
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M10.584 1.487a2 2 0 0 1 2.832 0l1.242 1.205a2 2 0 0 0 1.637.532l1.718-.242a2 2 0 0 1 2.227 1.743l.214 1.722a2 2 0 0 0 .977 1.428l1.493.882a2 2 0 0 1 .86 2.664l-.794 1.542a2 2 0 0 0 0 1.734l.794 1.542a2 2 0 0 1-.86 2.664l-1.493.882a2 2 0 0 0-.977 1.428l-.214 1.722a2 2 0 0 1-2.227 1.743l-1.718-.242a2 2 0 0 0-1.637.532l-1.242 1.205a2 2 0 0 1-2.832 0l-1.242-1.205a2 2 0 0 0-1.637-.532l-1.718.242a2 2 0 0 1-2.227-1.743l-.214-1.722a2 2 0 0 0-.977-1.428l-1.493-.882a2 2 0 0 1-.86-2.664l.794-1.542a2 2 0 0 0 0-1.734l-.794-1.542a2 2 0 0 1 .86-2.664l1.493-.882a2 2 0 0 0 .977-1.428l.214-1.722a2 2 0 0 1 2.227-1.743l1.718.242a2 2 0 0 0 1.637-.532l1.242-1.205Z"
                fill="#F59E0B"
              />
              <path
                d="M16 9.5L10.5 15L8 12.5"
                stroke="#78350F"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        ) : (
          // Blue Verified Badge (animated pop-in + gentle pulse + shine sweep)
          <span className="qs-verified-wrap relative flex items-center justify-center overflow-hidden rounded-full">
            <svg
              className={`${sizeClasses} qs-verified-pulse drop-shadow-xs`}
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M10.584 1.487a2 2 0 0 1 2.832 0l1.242 1.205a2 2 0 0 0 1.637.532l1.718-.242a2 2 0 0 1 2.227 1.743l.214 1.722a2 2 0 0 0 .977 1.428l1.493.882a2 2 0 0 1 .86 2.664l-.794 1.542a2 2 0 0 0 0 1.734l.794 1.542a2 2 0 0 1-.86 2.664l-1.493.882a2 2 0 0 0-.977 1.428l-.214 1.722a2 2 0 0 1-2.227 1.743l-1.718-.242a2 2 0 0 0-1.637.532l-1.242 1.205a2 2 0 0 1-2.832 0l-1.242-1.205a2 2 0 0 0-1.637-.532l-1.718.242a2 2 0 0 1-2.227-1.743l-.214-1.722a2 2 0 0 0-.977-1.428l-1.493-.882a2 2 0 0 1-.86-2.664l.794-1.542a2 2 0 0 0 0-1.734l-.794-1.542a2 2 0 0 1 .86-2.664l1.493-.882a2 2 0 0 0 .977-1.428l.214-1.722a2 2 0 0 1 2.227-1.743l1.718.242a2 2 0 0 0 1.637-.532l1.242-1.205Z"
                fill="#2563EB"
              />
              <path
                d="M16 9.5L10.5 15L8 12.5"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        )}
      </button>

      {/* About Verified Badges Modal (Linktree Verified Badge Spec) */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md rounded-2xl p-6 bg-card text-foreground">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                  isGold ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-700"
                }`}
              >
                {isGold ? (
                  <ShieldCheck className="h-6 w-6 text-amber-600" />
                ) : (
                  <ShieldCheck className="h-6 w-6 text-blue-600" />
                )}
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-foreground">
                  {isGold ? "Official Gold Verified" : "Verified Creator"}
                </DialogTitle>
                <p className="text-xs text-muted-foreground">@{username}</p>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-3 text-xs leading-relaxed">
            {isGold ? (
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-amber-900">
                <p className="font-semibold">This profile holds an Official Gold Verified Badge.</p>
                <p className="mt-1 text-[11px] text-amber-800/90 leading-normal">
                  The gold badge is a limited form of recognition reserved for established public
                  figures, global organizations, and recognized brands with high public visibility
                  and a higher risk of impersonation.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 p-3.5 text-blue-900">
                <p className="font-semibold">This profile is Verified by QRslice.</p>
                <p className="mt-1 text-[11px] text-blue-800/90 leading-normal">
                  Confirms that the creator, individual, or brand is represented consistently and
                  authentically across their active social media platforms and public identity.
                </p>
              </div>
            )}

            {category && (
              <div className="flex items-center justify-between rounded-xl bg-pale/70 px-3 py-2 border border-border">
                <span className="text-muted-foreground font-medium">Verified Category</span>
                <span className="font-bold text-foreground capitalize">{category}</span>
              </div>
            )}

            <div className="space-y-2.5 pt-1 text-muted-foreground">
              <div className="flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <p>
                  <strong className="text-foreground">Authentic Presence:</strong> Helps visitors
                  distinguish genuine creators and brands from impersonators or parody accounts.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-violet-primary mt-0.5 shrink-0" />
                <p>
                  <strong className="text-foreground">Integrity Notice:</strong> A verified badge
                  confirms identity authenticity only. It does not mean QRslice endorses this page,
                  its opinions, products, or external links.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <Button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl bg-violet-ink text-white font-bold text-xs"
            >
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
