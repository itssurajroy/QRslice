import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ArrowRight, CheckCircle2, Clock3, PauseCircle, QrCode, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { ErrorView, QrCodePending } from "@/components/states/StateViews";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  QrDestinationForm,
  qrHintCls,
  qrInputCls,
  qrLabelCls,
} from "@/components/qr/QrDestinationForm";
import { myProfileQuery } from "@/lib/dashboard";
import { supabase } from "@/integrations/supabase/client";
import {
  QR_PRODUCT_META,
  isSafeQrAssignmentDestination,
  qrCodeDisplay,
  type QrDestinationInput,
} from "@/lib/qr-assignments";
import {
  claimQrAssignment,
  resolveQrAssignment,
  type QrResolveResult,
} from "@/lib/qr-assignments.functions";

// Public redirect for assignable printed QRs: qrslice.com/q/{code}.
// The destination is whatever the admin or the claiming buyer set on
// the server; there is no user-supplied redirect parameter, and the
// target is re-validated (public https or UPI only) before redirecting.
export const Route = createFileRoute("/q/$code")({
  loader: async ({ params }) => {
    const result = await resolveQrAssignment({ data: { code: params.code } });
    if (
      result.state === "active" &&
      result.destinationUrl &&
      isSafeQrAssignmentDestination(result.destinationUrl)
    ) {
      throw redirect({
        href: result.destinationUrl,
        statusCode: 302,
        headers: {
          "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
          Pragma: "no-cache",
        },
      });
    }
    return { result };
  },
  headers: () => ({
    "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
    Pragma: "no-cache",
  }),
  head: () => ({
    meta: [{ title: "QR Code | QRslice" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  pendingComponent: QrCodePending,
  errorComponent: (props) => <ErrorView {...props} />,
  component: QrCodePage,
});

function QrCodePage() {
  const { result } = Route.useLoaderData();
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1FF] font-sans text-[#17142B]">
      <header className="border-b border-[#E4DEFF] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
          <Logo />
          <Button asChild variant="outline" size="sm" className="rounded-xl text-xs font-bold">
            <a href="/sign-in">Sign in</a>
          </Button>
        </div>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 items-start justify-center p-4 sm:p-6"
      >
        <div className="w-full max-w-xl rounded-3xl border border-[#E4DEFF] bg-white p-6 shadow-xl shadow-[#5738F5]/5 sm:p-10">
          <div className="inline-flex max-w-full items-center gap-1.5 break-all rounded-full bg-[#EEEAFE] px-3 py-1 font-mono text-xs font-bold text-[#4328D9]">
            <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {qrCodeDisplay(result.code)}
          </div>
          <QrStateBody result={result} />
        </div>
      </main>
      <footer className="border-t border-[#E4DEFF] py-6 text-center text-xs font-medium text-[#6B6584]">
        QRslice printed QR codes can be repointed any time, no reprint needed.
      </footer>
    </div>
  );
}

function QrStateBody({ result }: { result: QrResolveResult }) {
  const meta = result.productType ? QR_PRODUCT_META[result.productType] : null;
  switch (result.state) {
    case "claimable":
      return <ClaimForm result={result} />;
    case "paused":
      return (
        <StateMessage
          icon={<PauseCircle className="h-10 w-10 text-amber-600" aria-hidden />}
          title="This QR code is paused"
          body="The shop has temporarily paused this code. Please ask them for help, or try scanning again later."
        />
      );
    case "assigned-pending":
      return (
        <StateMessage
          icon={<Clock3 className="h-10 w-10 text-[#5738F5]" aria-hidden />}
          title="Almost ready"
          body="This code is set up and will go live shortly. Please try scanning again in a little while."
        />
      );
    case "not-activated":
      return (
        <StateMessage
          icon={<QrCode className="h-10 w-10 text-[#5738F5]" aria-hidden />}
          title="This code is not activated yet"
          body={`This ${meta ? meta.label.toLowerCase() : "printed"} code is still in stock. If you bought it, ask the seller to mark it as sold, then scan again to claim it with the PIN on the back label.`}
          showClaimCta
        />
      );
    case "setup-required":
      return (
        <StateMessage
          icon={<Clock3 className="h-10 w-10 text-[#5738F5]" aria-hidden />}
          title="Coming soon"
          body="Printed QR codes are being set up. Please try again later."
        />
      );
    default:
      return (
        <StateMessage
          icon={<QrCode className="h-10 w-10 text-[#5738F5]" aria-hidden />}
          title="QR code not found"
          body="This code does not exist or was typed incorrectly. Check the code under the QR and try again, or create your own QRslice page below."
          showClaimCta
        />
      );
  }
}

function StateMessage({
  icon,
  title,
  body,
  showClaimCta = false,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  showClaimCta?: boolean;
}) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-6 mt-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#EEEAFE] ring-8 ring-[#EEEAFE]/50">
        {icon}
      </div>
      <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-3 text-sm font-medium leading-relaxed text-[#4B4566]">{body}</p>
      {showClaimCta && (
        <div className="mt-8 flex flex-col gap-3">
          <Button
            asChild
            size="lg"
            className="w-full gap-2 rounded-2xl bg-[#5738F5] py-6 font-extrabold text-white shadow-md shadow-[#5738F5]/25 transition hover:bg-[#4328D9]"
          >
            <a href="/sign-up?ref=qr_code">
              Create your free QRslice page
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="w-full rounded-2xl text-xs font-bold"
          >
            <a href="/">Explore QRslice</a>
          </Button>
        </div>
      )}
    </div>
  );
}

function ClaimForm({ result }: { result: QrResolveResult }) {
  const meta = result.productType ? QR_PRODUCT_META[result.productType] : null;
  const sessionQuery = useQuery({
    queryKey: ["claim-session"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
  });
  const profileQuery = useQuery({
    ...myProfileQuery,
    enabled: Boolean(sessionQuery.data),
  });
  const profile = profileQuery.data ?? null;

  const [pin, setPin] = useState("");
  const [destination, setDestination] = useState<QrDestinationInput>({
    kind: meta?.defaultDestination ?? "hosted",
    hostedType: meta?.defaultHostedType ?? "menu",
    username: "",
  });
  const [done, setDone] = useState<string | null>(null);

  const claim = useMutation({
    mutationFn: () => {
      if (!profile) throw new Error("Sign in and choose your profile first.");
      return claimQrAssignment({
        data: {
          code: result.code,
          pin,
          profileId: profile.id,
          destination: {
            ...destination,
            username: destination.username || profile.username,
          },
        },
      });
    },
    onSuccess: (res) => {
      setDone(res.message);
      toast.success(res.message);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Claim failed."),
  });

  if (done) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-6 mt-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-100 ring-8 ring-emerald-50">
          <CheckCircle2 className="h-10 w-10 text-emerald-700" aria-hidden />
        </div>
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Your standee is live</h1>
        <p className="mt-3 text-sm font-medium leading-relaxed text-[#4B4566]">{done}</p>
        <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">
          Scan it once to test. You can change where it points any time from Dashboard &gt; Dynamic
          QR, without reprinting.
        </p>
        <Button
          asChild
          size="lg"
          className="mt-8 w-full gap-2 rounded-2xl bg-[#5738F5] py-6 font-extrabold text-white transition hover:bg-[#4328D9]"
        >
          <a href="/dashboard/dynamic-qr">
            Manage my QR codes
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mt-6 flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EEEAFE] text-[#5738F5]">
          <ShieldCheck className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-black tracking-tight">
            Set up your {meta ? meta.label.toLowerCase() : "printed"} QR
          </h1>
          <p className="mt-1 text-sm font-medium leading-relaxed text-[#4B4566]">
            You bought this printed code. Claim it with the 6-digit PIN on the back label, choose
            where scans should go, and it goes live instantly. Change the destination any time
            later, no reprint.
          </p>
        </div>
      </div>

      {sessionQuery.isLoading || (sessionQuery.data && profileQuery.isLoading) ? (
        <div className="mt-8 space-y-3">
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
          <Skeleton className="h-32" />
        </div>
      ) : !sessionQuery.data ? (
        <div className="mt-8 flex flex-col gap-3">
          <Button
            asChild
            size="lg"
            className="w-full gap-2 rounded-2xl bg-[#5738F5] py-6 font-extrabold text-white shadow-md shadow-[#5738F5]/25 transition hover:bg-[#4328D9]"
          >
            <a href={`/sign-up?ref=qr_claim&code=${result.code}`}>
              Create a free account to claim
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="w-full rounded-2xl text-xs font-bold"
          >
            <a href={`/sign-in?ref=qr_claim&code=${result.code}`}>I already have an account</a>
          </Button>
          <p className={qrHintCls}>
            After signing in, scan the code again to finish claiming it. Keep your PIN private:
            anyone with the code and PIN could claim it first.
          </p>
        </div>
      ) : !profile ? (
        <div className="mt-8">
          <p className="text-sm font-medium leading-relaxed text-[#4B4566]">
            You are signed in, but your QRslice username is not set up yet. Finish that first, then
            scan this code again to claim it.
          </p>
          <Button
            asChild
            size="lg"
            className="mt-5 w-full gap-2 rounded-2xl bg-[#5738F5] py-6 font-extrabold text-white transition hover:bg-[#4328D9]"
          >
            <a href="/dashboard">
              Set up my username
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </Button>
        </div>
      ) : (
        <form
          className="mt-8 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            claim.mutate();
          }}
        >
          <div>
            <label htmlFor="claim-pin" className={qrLabelCls}>
              Claim PIN (back label)
            </label>
            <input
              id="claim-pin"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit PIN"
              inputMode="numeric"
              autoComplete="one-time-code"
              className={`${qrInputCls} mt-2 text-center font-mono text-lg tracking-[0.35em]`}
            />
            <p className={qrHintCls}>
              Claiming as @{profile.username}. The PIN works once, then it is gone.
            </p>
          </div>
          <QrDestinationForm
            value={{ ...destination, username: destination.username || profile.username }}
            onChange={setDestination}
            usernameHint={`Your username is @${profile.username}. Hosted pages must be published first (Dashboard > Hosted pages).`}
            idPrefix="claim-destination"
          />
          <Button
            type="submit"
            size="lg"
            disabled={claim.isPending || pin.length !== 6}
            className="w-full gap-2 rounded-2xl bg-[#5738F5] py-6 font-extrabold text-white shadow-md shadow-[#5738F5]/25 transition hover:bg-[#4328D9] disabled:opacity-60"
          >
            {claim.isPending ? "Claiming…" : "Claim and go live"}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>
        </form>
      )}
    </div>
  );
}
