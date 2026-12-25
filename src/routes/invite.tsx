import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Users } from "lucide-react";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { Button } from "@/components/ui/button";
import { acceptTeamInvite } from "@/lib/team-invites.functions";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/invite")({
  head: () =>
    buildPageHead({
      title: "Accept Team Invite | QRslice",
      description: "Accept your QRslice workspace team invitation.",
      path: "/invite",
    }),
  component: AcceptInvitePage,
});

function AcceptInvitePage() {
  const initialId =
    typeof window !== "undefined"
      ? (new URLSearchParams(window.location.search).get("id") ?? "")
      : "";
  const [inviteId, setInviteId] = useState(initialId);
  const [busy, setBusy] = useState(false);
  const [acceptedRole, setAcceptedRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteId.trim()) {
      setError("Enter a valid invitation ID.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await acceptTeamInvite({ data: { inviteId: inviteId.trim() } });
      setAcceptedRole(res.role);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not accept invite. Sign in with the invited email address and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground antialiased">
      <MarketingNav />
      <main id="main-content" className="container-app flex max-w-lg flex-col py-16">
        <div className="qs-card rounded-2xl border-2 border-[#17142B] bg-white p-6 shadow-[4px_4px_0_#5738F5] sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#17142B] bg-[#EEEAFE] text-[#5738F5]">
            <Users className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-[#17142B]">
            Accept Team Invitation
          </h1>
          <p className="mt-1 text-sm text-[#4B4566]">
            Sign in with the email address that was invited, then accept below.
          </p>

          {acceptedRole ? (
            <div className="mt-6 rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                Invite accepted ({acceptedRole})
              </p>
              <Link
                to="/dashboard/workspace"
                className="mt-3 inline-flex font-bold text-[#4328D9] underline"
              >
                Open Workspace →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleAccept} className="mt-6 space-y-4">
              <div>
                <label htmlFor="invite-id" className="text-xs font-bold uppercase text-[#4328D9]">
                  Invite ID
                </label>
                <input
                  id="invite-id"
                  type="text"
                  value={inviteId}
                  onChange={(e) => setInviteId(e.target.value)}
                  placeholder="Paste invite ID from link"
                  className="mt-1 min-h-11 w-full rounded-xl border-2 border-[#DDD3FF] bg-[#FBFAFF] px-3 text-sm"
                  required
                />
              </div>
              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                >
                  {error}
                </p>
              )}
              <Button
                type="submit"
                disabled={busy || !inviteId.trim()}
                className="min-h-11 w-full rounded-xl border-2 border-[#17142B] bg-[#5738F5] font-bold text-white shadow-[3px_3px_0_#17142B]"
              >
                {busy ? "Accepting…" : "Accept Invitation"}
              </Button>
            </form>
          )}
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
