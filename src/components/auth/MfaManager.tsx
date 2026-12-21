import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import QRCode from "qrcode";
import { toast } from "sonner";
import {
  ShieldCheck,
  ShieldAlert,
  Key,
  QrCode,
  Copy,
  Check,
  Loader2,
  Trash2,
  Smartphone,
  Lock,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from "@/components/ui/input-otp";

export interface MfaFactor {
  id: string;
  friendly_name?: string;
  factor_type: string;
  status: "verified" | "unverified";
  created_at: string;
  updated_at: string;
}

export function MfaSettingsSection() {
  const [factors, setFactors] = useState<MfaFactor[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [removingFactorId, setRemovingFactorId] = useState<string | null>(null);

  const fetchFactors = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) {
        // If MFA is not supported or throws an error, fallback gracefully
        console.warn("MFA listFactors warning:", error.message);
        setFactors([]);
      } else {
        // data.totp only contains verified factors; data.all also carries
        // unverified leftovers from cancelled enrolments, which we need to
        // see so they can be cleaned up before enrolling again.
        const all = (data?.all ?? data?.totp ?? []) as MfaFactor[];
        setFactors(all.filter((f) => f.factor_type === "totp"));
      }
    } catch (err: any) {
      console.warn("Error fetching MFA factors:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFactors();
  }, []);

  const verifiedFactors = factors.filter((f) => f.status === "verified");
  const isMfaActive = verifiedFactors.length > 0;

  const startEnrollment = async () => {
    try {
      setEnrolling(true);
      setVerifyCode("");
      // Clean up unverified factors left behind by cancelled or failed
      // enrolments. Without this, re-enrolling fails (duplicate friendly
      // name) or piles up dead factors on the account.
      const { data: existing } = await supabase.auth.mfa.listFactors();
      const stale = ((existing?.all ?? []) as MfaFactor[]).filter(
        (f) => f.factor_type === "totp" && f.status === "unverified",
      );
      for (const factor of stale) {
        await supabase.auth.mfa.unenroll({ factorId: factor.id });
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        // Unique per attempt: Supabase rejects a second factor with the
        // same friendly name, so a date-only name broke same-day retries.
        friendlyName: `QRslice Authenticator (${new Date().toLocaleString("en-IN")})`,
      });

      if (error) {
        toast.error(error.message || "Failed to start 2FA enrollment.");
        return;
      }

      if (data) {
        setFactorId(data.id);
        const secretCode = data.totp.secret;
        setSecret(secretCode);

        // Generate QR code data URL from totp.uri, falling back to the
        // qr_code Supabase returns (an SVG string, not always a data URL).
        const uri = data.totp.uri;
        let qrUrl: string | null = null;
        if (uri) {
          try {
            qrUrl = await QRCode.toDataURL(uri, {
              margin: 2,
              width: 240,
              color: { dark: "#1E1B4B", light: "#FFFFFF" },
            });
          } catch {
            qrUrl = null;
          }
        }
        if (!qrUrl && data.totp.qr_code) {
          const raw = data.totp.qr_code;
          qrUrl = raw.startsWith("data:")
            ? raw
            : `data:image/svg+xml;utf8,${encodeURIComponent(raw)}`;
        }
        setQrCodeDataUrl(qrUrl);
        setEnrollModalOpen(true);
      }
    } catch (err: any) {
      toast.error(err.message || "Could not initialize authenticator setup.");
    } finally {
      setEnrolling(false);
    }
  };

  const handleVerifyEnrollment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!factorId || verifyCode.length !== 6) {
      toast.error("Please enter the complete 6-digit code from your authenticator app.");
      return;
    }

    try {
      setVerifying(true);
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: verifyCode,
      });

      if (error) {
        setVerifyCode("");
        toast.error(
          "That code did not match. Wait for a fresh 6-digit code in your app and try again.",
        );
        return;
      }

      toast.success("Two-Factor Authentication (MFA) successfully enabled!");
      setEnrollModalOpen(false);
      setVerifyCode("");
      setFactorId(null);
      setSecret(null);
      setQrCodeDataUrl(null);
      await fetchFactors();
    } catch (err: any) {
      toast.error(err.message || "Verification failed. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  // Closing the enrolment dialog without verifying must remove the pending
  // unverified factor, otherwise it blocks the next enrolment attempt.
  const cancelEnrollment = async () => {
    const pendingId = factorId;
    setEnrollModalOpen(false);
    setVerifyCode("");
    setFactorId(null);
    setSecret(null);
    setQrCodeDataUrl(null);
    if (pendingId) {
      await supabase.auth.mfa.unenroll({ factorId: pendingId });
      await fetchFactors();
    }
  };

  const handleUnenroll = async (id: string) => {
    try {
      setRemovingFactorId(id);
      const { error } = await supabase.auth.mfa.unenroll({
        factorId: id,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        toast.error(
          msg.includes("aal2") || msg.includes("assurance")
            ? "Sign out and sign in again with your authenticator code first, then remove it."
            : error.message || "Failed to disable authenticator.",
        );
        return;
      }

      toast.success("Authenticator removed.");
      await fetchFactors();
    } catch (err: any) {
      toast.error(err.message || "Could not disable authenticator.");
    } finally {
      setRemovingFactorId(null);
    }
  };

  const copySecret = () => {
    if (!secret) return;
    navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    toast.success("Secret key copied to clipboard");
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5 md:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`p-2.5 rounded-xl border ${
                isMfaActive
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
                  : "border-amber-500/20 bg-amber-500/10 text-amber-600"
              }`}
            >
              {isMfaActive ? <ShieldCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-foreground">
                  Two-Factor Authentication (MFA)
                </h3>
                <Badge
                  variant={isMfaActive ? "default" : "outline"}
                  className={`text-[10px] uppercase font-bold ${
                    isMfaActive
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white border-transparent"
                      : "text-muted-foreground border-border"
                  }`}
                >
                  {isMfaActive ? "Active & Enforced" : "Not Configured"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed max-w-xl">
                Add an extra layer of security to your creator account. When enabled, signing in
                will require a 6-digit TOTP code from an authenticator app (Google Authenticator,
                1Password, Authy).
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            {!isMfaActive ? (
              <Button
                onClick={startEnrollment}
                disabled={enrolling || loading}
                size="sm"
                className="gap-2 font-bold text-xs"
              >
                {enrolling ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Setting up...
                  </>
                ) : (
                  <>
                    <Smartphone className="h-3.5 w-3.5" />
                    Enable 2FA Authenticator
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={startEnrollment}
                disabled={enrolling || loading}
                size="sm"
                variant="outline"
                className="gap-2 font-bold text-xs"
              >
                <Key className="h-3.5 w-3.5" />
                Add Another Device
              </Button>
            )}
          </div>
        </div>

        {/* Factors List */}
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading security factors...
          </div>
        ) : verifiedFactors.length > 0 ? (
          <div className="divide-y divide-border rounded-xl border border-border mt-3">
            {verifiedFactors.map((factor) => (
              <div
                key={factor.id}
                className="p-3.5 flex items-center justify-between gap-3 text-xs bg-pale/30"
              >
                <div className="flex items-center gap-2.5">
                  <Smartphone className="h-4 w-4 text-primary" />
                  <div>
                    <span className="font-semibold text-foreground">
                      {factor.friendly_name || "Authenticator App (TOTP)"}
                    </span>
                    <p className="text-[10px] text-muted-foreground">
                      Added on {new Date(factor.created_at).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleUnenroll(factor.id)}
                  disabled={removingFactorId === factor.id}
                  className="min-h-11 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 gap-1.5"
                >
                  {removingFactorId === factor.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Remove
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Enrollment Dialog */}
      <Dialog
        open={enrollModalOpen}
        onOpenChange={(open) => {
          if (!open && !verifying) void cancelEnrollment();
        }}
      >
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Set Up Authenticator App
            </DialogTitle>
            <DialogDescription className="text-xs">
              Scan this QR code with Google Authenticator, 1Password, Authy, or Microsoft
              Authenticator.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* QR Code Container */}
            <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-border bg-white shadow-sm">
              {qrCodeDataUrl ? (
                <img
                  src={qrCodeDataUrl}
                  alt="2FA TOTP QR Code"
                  className="h-48 w-48 rounded-lg object-contain"
                />
              ) : (
                <div className="h-48 w-48 flex items-center justify-center text-xs text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              )}
              <span className="text-[11px] text-slate-500 mt-2 font-medium">
                Scan with your phone's camera or auth app
              </span>
            </div>

            {/* Secret key fallback */}
            {secret && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Can't scan? Enter this key manually:
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={secret}
                    className="font-mono text-xs tracking-wider bg-pale/50 select-all"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={copySecret}
                    className="min-h-11 shrink-0"
                  >
                    {copiedSecret ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Verification OTP Input */}
            <div className="space-y-2 pt-2 border-t border-border">
              <label className="text-xs font-bold text-foreground block">
                Enter 6-Digit Code from App
              </label>
              <div className="flex justify-center py-1">
                <InputOTP
                  maxLength={6}
                  value={verifyCode}
                  onChange={(val) => setVerifyCode(val)}
                  disabled={verifying}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                  </InputOTPGroup>
                  <InputOTPSeparator />
                  <InputOTPGroup>
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <p className="text-[11px] text-muted-foreground text-center">
                Enter the rotating 6 digits shown in your authenticator app to complete pairing.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void cancelEnrollment()}
              disabled={verifying}
              className="text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => handleVerifyEnrollment()}
              disabled={verifying || verifyCode.length !== 6}
              className="text-xs font-bold gap-1.5"
            >
              {verifying ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Verifying Code...
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Activate 2FA
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export interface MfaChallengeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  factorId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function MfaChallengeDialog({
  open,
  onOpenChange,
  factorId,
  onSuccess,
  onCancel,
}: MfaChallengeDialogProps) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fresh state every time the challenge is shown again.
  useEffect(() => {
    if (open) {
      setCode("");
      setBusy(false);
      setError(null);
    }
  }, [open]);

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (code.length !== 6) {
      setError("Please enter the complete 6-digit code.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code,
      });

      if (verifyErr) {
        setCode("");
        setError("That code did not match. Wait for a fresh code in your app and try again.");
        setBusy(false);
        return;
      }

      onSuccess();
    } catch (err: any) {
      setCode("");
      setError(err.message || "Verification failed. Please try again.");
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Closing via X / Esc / backdrop must behave like Cancel (sign
        // out), never leave a half-authenticated AAL1 session behind.
        if (!next && !busy) onCancel();
        else if (next) onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <div className="mx-auto p-3 rounded-2xl bg-primary/10 text-primary w-fit mb-2">
            <Lock className="h-6 w-6" />
          </div>
          <DialogTitle className="text-center text-lg font-bold">
            Two-Factor Authentication Required
          </DialogTitle>
          <DialogDescription className="text-center text-xs">
            Enter the 6-digit verification code from your authenticator app to complete sign-in.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3">
          {error && (
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-center py-2">
            <InputOTP
              maxLength={6}
              value={code}
              onChange={(val) => {
                setCode(val);
                if (error) setError(null);
              }}
              disabled={busy}
              autoFocus
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
              </InputOTPGroup>
              <InputOTPSeparator />
              <InputOTPGroup>
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={busy}
            className="text-xs font-semibold"
          >
            Cancel & Sign Out
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => handleVerify()}
            disabled={busy || code.length !== 6}
            className="text-xs font-bold gap-1.5"
          >
            {busy ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Verifying...
              </>
            ) : (
              "Confirm & Sign In"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
