import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell, Field, PasswordInput, PasswordStrengthMeter } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
      { title: "Set a new password | QRslice" },
      { name: "description", content: "Choose a new password for your QRslice account." },
      { property: "og:title", content: "Set a new password | QRslice" },
      { property: "og:description", content: "Choose a new password for your QRslice account." },
    ],
  }),
  component: Reset,
});

export function Reset() {
  const nav = useNavigate();
  const [pw, setPw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The recovery link signs the user in with a short-lived session. With
  // no session this page cannot change any password, so say so up front
  // instead of failing only after submit.
  const [sessionState, setSessionState] = useState<"checking" | "ready" | "missing">("checking");

  useEffect(() => {
    let active = true;
    const check = () => {
      void supabase.auth.getSession().then(({ data }) => {
        if (active) setSessionState(data.session ? "ready" : "missing");
      });
    };
    check();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") check();
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  if (sessionState !== "ready") {
    return (
      <AuthShell
        mode="centered"
        title={sessionState === "checking" ? "Checking your link" : "This link has expired"}
        subtitle={
          sessionState === "checking"
            ? "One moment while we verify your password reset link."
            : "Password reset links expire quickly and can be used once. Request a new link and open it from your inbox."
        }
      >
        {sessionState === "missing" && (
          <Link
            to="/forgot-password"
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#5738F5] px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 focus-visible:ring-offset-2"
          >
            Request a new reset link
          </Link>
        )}
      </AuthShell>
    );
  }

  return (
    <AuthShell
      mode="centered"
      title="Set a new password"
      subtitle="Choose a strong, unique password for your QRslice creator account."
    >
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (pw.length < 8) {
            setError("Use at least 8 characters.");
            return;
          }
          setBusy(true);
          setError(null);
          try {
            const { error } = await supabase.auth.updateUser({ password: pw });
            if (error) {
              setError(
                "This link has expired or the password is too weak. Request a new link below.",
              );
              return;
            }
            toast("Password updated");
            await nav({ to: "/dashboard" });
          } catch {
            setError(
              "Something went wrong. Check your connection and try again, or request a new link below.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="New password" htmlFor="pw" error={error} errorId="pw-error">
          <PasswordInput
            id="pw"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "pw-error" : undefined}
            value={pw}
            onChange={(e) => {
              setPw(e.target.value);
              if (error) setError(null);
            }}
            autoComplete="new-password"
            placeholder="At least 8 characters..."
            disabled={busy}
          />
          <PasswordStrengthMeter password={pw} />
        </Field>
        <Button
          type="submit"
          aria-busy={busy}
          className="h-12 w-full cursor-pointer rounded-full bg-[#5738F5] text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 focus-visible:ring-offset-2 disabled:opacity-60"
          disabled={busy}
        >
          {busy ? "Saving password..." : "Save password"}
        </Button>
        <p className="text-center text-sm text-[#52525B]">
          Link expired?{" "}
          <Link
            to="/forgot-password"
            className="rounded px-1 py-1 font-bold text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            Request a new reset link
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
