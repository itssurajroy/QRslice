import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Copy,
  Download,
  PauseCircle,
  PlayCircle,
  Printer,
  QrCode,
  Search,
  Trash2,
  Unlink,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StandeeDesigner } from "@/components/qr/StandeeDesigner";
import {
  QrDestinationForm,
  qrHintCls,
  qrInputCls,
  qrLabelCls,
} from "@/components/qr/QrDestinationForm";
import {
  QR_ASSIGNMENT_STATUSES,
  QR_PRINT_FORMATS,
  QR_PRINT_FORMAT_META,
  QR_PRODUCT_META,
  QR_PRODUCT_TYPES,
  QR_STATUS_META,
  qrCodeDisplay,
  qrCodeUrl,
  type QrAssignmentRow,
  type QrAssignmentStatus,
  type QrDestinationInput,
  type QrPrintFormat,
  type QrProductType,
} from "@/lib/qr-assignments";
import {
  assignQrDestination,
  generateQrAssignments,
  getQrAssignmentEvents,
  listQrAssignments,
  qrAssignmentAction,
  updateQrAssignment,
  type QrAssignmentAction,
} from "@/lib/qr-assignments.functions";
import {
  downloadPrintSheetPdf,
  downloadPrintSheetPng,
  printPrintSheet,
  type PrintSheetItem,
} from "@/lib/qr-print-sheet";

