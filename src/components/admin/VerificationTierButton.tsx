import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { setVerificationTierAdminFn } from "@/lib/social.functions";

interface VerificationTierButtonProps {
  profileId: string;
  username: string;
  currentTier?: "none" | "blue" | "gold" | string | null;
  onUpdated?: (tier: "none" | "blue" | "gold") => void;
}

export function VerificationTierButton({
  profileId,
  username,
  currentTier = "none",
  onUpdated,
}: VerificationTierButtonProps) {
  const initialTier: "none" | "blue" | "gold" =
    currentTier === "gold" || currentTier === "blue" ? currentTier : "none";
  const [open, setOpen] = useState(false);
  const [tier, setTier] = useState<"none" | "blue" | "gold">(initialTier);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const setTierFn = useServerFn(setVerificationTierAdminFn);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      const res = await setTierFn({
        data: { profileId, tier, reason: reason.trim() || undefined },
      });
      toast.success(`Updated @${username} verification tier to ${res.tier}.`);
      setOpen(false);
      onUpdated?.(res.tier);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update verification tier.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-8 gap-1.5 text-xs font-semibold"
      >
        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
        Tick
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm rounded-2xl p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Verification tick for @{username}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-3 gap-2">
              {(["none", "blue", "gold"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTier(option)}
                  className={`min-h-[40px] rounded-xl border text-xs font-bold capitalize transition ${
                    tier === option
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-muted"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason (e.g. Founder of QRslice)"
              maxLength={240}
              className="w-full min-h-[40px] rounded-xl border border-border bg-background px-3 text-xs outline-none focus:ring-2 focus:ring-primary"
            />
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="button" size="sm" disabled={busy} onClick={handleConfirm}>
                {busy ? "Saving..." : "Confirm"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
