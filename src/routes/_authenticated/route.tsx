import { useEffect, useState } from "react";
import { createFileRoute, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { DashboardPending } from "@/components/dashboard/DashboardPending";
import { MfaChallengeDialog } from "@/components/auth/MfaManager";
import { checkMfaChallengeRequired } from "@/lib/mfa-gate";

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
  // using the same shared checkMfaChallengeRequired helper as SignInForm.
  useEffect(() => {
    if (!hydrated || !user) return;
    let active = true;
    void (async () => {
      try {
        const mfaCheck = await checkMfaChallengeRequired(supabase.auth.mfa);
        if (!active) return;
        if (mfaCheck.status === "required") {
          setFactorId(mfaCheck.factorId);
          setMfaState("required");
          return;
        }
        if (mfaCheck.status === "error") {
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
