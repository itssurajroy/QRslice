import { createFileRoute, redirect } from "@tanstack/react-router";
import { resolveDynamicQr } from "@/lib/qr.functions";
import { isSafeUrl } from "@/lib/validation";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { QrCode, AlertTriangle, ArrowRight, ShieldAlert, Sparkles } from "lucide-react";

export const Route = createFileRoute("/r/$code")({
  loader: async ({ params }) => {
    const code = params.code;
    const res = await resolveDynamicQr({ data: { code } });
    if (res?.found && res.isActive && res.destinationUrl && isSafeUrl(res.destinationUrl)) {
      throw redirect({
        href: res.destinationUrl.trim(),
        statusCode: 302,
        headers: {
          "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
          Pragma: "no-cache",
        },
      });
    }
    return { qr: res, code };
  },
  headers: () => ({
    "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
    Pragma: "no-cache",
  }),
  head: () => ({
    meta: [
      { title: "QR Code Unavailable | QRslice" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: QrUnavailablePage,
});

function QrUnavailablePage() {
  const { qr, code } = Route.useLoaderData();
  return <QrFallbackView qr={qr} code={code} />;
}

export function QrFallbackView({
  qr,
  code,
  routePrefix = "r",
}: {
  qr?: { found: boolean; isActive: boolean; destinationUrl?: string | null } | null;
  code: string;
  routePrefix?: "r" | "s";
}) {
  const isPaused = qr?.found && !qr.isActive;

  return (
    <div className="flex min-h-screen flex-col bg-pale font-sans text-foreground">
      {/* Top Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <Logo />
          <Button asChild variant="outline" size="sm" className="rounded-xl text-xs font-bold">
            <a href="/sign-in">Sign In</a>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 items-center justify-center p-4 sm:p-6"
      >
        <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 text-center shadow-xl shadow-primary/5 sm:p-10">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-lavender/60 text-primary ring-8 ring-lavender/30">
            {isPaused ? (
              <ShieldAlert
                className="h-10 w-10 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle className="h-10 w-10 text-destructive" aria-hidden="true" />
            )}
          </div>

          <div className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-mono font-medium text-muted-foreground mb-4 break-all">
            <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              qrslice.com/{routePrefix}/{code}
            </span>
          </div>

          <h1 className="text-2xl font-black text-violet-ink sm:text-3xl">
            {isPaused ? "This QR Code is Currently Paused" : "QR Code Unavailable"}
          </h1>

          <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
            {isPaused
              ? "The creator of this QR code has temporarily paused redirection. Please try scanning again later."
              : "The QR code you scanned does not exist, has expired, or may have been deleted by its owner."}
          </p>

          <div className="mt-8 flex flex-col gap-3">
            <Button
              asChild
              size="lg"
              className="w-full gap-2 rounded-2xl py-6 font-bold shadow-md shadow-primary/25"
            >
              <a href="/sign-up?ref=qr_fallback">
                <Sparkles className="h-4 w-4" />
                Claim Your Username & Build a QR Page
                <ArrowRight className="h-4 w-4" />
              </a>
            </Button>

            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full rounded-2xl text-xs font-semibold"
            >
              <a href="/">Explore QRslice Platform</a>
            </Button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        <p>
          © {new Date().getFullYear()} QRslice — High-converting dynamic QR codes and creator tools.
        </p>
      </footer>
    </div>
  );
}
