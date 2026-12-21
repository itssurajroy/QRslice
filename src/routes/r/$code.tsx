import { createFileRoute, redirect } from "@tanstack/react-router";
import { resolveDynamicQr, isSafeQrDestination } from "@/lib/qr.functions";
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
  return <QrFallbackView qr={qr} code={code} />;
}
