import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resolveDynamicQr, isSafeQrDestination } from "@/lib/qr.functions";
import { unlockProtectedQr } from "@/lib/qr-advanced.functions";
import { ErrorView, QrCodePending } from "@/components/states/StateViews";
import { QrFallbackView } from "@/components/states/QrFallbackView";

export { QrFallbackView };

export const Route = createFileRoute("/r/$code")({
  loader: async ({ params }) => {
    const code = params.code;
    const res = await resolveDynamicQr({ data: { code } });
    if (
      res?.found &&
      res.isActive &&
      res.destinationUrl &&
      isSafeQrDestination(res.destinationUrl)
    ) {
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
  pendingComponent: QrCodePending,
  errorComponent: (props) => <ErrorView {...props} />,
  component: QrUnavailablePage,
});

function QrUnavailablePage() {
  const { qr, code } = Route.useLoaderData();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const isPasswordProtected =
    (qr as { reason?: string } | null | undefined)?.reason === "password_required";

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const isMobile =
        typeof navigator !== "undefined" ? /Mobi|Android|iPhone/i.test(navigator.userAgent) : false;
      const res = await unlockProtectedQr({ data: { code, password, isMobile } });
      if (res.allowed) {
        window.location.assign(res.destinationUrl);
        return;
      }
      setErr(
        res.reason === "password_required"
          ? "Incorrect password. Please try again."
          : `This QR code cannot be opened (${res.reason}).`,
      );
    } catch {
      setErr("Could not verify password. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (isPasswordProtected) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F1FF] px-4 py-12">
        <div className="qs-card w-full max-w-md rounded-2xl border-2 border-[#17142B] bg-white p-6 text-center shadow-[4px_4px_0_#5738F5]">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#17142B] bg-[#EEEAFE] text-[#5738F5]">
            <Lock className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-black text-[#17142B]">Password protected QR</h1>
          <p className="mt-1 text-sm text-[#4B4566]">Enter the password to continue.</p>
          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              aria-label="QR password"
              className="min-h-11 w-full rounded-xl border-2 border-[#DDD3FF] bg-[#FBFAFF] px-3 text-sm"
              required
            />
            {err && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
              >
                {err}
              </p>
            )}
            <Button
              type="submit"
              disabled={busy || !password}
              className="min-h-11 w-full rounded-xl border-2 border-[#17142B] bg-[#5738F5] font-bold text-white shadow-[3px_3px_0_#17142B]"
            >
              {busy ? "Verifying…" : "Unlock link"}
            </Button>
          </form>
        </div>
      </main>
    );
  }

  return <QrFallbackView qr={qr} code={code} />;
}