const STATUS_STYLES: Record<QrAssignmentStatus, string> = {
  generated: "bg-[#EEEAFE] text-[#4328D9]",
  printed: "bg-sky-100 text-sky-800",
  sold: "bg-amber-100 text-amber-800",
  assigned: "bg-violet-100 text-violet-800",
  active: "bg-emerald-100 text-emerald-800",
  paused: "bg-rose-100 text-rose-800",
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatInr(value: number | null): string {
  if (value == null) return "—";
  return `₹${value.toLocaleString("en-IN")}`;
}

function defaultDestination(row: QrAssignmentRow | null): QrDestinationInput {
  if (!row) return { kind: "hosted", hostedType: "menu", username: "" };
  const meta = QR_PRODUCT_META[row.product_type];
  return {
    kind: row.destination_type ?? meta.defaultDestination,
    hostedType: row.destination_hosted_type ?? meta.defaultHostedType ?? "menu",
    hostedSlug: row.destination_hosted_slug,
    username: row.owner_username ?? "",
    url:
      row.destination_type === "external" ||
      row.destination_type === "review" ||
      row.destination_type === "instagram"
        ? (row.destination_url ?? "")
        : "",
    upiId: "",
    payeeName: row.buyer_name,
  };
}

/**
 * Admin inventory for assignable printed QRs: generate blank stock in
 * bulk, print sheets/standees, sell to shops, assign or reassign any
 * code at any time, pause unpaid codes, and audit every step.
 */
export function QrAssignmentsView() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<QrAssignmentStatus | "">("");
  const [productType, setProductType] = useState<QrProductType | "">("");
  const [batch, setBatch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detailId, setDetailId] = useState<string | null>(null);
  const [pins, setPins] = useState<{ code: string; pin: string }[]>([]);
  const [printing, setPrinting] = useState(false);

  // Generate form
  const [genCount, setGenCount] = useState(24);
  const [genProduct, setGenProduct] = useState<QrProductType>("menu");
  const [genFormat, setGenFormat] = useState<QrPrintFormat>("standee");
  const [genBatch, setGenBatch] = useState("");
  const [genLabel, setGenLabel] = useState("");

  // Bulk sale / pause fields
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [pauseReason, setPauseReason] = useState("");

  const listQuery = useQuery({
    queryKey: ["qr-assignments", search, status, productType, batch],
    queryFn: () =>
      listQrAssignments({
        data: { search, status, productType, batch, limit: 300 },
      }),
  });
  const data = listQuery.data;
  const rows = useMemo(() => (data?.status === "ok" ? data.rows : []), [data]);
  const detail = rows.find((r) => r.id === detailId) ?? null;
  const selectedRows = rows.filter((r) => selected.has(r.id));

  const refresh = () => qc.invalidateQueries({ queryKey: ["qr-assignments"] });

  const generate = useMutation({
    mutationFn: () =>
      generateQrAssignments({
        data: {
          count: genCount,
          productType: genProduct,
          printFormat: genFormat,
          batchLabel: genBatch,
          labelPrefix: genLabel,
        },
      }),
    onSuccess: (result) => {
      setPins(result.claimPins);
      setSelected(new Set(result.rows.map((r) => r.id)));
      toast.success(
        `${result.rows.length} blank codes generated. Print the sheet now: claim PINs are shown once.`,
      );
      void refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Generation failed."),
  });

  const action = useMutation({
    mutationFn: (input: { ids: string[]; action: QrAssignmentAction }) =>
      qrAssignmentAction({
        data: {
          ids: input.ids,
          action: input.action,
          buyerName: buyerName || undefined,
          buyerPhone: buyerPhone || undefined,
          salePriceInr: salePrice ? Number(salePrice) : undefined,
          pauseReason: pauseReason || undefined,
        },
      }),
    onSuccess: (result) => {
      if (result.claimPins.length > 0) setPins(result.claimPins);
      toast.success(result.message);
      void refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Action failed."),
  });

  const sheetItems = (withPins: boolean): PrintSheetItem[] => {
    const pinByCode = new Map(pins.map((p) => [p.code, p.pin]));
    const source = selectedRows.length > 0 ? selectedRows : rows;
    return source.map((r) => ({
      code: r.code,
      productType: r.product_type,
      label: r.label,
      batchLabel: r.batch_label,
      claimPin: withPins ? pinByCode.get(r.code) : undefined,
    }));
  };

  async function runPrint(kind: "png" | "pdf" | "print") {
    if (printing) return;
    setPrinting(true);
    try {
      const items = sheetItems(true);
      if (kind === "png") {
        const pages = await downloadPrintSheetPng(items);
        toast.success(`Print sheet PNG downloaded (${pages} page${pages === 1 ? "" : "s"}).`);
      } else if (kind === "pdf") {
        const pages = await downloadPrintSheetPdf(items);
        toast.success(`Print sheet PDF downloaded (${pages} page${pages === 1 ? "" : "s"}).`);
      } else if (await printPrintSheet(items)) {
        toast.success("Print dialog opened at A4 size. Choose 100% scale.");
      } else {
        toast.error("Printing is blocked in this browser. Download the PDF instead.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Print sheet failed.");
    } finally {
      setPrinting(false);
    }
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (listQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (data?.status === "setup-required") {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="text-lg font-black text-[#17142B]">One database update needed</h2>
        <p className="mt-2 max-w-2xl text-sm font-medium leading-relaxed text-[#4B4566]">
          Assignable QR inventory needs migration{" "}
          <code className="font-mono font-bold">0017_qr_assignments.sql</code> applied in the
          Supabase SQL editor (after 0015, and after 0016 if present). Until then no codes can be
          generated; everything else keeps working.
        </p>
      </section>
    );
  }
  if (listQuery.isError) {
    return (
      <section className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
        <h2 className="text-lg font-black text-[#17142B]">Inventory failed to load</h2>
        <p className="mt-2 text-sm font-medium text-[#4B4566]">
          {listQuery.error instanceof Error ? listQuery.error.message : "Try refreshing the page."}
        </p>
        <Button className="mt-4 rounded-full" onClick={() => void listQuery.refetch()}>
          Retry
        </Button>
      </section>
    );
  }

  const counts = data?.status === "ok" ? data.counts : null;

  return (
    <div className="mx-auto w-full max-w-[110rem] space-y-6">
      <header>
        <h2 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-[#17142B]">
          <QrCode className="h-7 w-7 text-[#5738F5]" aria-hidden />
          Printed QR inventory
        </h2>
        <p className="mt-1 max-w-3xl text-sm font-medium leading-relaxed text-[#4B4566]">
          Print blank standees, cards and stickers once, sell them to shops, then assign each code
          to a menu, review link, UPI ID, WiFi page, Instagram or any link. Reassign any time, pause
          unpaid codes, and let buyers claim their own code with the PIN on the back label.
        </p>
      </header>

      {counts && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          <button
            type="button"
            onClick={() => setStatus("")}
            className={`min-h-11 rounded-full px-4 text-sm font-extrabold transition hover:-translate-y-px ${
              status === ""
                ? "bg-[#5738F5] text-white shadow-sm"
                : "border border-[#DDD6FE] bg-white text-[#4328D9] hover:bg-[#EEEAFE]"
            }`}
          >
            All · {Object.values(counts).reduce((a, b) => a + b, 0)}
          </button>
          {QR_ASSIGNMENT_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(status === s ? "" : s)}
              title={QR_STATUS_META[s].hint}
              className={`min-h-11 rounded-full px-4 text-sm font-extrabold transition hover:-translate-y-px ${
                status === s
                  ? "bg-[#5738F5] text-white shadow-sm"
                  : "border border-[#DDD6FE] bg-white text-[#4328D9] hover:bg-[#EEEAFE]"
              }`}
            >
              {QR_STATUS_META[s].label} · {counts[s]}
            </button>
          ))}
        </div>
      )}

      {/* Generate blank stock */}
      <section className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-[3px_3px_0_#E4DEFF] sm:p-6">
        <h3 className="text-lg font-black tracking-tight text-[#17142B]">Generate blank codes</h3>
        <p className="mt-1 text-sm font-medium text-[#4B4566]">
          Unguessable 8-character codes at qrslice.com/q/CODE. Each gets a one-time claim PIN, shown
          once on the print sheet for the back label.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div>
            <label htmlFor="gen-count" className={qrLabelCls}>
              How many
            </label>
            <input
              id="gen-count"
              type="number"
              min={1}
              max={200}
              value={genCount}
              onChange={(e) => setGenCount(Number(e.target.value))}
              className={`${qrInputCls} mt-2`}
            />
          </div>
          <div>
            <label htmlFor="gen-product" className={qrLabelCls}>
              Product type
            </label>
            <select
              id="gen-product"
              value={genProduct}
              onChange={(e) => setGenProduct(e.target.value as QrProductType)}
              className={`${qrInputCls} mt-2`}
            >
              {QR_PRODUCT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {QR_PRODUCT_META[t].label} — “{QR_PRODUCT_META[t].headline}”
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="gen-format" className={qrLabelCls}>
              Print format
            </label>
            <select
              id="gen-format"
              value={genFormat}
              onChange={(e) => setGenFormat(e.target.value as QrPrintFormat)}
              className={`${qrInputCls} mt-2`}
            >
              {QR_PRINT_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {QR_PRINT_FORMAT_META[f].label} · {QR_PRINT_FORMAT_META[f].sizes}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="gen-batch" className={qrLabelCls}>
              Batch label
            </label>
            <input
              id="gen-batch"
              value={genBatch}
              onChange={(e) => setGenBatch(e.target.value)}
              placeholder="e.g. Dec menu standees"
              className={`${qrInputCls} mt-2`}
            />
          </div>
          <div>
            <label htmlFor="gen-label" className={qrLabelCls}>
              Label prefix (optional)
            </label>
            <input
              id="gen-label"
              value={genLabel}
              onChange={(e) => setGenLabel(e.target.value)}
              placeholder="e.g. Table"
              className={`${qrInputCls} mt-2`}
            />
          </div>
        </div>
        <Button
          className="mt-5 min-h-11 rounded-xl bg-[#5738F5] px-6 font-extrabold text-white transition hover:bg-[#4328D9] motion-safe:hover:-translate-y-px"
          disabled={generate.isPending}
          onClick={() => generate.mutate()}
        >
          {generate.isPending ? "Generating…" : `Generate ${genCount || 0} codes`}
        </Button>

        {pins.length > 0 && (
          <div className="mt-5 rounded-2xl border border-[#C9BFFB] bg-[#F4F1FF] p-4">
            <p className="text-sm font-extrabold text-[#17142B]">
              Claim PINs for {pins.length} code{pins.length === 1 ? "" : "s"} — shown once. Print
              the sheet now, or copy them somewhere safe.
            </p>
            <p className="mt-2 max-h-28 overflow-y-auto font-mono text-xs font-bold leading-relaxed text-[#4328D9]">
              {pins.map((p) => `${p.code} · PIN ${p.pin}`).join("   ")}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                className="min-h-11 rounded-full border-[#C9BFFB] font-bold text-[#4328D9] hover:bg-white"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(pins.map((p) => `${p.code} PIN ${p.pin}`).join("\n"))
                    .then(() => toast.success("Codes and PINs copied."))
                    .catch(() => toast.error("Copy was blocked by the browser."));
                }}
              >
                <Copy className="h-4 w-4" aria-hidden /> Copy codes + PINs
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="min-h-11 rounded-full font-bold text-[#6B6584]"
                onClick={() => setPins([])}
              >
                Dismiss
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Search / filters */}
      <section className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-[3px_3px_0_#E4DEFF] sm:p-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label htmlFor="inv-search" className={qrLabelCls}>
              Search
            </label>
            <div className="relative mt-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A84A6]"
                aria-hidden
              />
              <input
                id="inv-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Code, shop, phone, batch…"
                className={`${qrInputCls} pl-9`}
              />
            </div>
          </div>
          <div>
            <label htmlFor="inv-product" className={qrLabelCls}>
              Product type
            </label>
            <select
              id="inv-product"
              value={productType}
              onChange={(e) => setProductType(e.target.value as QrProductType | "")}
              className={`${qrInputCls} mt-2`}
            >
              <option value="">All products</option>
              {QR_PRODUCT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {QR_PRODUCT_META[t].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="inv-batch" className={qrLabelCls}>
              Batch
            </label>
            <select
              id="inv-batch"
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              className={`${qrInputCls} mt-2`}
            >
              <option value="">All batches</option>
              {(data?.status === "ok" ? data.batches : []).map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <p className="pb-2 text-sm font-bold text-[#4B4566]">
              {rows.length} shown
              {selected.size > 0 ? ` · ${selected.size} selected` : ""}
            </p>
          </div>
        </div>

        {/* Bulk actions */}
        <div className="mt-5 rounded-2xl bg-[#FBFAFF] p-4 ring-1 ring-[#E4DEFF]">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <input
              aria-label="Buyer or shop name for bulk sale"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Buyer / shop name"
              className={qrInputCls}
            />
            <input
              aria-label="Buyer phone for bulk sale"
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              placeholder="Buyer phone"
              inputMode="tel"
              className={qrInputCls}
            />
            <input
              aria-label="Sale price in rupees for bulk sale"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              placeholder="Sale price ₹ each"
              inputMode="numeric"
              className={qrInputCls}
            />
            <input
              aria-label="Pause reason"
              value={pauseReason}
              onChange={(e) => setPauseReason(e.target.value)}
              placeholder="Pause reason, e.g. unpaid"
              className={qrInputCls}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                ["mark-printed", "Mark printed"],
                ["mark-sold", "Mark sold"],
                ["activate", "Activate"],
                ["pause", "Pause"],
                ["unassign", "Unassign"],
                ["rotate-pin", "New PIN"],
                ["delete", "Delete unsold"],
              ] as [QrAssignmentAction, string][]
            ).map(([act, label]) => (
              <Button
                key={act}
                size="sm"
                variant="outline"
                disabled={selected.size === 0 || action.isPending}
                onClick={() => action.mutate({ ids: [...selected], action: act })}
                className={`min-h-11 rounded-full font-bold transition motion-safe:hover:-translate-y-px ${
                  act === "delete"
                    ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                    : "border-[#C9BFFB] text-[#4328D9] hover:bg-[#EEEAFE]"
                }`}
              >
                {act === "pause" && <PauseCircle className="h-4 w-4" aria-hidden />}
                {act === "activate" && <PlayCircle className="h-4 w-4" aria-hidden />}
                {act === "unassign" && <Unlink className="h-4 w-4" aria-hidden />}
                {act === "delete" && <Trash2 className="h-4 w-4" aria-hidden />}
                {label}
              </Button>
            ))}
            <span className="mx-1 hidden h-11 w-px bg-[#E4DEFF] sm:block" aria-hidden />
            <Button
              size="sm"
              disabled={printing || rows.length === 0}
              onClick={() => void runPrint("pdf")}
              className="min-h-11 rounded-full bg-[#5738F5] font-extrabold text-white transition hover:bg-[#4328D9] motion-safe:hover:-translate-y-px"
            >
              <Download className="h-4 w-4" aria-hidden />
              {printing ? "Preparing…" : `Sheet PDF (${selected.size || rows.length})`}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={printing || rows.length === 0}
              onClick={() => void runPrint("png")}
              className="min-h-11 rounded-full border-[#C9BFFB] font-bold text-[#4328D9] hover:bg-[#EEEAFE]"
            >
              <Download className="h-4 w-4" aria-hidden /> Sheet PNG
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={printing || rows.length === 0}
              onClick={() => void runPrint("print")}
              className="min-h-11 rounded-full border-[#C9BFFB] font-bold text-[#4328D9] hover:bg-[#EEEAFE]"
            >
              <Printer className="h-4 w-4" aria-hidden /> Print sheet
            </Button>
          </div>
          <p className={qrHintCls}>
            Bulk actions apply to the selected codes. Marking sold uses the buyer fields above and
            makes each code claimable with its PIN. Pause keeps the destination, so unpaid codes
            resume in one click.
          </p>
        </div>

        {/* Mobile stacked cards (< md) */}
        <div className="mt-5 space-y-3 md:hidden">
          {rows.map((row) => (
            <article
              key={row.id}
              onClick={() => setDetailId(row.id)}
              className={`qs-card cursor-pointer space-y-3 rounded-2xl border-2 p-4 shadow-[3px_3px_0_#E4DEFF] transition ${
                detailId === row.id ? "border-[#5738F5] bg-[#F4F1FF]" : "border-[#DDD3FF] bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    aria-label={`Select code ${row.code}`}
                    className="mt-1 h-5 w-5 shrink-0 accent-[#5738F5]"
                    checked={selected.has(row.id)}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => toggle(row.id)}
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-extrabold text-[#17142B]">{row.code}</p>
                    <p className="truncate text-xs text-[#4B4763]">
                      {qrCodeDisplay(row.code)}
                      {row.label ? ` · ${row.label}` : ""}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[#DDD3FF] bg-[#F4F1FF] px-2.5 py-0.5 text-[11px] font-bold text-[#4328D9] uppercase">
                  {row.status}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B4763]">
                <span className="font-semibold text-[#17142B]">{row.product_type}</span>
                <span className="font-bold tabular-nums">{row.scans_count ?? 0} scans</span>
              </div>
            </article>
          ))}
        </div>

        {/* Inventory table (desktop >= md) */}
        <div className="mt-5 hidden overflow-x-auto rounded-2xl border-2 border-[#DDD3FF] shadow-[3px_3px_0_#E4DEFF] md:block">
          <table className="w-full min-w-[72rem] text-left text-sm">
            <thead className="bg-[#F4F1FF] text-xs font-extrabold uppercase tracking-wide text-[#4328D9]">
              <tr>
                <th className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all shown codes"
                    className="h-5 w-5 accent-[#5738F5]"
                    checked={rows.length > 0 && selected.size === rows.length}
                    onChange={(e) =>
                      setSelected(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())
                    }
                  />
                </th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Buyer / owner</th>
                <th className="px-4 py-3">Sale</th>
                <th className="px-4 py-3">Scans</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Assigned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEAFE] bg-white">
              {rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => setDetailId(row.id)}
                  className={`cursor-pointer transition hover:bg-[#FBFAFF] ${
                    detailId === row.id ? "bg-[#F4F1FF]" : ""
                  }`}
                >
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`Select code ${row.code}`}
                      className="h-5 w-5 accent-[#5738F5]"
                      checked={selected.has(row.id)}
                      onChange={() => toggle(row.id)}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-sm font-extrabold text-[#17142B]">
                      {row.code}
                    </span>
                    <span className="block text-xs font-medium text-[#6B6584]">
                      {qrCodeDisplay(row.code)}
                      {row.label ? ` · ${row.label}` : ""}
                      {row.batch_label ? ` · ${row.batch_label}` : ""}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#17142B]">
                    {QR_PRODUCT_META[row.product_type].label}
                    <span className="block text-xs font-medium capitalize text-[#6B6584]">
                      {row.print_format}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-extrabold ${STATUS_STYLES[row.status]}`}
                    >
                      {QR_STATUS_META[row.status].label}
                    </span>
                    {row.status === "paused" && row.pause_reason && (
                      <span className="block text-xs font-medium text-rose-700">
                        {row.pause_reason}
                      </span>
                    )}
                  </td>
                  <td className="max-w-56 px-4 py-3">
                    {row.destination_label ? (
                      <>
                        <span className="block truncate font-semibold text-[#17142B]">
                          {row.destination_label}
                        </span>
                        <span className="block truncate text-xs font-medium text-[#6B6584]">
                          {row.destination_url}
                        </span>
                      </>
                    ) : (
                      <span className="font-medium text-[#8A84A6]">Not assigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#17142B]">
                    {row.buyer_name || (row.owner_username ? `@${row.owner_username}` : "—")}
                    <span className="block text-xs font-medium text-[#6B6584]">
                      {row.buyer_phone}
                      {row.owner_username && row.buyer_name ? ` · @${row.owner_username}` : ""}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#17142B]">
                    {formatInr(row.sale_price_inr)}
                    <span className="block text-xs font-medium text-[#6B6584]">
                      {row.sold_at ? formatDate(row.sold_at) : ""}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#17142B]">
                    {row.scans_count.toLocaleString("en-IN")}
                    <span className="block text-xs font-medium text-[#6B6584]">
                      {row.last_scanned_at
                        ? `last ${formatDate(row.last_scanned_at)}`
                        : "never scanned"}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-[#4B4566]">
                    {formatDate(row.created_at)}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#4B4566]">
                    {row.assigned_at
                      ? `${formatDate(row.assigned_at)}${row.assigned_by_label ? ` · ${row.assigned_by_label}` : ""}`
                      : row.claimed_at
                        ? `claimed ${formatDate(row.claimed_at)}`
                        : "—"}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center">
                    <p className="font-extrabold text-[#17142B]">No codes match</p>
                    <p className="mt-1 text-sm font-medium text-[#6B6584]">
                      Generate a batch above, or clear the search and filters.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {detail && (
        <QrAssignmentDetail
          key={detail.id}
          row={detail}
          selectedIds={[...selected]}
          onChanged={() => void refresh()}
          onPins={setPins}
        />
      )}
    </div>
  );
}

function QrAssignmentDetail({
  row,
  selectedIds,
  onChanged,
  onPins,
}: {
  row: QrAssignmentRow;
  selectedIds: string[];
  onChanged: () => void;
  onPins: (pins: { code: string; pin: string }[]) => void;
}) {
  const [destination, setDestination] = useState<QrDestinationInput>(() => defaultDestination(row));
  const [activate, setActivate] = useState(true);
  const [applyToSelected, setApplyToSelected] = useState(false);
  const [label, setLabel] = useState(row.label);
  const [batchLabel, setBatchLabel] = useState(row.batch_label);
  const [buyerName, setBuyerName] = useState(row.buyer_name);
  const [buyerPhone, setBuyerPhone] = useState(row.buyer_phone);
  const [salePrice, setSalePrice] = useState(
    row.sale_price_inr == null ? "" : String(row.sale_price_inr),
  );
  const [notes, setNotes] = useState(row.notes);

  useEffect(() => {
    setDestination(defaultDestination(row));
    // Reset the form only when a different code is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row.id]);

  const eventsQuery = useQuery({
    queryKey: ["qr-assignment-events", row.id],
    queryFn: () => getQrAssignmentEvents({ data: { id: row.id } }),
  });

  const assign = useMutation({
    mutationFn: () =>
      assignQrDestination({
        data: {
          ids: applyToSelected && selectedIds.length > 0 ? selectedIds : [row.id],
          destination,
          activate,
        },
      }),
    onSuccess: (result) => {
      toast.success(result.message);
      onChanged();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Assignment failed."),
  });

  const saveInventory = useMutation({
    mutationFn: () =>
      updateQrAssignment({
        data: {
          id: row.id,
          label,
          batchLabel,
          buyerName,
          buyerPhone,
          salePriceInr: salePrice ? Number(salePrice) : null,
          notes,
        },
      }),
    onSuccess: () => {
      toast.success("Inventory details saved.");
      onChanged();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed."),
  });

  const singleAction = useMutation({
    mutationFn: (act: QrAssignmentAction) =>
      qrAssignmentAction({ data: { ids: [row.id], action: act } }),
    onSuccess: (result) => {
      if (result.claimPins.length > 0) onPins(result.claimPins);
      toast.success(result.message);
      onChanged();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Action failed."),
  });

  const meta = QR_PRODUCT_META[row.product_type];

  return (
    <section className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-[3px_3px_0_#E4DEFF] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-mono text-xl font-black tracking-tight text-[#17142B]">
            {qrCodeDisplay(row.code)}
          </h3>
          <p className="mt-1 text-sm font-medium text-[#4B4566]">
            {meta.label} {row.print_format} · {QR_STATUS_META[row.status].label} ·{" "}
            {row.scans_count.toLocaleString("en-IN")} scans
            {row.has_claim_pin ? " · claim PIN set" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {row.status === "paused" ? (
            <Button
              size="sm"
              className="min-h-11 rounded-full bg-[#5738F5] font-extrabold text-white hover:bg-[#4328D9]"
              disabled={singleAction.isPending}
              onClick={() => singleAction.mutate("activate")}
            >
              <PlayCircle className="h-4 w-4" aria-hidden /> Resume
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="min-h-11 rounded-full border-rose-200 font-bold text-rose-700 hover:bg-rose-50"
              disabled={singleAction.isPending}
              onClick={() => singleAction.mutate("pause")}
            >
              <PauseCircle className="h-4 w-4" aria-hidden /> Pause
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="min-h-11 rounded-full border-[#C9BFFB] font-bold text-[#4328D9] hover:bg-[#EEEAFE]"
            disabled={singleAction.isPending}
            onClick={() => singleAction.mutate("unassign")}
          >
            <Unlink className="h-4 w-4" aria-hidden /> Unassign
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="min-h-11 rounded-full border-[#C9BFFB] font-bold text-[#4328D9] hover:bg-[#EEEAFE]"
            disabled={singleAction.isPending}
            onClick={() => singleAction.mutate("rotate-pin")}
          >
            New claim PIN
          </Button>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#FBFAFF] p-4 ring-1 ring-[#E4DEFF] sm:p-5">
            <h4 className="flex items-center gap-2 font-black text-[#17142B]">
              <CheckCircle2 className="h-5 w-5 text-[#5738F5]" aria-hidden />
              Assign destination
            </h4>
            <p className="mb-4 mt-1 text-sm font-medium text-[#4B4566]">
              {meta.hint} Reassigning never needs a reprint.
            </p>
            <QrDestinationForm
              value={destination}
              onChange={setDestination}
              idPrefix={`assign-${row.code}`}
            />
            <div className="mt-4 space-y-2">
              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-bold text-[#17142B]">
                <input
                  type="checkbox"
                  checked={activate}
                  onChange={(e) => setActivate(e.target.checked)}
                  className="h-5 w-5 accent-[#5738F5]"
                />
                Go live immediately (otherwise assigned, not active)
              </label>
              {selectedIds.length > 1 && (
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-bold text-[#17142B]">
                  <input
                    type="checkbox"
                    checked={applyToSelected}
                    onChange={(e) => setApplyToSelected(e.target.checked)}
                    className="h-5 w-5 accent-[#5738F5]"
                  />
                  Apply to all {selectedIds.length} selected codes (bulk assign)
                </label>
              )}
            </div>
            <Button
              className="mt-4 min-h-11 rounded-xl bg-[#5738F5] px-6 font-extrabold text-white transition hover:bg-[#4328D9] motion-safe:hover:-translate-y-px"
              disabled={assign.isPending}
              onClick={() => assign.mutate()}
            >
              {assign.isPending
                ? "Assigning…"
                : applyToSelected && selectedIds.length > 1
                  ? `Assign ${selectedIds.length} codes`
                  : "Assign this code"}
            </Button>
          </div>

          <div className="rounded-2xl bg-[#FBFAFF] p-4 ring-1 ring-[#E4DEFF] sm:p-5">
            <h4 className="font-black text-[#17142B]">Sale & inventory record</h4>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="detail-label" className={qrLabelCls}>
                  Label
                </label>
                <input
                  id="detail-label"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Table 4"
                  className={`${qrInputCls} mt-2`}
                />
              </div>
              <div>
                <label htmlFor="detail-batch" className={qrLabelCls}>
                  Batch
                </label>
                <input
                  id="detail-batch"
                  value={batchLabel}
                  onChange={(e) => setBatchLabel(e.target.value)}
                  className={`${qrInputCls} mt-2`}
                />
              </div>
              <div>
                <label htmlFor="detail-buyer" className={qrLabelCls}>
                  Buyer / shop name
                </label>
                <input
                  id="detail-buyer"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className={`${qrInputCls} mt-2`}
                />
              </div>
              <div>
                <label htmlFor="detail-phone" className={qrLabelCls}>
                  Buyer phone
                </label>
                <input
                  id="detail-phone"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  inputMode="tel"
                  className={`${qrInputCls} mt-2`}
                />
              </div>
              <div>
                <label htmlFor="detail-price" className={qrLabelCls}>
                  Sale price ₹
                </label>
                <input
                  id="detail-price"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  inputMode="numeric"
                  className={`${qrInputCls} mt-2`}
                />
              </div>
              <div>
                <label htmlFor="detail-notes" className={qrLabelCls}>
                  Notes
                </label>
                <input
                  id="detail-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Payment, delivery, anything"
                  className={`${qrInputCls} mt-2`}
                />
              </div>
            </div>
            <Button
              variant="outline"
              className="mt-4 min-h-11 rounded-xl border-[#C9BFFB] px-6 font-extrabold text-[#4328D9] hover:bg-[#EEEAFE]"
              disabled={saveInventory.isPending}
              onClick={() => saveInventory.mutate()}
            >
              {saveInventory.isPending ? "Saving…" : "Save record"}
            </Button>
          </div>

          <div>
            <h4 className="font-black text-[#17142B]">Audit trail</h4>
            {eventsQuery.isLoading ? (
              <Skeleton className="mt-3 h-24" />
            ) : (eventsQuery.data ?? []).length === 0 ? (
              <p className="mt-2 text-sm font-medium text-[#6B6584]">No events recorded yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {(eventsQuery.data ?? []).map((event) => (
                  <li
                    key={event.id}
                    className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-[#FBFAFF] px-3.5 py-2.5 text-sm ring-1 ring-[#E4DEFF]"
                  >
                    <span className="font-bold capitalize text-[#17142B]">
                      {event.action.replace(/_/g, " ")}
                      <span className="ml-2 text-xs font-semibold capitalize text-[#6B6584]">
                        by {event.actor_kind}
                      </span>
                    </span>
                    <span className="text-xs font-medium text-[#6B6584]">
                      {new Date(event.created_at).toLocaleString("en-IN")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <StandeeDesigner
          payload={qrCodeUrl(row.code)}
          valid
          headline={meta.headline}
          eyebrow={meta.eyebrow}
          businessName={row.buyer_name || row.label || undefined}
          subline={`${meta.subline} · ${qrCodeDisplay(row.code)}`}
          isPro
          fileNamePrefix={`qrslice-${row.product_type}-${row.code.toLowerCase()}`}
        />
      </div>
    </section>
  );
}
