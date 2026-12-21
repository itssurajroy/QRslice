import { HOSTED_TYPES, HOSTED_TYPE_META, type HostedType } from "@/lib/hosted";
import {
  QR_DESTINATION_KINDS,
  QR_DESTINATION_META,
  type QrDestinationInput,
  type QrDestinationKind,
} from "@/lib/qr-assignments";

export const qrInputCls =
  "h-11 w-full rounded-xl border border-[#DDD6FE] bg-white px-3 text-sm font-semibold text-[#17142B] placeholder:font-medium placeholder:text-[#8A84A6] transition hover:border-[#C9BFFB] focus-visible:border-[#5738F5] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/20";
export const qrLabelCls = "block text-sm font-extrabold text-[#17142B]";
export const qrHintCls = "mt-1.5 text-xs font-medium leading-relaxed text-[#6B6584]";

/**
 * Destination picker shared by the admin assign tool, the buyer claim
 * page and the owner dashboard, so every surface offers the same
 * destination kinds and the server validates them the same way.
 */
export function QrDestinationForm({
  value,
  onChange,
  usernameHint,
  idPrefix = "qr-destination",
}: {
  value: QrDestinationInput;
  onChange: (next: QrDestinationInput) => void;
  usernameHint?: string;
  idPrefix?: string;
}) {
  const set = (patch: Partial<QrDestinationInput>) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={`${idPrefix}-kind`} className={qrLabelCls}>
          Destination type
        </label>
        <select
          id={`${idPrefix}-kind`}
          value={value.kind}
          onChange={(e) => set({ kind: e.target.value as QrDestinationKind })}
          className={`${qrInputCls} mt-2`}
        >
          {QR_DESTINATION_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {QR_DESTINATION_META[kind].label}
            </option>
          ))}
        </select>
      </div>

      {(value.kind === "hosted" || value.kind === "profile") && (
        <div>
          <label htmlFor={`${idPrefix}-username`} className={qrLabelCls}>
            QRslice username
          </label>
          <input
            id={`${idPrefix}-username`}
            value={value.username ?? ""}
            onChange={(e) => set({ username: e.target.value })}
            placeholder="yourshop"
            autoComplete="off"
            className={`${qrInputCls} mt-2`}
          />
          <p className={qrHintCls}>
            {usernameHint ?? "The shop's QRslice username. The page must exist and be published."}
          </p>
        </div>
      )}

      {value.kind === "hosted" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${idPrefix}-hosted-type`} className={qrLabelCls}>
              Hosted page
            </label>
            <select
              id={`${idPrefix}-hosted-type`}
              value={value.hostedType ?? "menu"}
              onChange={(e) => set({ hostedType: e.target.value as HostedType })}
              className={`${qrInputCls} mt-2`}
            >
              {HOSTED_TYPES.map((type) => (
                <option key={type} value={type}>
                  {HOSTED_TYPE_META[type].label} (/{type})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${idPrefix}-hosted-slug`} className={qrLabelCls}>
              Extra page slug (optional)
            </label>
            <input
              id={`${idPrefix}-hosted-slug`}
              value={value.hostedSlug ?? ""}
              onChange={(e) => set({ hostedSlug: e.target.value })}
              placeholder="Leave blank for the main page"
              autoComplete="off"
              className={`${qrInputCls} mt-2`}
            />
          </div>
        </div>
      )}

      {(value.kind === "external" || value.kind === "review") && (
        <div>
          <label htmlFor={`${idPrefix}-url`} className={qrLabelCls}>
            {value.kind === "review" ? "Google review link" : "Destination link"}
          </label>
          <input
            id={`${idPrefix}-url`}
            value={value.url ?? ""}
            onChange={(e) => set({ url: e.target.value })}
            placeholder={
              value.kind === "review"
                ? "https://g.page/r/your-shop/review"
                : "https://yourshop.example/menu"
            }
            inputMode="url"
            autoComplete="off"
            className={`${qrInputCls} mt-2`}
          />
          <p className={qrHintCls}>
            {value.kind === "review"
              ? "Use the review link from the shop's Google Business Profile."
              : "Public https links only. You can change this any time without reprinting."}
          </p>
        </div>
      )}

      {value.kind === "instagram" && (
        <div>
          <label htmlFor={`${idPrefix}-instagram`} className={qrLabelCls}>
            Instagram handle
          </label>
          <input
            id={`${idPrefix}-instagram`}
            value={value.url ?? ""}
            onChange={(e) => set({ url: e.target.value })}
            placeholder="@yourshop"
            autoComplete="off"
            className={`${qrInputCls} mt-2`}
          />
        </div>
      )}

      {value.kind === "upi" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${idPrefix}-upi-id`} className={qrLabelCls}>
              UPI ID
            </label>
            <input
              id={`${idPrefix}-upi-id`}
              value={value.upiId ?? ""}
              onChange={(e) => set({ upiId: e.target.value })}
              placeholder="shopname@okhdfcbank"
              autoComplete="off"
              className={`${qrInputCls} mt-2`}
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-payee`} className={qrLabelCls}>
              Payee name
            </label>
            <input
              id={`${idPrefix}-payee`}
              value={value.payeeName ?? ""}
              onChange={(e) => set({ payeeName: e.target.value })}
              placeholder="Shop name shown in the UPI app"
              autoComplete="off"
              className={`${qrInputCls} mt-2`}
            />
          </div>
          <p className={`${qrHintCls} sm:col-span-2`}>
            Scans open the customer's UPI app with this ID filled in. Money goes straight to the
            shop, 0% fee.
          </p>
        </div>
      )}
    </div>
  );
}
