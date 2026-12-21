import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell, Field } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isValidEmail } from "@/lib/validation";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
      { title: "Reset your password | QRslice" },
      { name: "description", content: "Get a link to reset your QRslice password." },
      { property: "og:title", content: "Reset your password | QRslice" },
      { property: "og:description", content: "Get a link to reset your QRslice password." },
    ],
  }),
  component: Forgot,
});

function Forgot() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (sent)
    return (
      <AuthShell
        mode="centered"
        title="Check your inbox"
        subtitle={`If an account exists for ${email}, a reset link is on its way.`}
      >
        <Link
          to="/sign-in"
          className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#5738F5] px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 focus-visible:ring-offset-2"
        >
          Back to sign in
        </Link>
      </AuthShell>
    );
  return (
    <AuthShell
      mode="centered"
      title="Forgot password?"
      subtitle="We'll email you a link to set a new one."
    >
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!isValidEmail(email)) {
            setError("Enter a valid email.");
            return;
          }
          setBusy(true);
          setError(null);
          try {
            const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
              redirectTo: `${window.location.origin}/reset-password`,
            });
            if (error) {
              setError("Something went wrong. Check your connection and try again.");
              return;
            }
            setSent(true);
          } catch {
            setError("Something went wrong. Check your connection and try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Email address" htmlFor="email" error={error} errorId="email-error">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            disabled={busy}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "email-error" : undefined}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            className="h-12 rounded-full border-[#DDD3FF] bg-[#FBFAFF] px-5 text-sm text-[#17142B] placeholder:text-[#6B6780] transition-all focus-visible:border-[#5738F5] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
          />
        </Field>
        <Button
          type="submit"
          aria-busy={busy}
          className="h-12 w-full cursor-pointer rounded-full bg-[#5738F5] text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#4328D9] focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 focus-visible:ring-offset-2 disabled:opacity-60"
          disabled={busy}
        >
          {busy ? "Sending reset link..." : "Send reset link"}
        </Button>
      </form>
    </AuthShell>
  );
}
