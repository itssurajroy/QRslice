import { useEffect, useState } from "react";
import { createFileRoute, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { DashboardPending } from "@/components/dashboard/DashboardPending";
import { MfaChallengeDialog } from "@/components/auth/MfaManager";

// This gate renders before the child route, so its loading label must
// match the destination: the moderator and admin consoles are not the
// user dashboard.
function AuthenticatedPending() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const label = pathname.startsWith("/moderator")
    ? "Loading moderator console"
    : pathname.startsWith("/admin")
      ? "Loading admin console"
      : "Loading your dashboard";
  return <DashboardPending label={label} />;
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  pendingComponent: AuthenticatedPending,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    return { user: data.user ?? null };
  },
  component: AuthenticatedGate,
});

function AuthenticatedGate() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (location) => location.pathname });
  const [hydrated, setHydrated] = useState(false);
  const [mfaState, setMfaState] = useState<"checking" | "ok" | "required">("checking");
  const [factorId, setFactorId] = useState<string | null>(null);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && !user) {
      // Preserve the intended destination so sign-in returns the user to
      // the page they asked for (sign-in validates the redirect target).
      void navigate({
        to: "/sign-in",
        search: { redirect: pathname } as never,
        replace: true,
      });
    }
  }, [hydrated, user, navigate, pathname]);

  // Enforce 2FA challenge on session restore, Google OAuth, and direct URL visits
  // whenever a user has a verified TOTP factor (nextLevel === "aal2") but is still at aal1.
  useEffect(() => {
    if (!hydrated || !user) return;
    let active = true;
    void (async () => {
      try {
        const aalRes = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (!active) return;
        if (aalRes.data?.currentLevel === "aal1" && aalRes.data?.nextLevel === "aal2") {
          const factorsRes = await supabase.auth.mfa.listFactors();
          if (!active) return;
          const verified = factorsRes.data?.totp?.find((f) => f.status === "verified");
          if (verified?.id) {
            setFactorId(verified.id);
            setMfaState("required");
            return;
          }
          // Fail closed: sign out if AAL2 is required but no verified factor can be loaded.
          await supabase.auth.signOut();
          void navigate({ to: "/sign-in", replace: true });
          return;
        }
        setMfaState("ok");
      } catch {
        if (!active) return;
        setMfaState("ok");
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrated, user, navigate]);

  const handleMfaSuccess = async () => {
    await supabase.auth.refreshSession();
    setFactorId(null);
    setMfaState("ok");
  };

  const handleMfaCancel = async () => {
    setFactorId(null);
    setMfaState("checking");
    await supabase.auth.signOut();
    void navigate({ to: "/sign-in", replace: true });
  };

  if (!hydrated || !user || mfaState === "checking") {
    return <AuthenticatedPending />;
  }

  if (mfaState === "required" && factorId) {
    return (
      <div className="min-h-screen bg-[#F4F1FF]">
        <MfaChallengeDialog
          open={true}
          onOpenChange={(open) => {
            if (!open) void handleMfaCancel();
          }}
          factorId={factorId}
          onSuccess={() => void handleMfaSuccess()}
          onCancel={() => void handleMfaCancel()}
        />
      </div>
    );
  }

  return <Outlet />;
}
