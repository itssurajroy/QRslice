import { createFileRoute, redirect } from "@tanstack/react-router";
import { resolveDynamicQr, isSafeQrDestination } from "@/lib/qr.functions";
import { QrFallbackView } from "@/components/states/QrFallbackView";
import { ErrorView, QrCodePending } from "@/components/states/StateViews";

export const Route = createFileRoute("/s/$code")({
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
    meta: [{ title: "Short Link | QRslice" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  pendingComponent: QrCodePending,
  errorComponent: (props) => <ErrorView {...props} />,
  component: ShortLinkPage,
});

function ShortLinkPage() {
  const { qr, code } = Route.useLoaderData();
  return <QrFallbackView qr={qr} code={code} routePrefix="s" />;
}
