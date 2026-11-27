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
        title="Check your inbox"
        subtitle={`If an account exists for ${email}, a reset link is on its way.`}
      >
        <Link to="/sign-in" className="font-semibold text-primary">
          Back to sign in
        </Link>
      </AuthShell>
    );
  return (
    <AuthShell title="Forgot password?" subtitle="We'll email you a link to set a new one.">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!isValidEmail(email)) {
            setError("Enter a valid email.");
            return;
          }
          setBusy(true);
          const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: `${window.location.origin}/reset-password`,
          });
          setBusy(false);
          if (error) {
            setError("Something went wrong, try again");
            return;
          }
          setSent(true);
        }}
      >
        <Field label="Email" htmlFor="email" error={error}>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Button className="w-full" disabled={busy}>
          Send reset link
        </Button>
      </form>
    </AuthShell>
  );
}
