import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell, Field, PasswordInput, PasswordStrengthMeter } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong, unique password for your QRslice creator account."
    >
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (pw.length < 8) {
            setError("Use at least 8 characters.");
            return;
          }
          setBusy(true);
          const { error } = await supabase.auth.updateUser({ password: pw });
          setBusy(false);
          if (error) {
            setError("This link has expired or the password is too weak. Request a new link.");
            return;
          }
          toast("Password updated");
          nav({ to: "/dashboard" });
        }}
      >
        <Field label="New password" htmlFor="pw" error={error}>
          <PasswordInput
            id="pw"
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
        <Button className="w-full" disabled={busy}>
          {busy ? "Saving password..." : "Save password"}
        </Button>
      </form>
    </AuthShell>
  );
}
