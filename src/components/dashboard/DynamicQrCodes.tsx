import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, PauseCircle, PlayCircle, QrCode, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  QrDestinationForm,
  qrHintCls,
  qrInputCls,
  qrLabelCls,
} from "@/components/qr/QrDestinationForm";
import { useProfile } from "@/lib/dashboard";
import {
  QR_PRODUCT_META,
  QR_STATUS_META,
  qrCodeDisplay,
  type QrAssignmentRow,
  type QrDestinationInput,
} from "@/lib/qr-assignments";
import { buildQrCsv } from "@/lib/qr-bulk-csv";
import {
  claimQrAssignment,
  listMyQrAssignments,
  updateMyQrAssignment,
} from "@/lib/qr-assignments.functions";

/**
 * Owner view of claimed printed QR codes: repoint, pause/resume and
 * watch scans. Plan limits (Free 1, Pro 10, Business 50) are enforced
 * on the server; this screen only explains them.
 */
export function DynamicQrCodes() {
  const profile = useProfile();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused">("all");
  const query = useQuery({
    queryKey: ["my-qr-assignments", profile.id],
    queryFn: () => listMyQrAssignments({ data: { profileId: profile.id } }),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["my-qr-assignments", profile.id] });

  if (query.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (query.data?.status === "setup-required") {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <h1 className="text-lg font-black text-[#17142B]">Coming soon</h1>
        <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">
          Printed dynamic QR codes are being set up. Your other QRslice pages keep working in the
          meantime.
        </p>
      </section>
    );
  }
  if (query.isError || query.data?.status !== "ok") {
    return (
      <section className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
        <h1 className="text-lg font-black text-[#17142B]">Your QR codes failed to load</h1>
        <Button className="mt-4 rounded-full" onClick={() => void query.refetch()}>
          Retry
        </Button>
      </section>
    );
  }

  const { rows, limit, plan } = query.data;
  const filteredRows = rows.filter((r) => {
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      r.code.toLowerCase().includes(q) ||
      (r.label ?? "").toLowerCase().includes(q) ||
      (r.destination_url ?? "").toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  function handleExportCsv() {
    const csv = buildQrCsv(
      filteredRows.map((r) => ({
        code: r.code,
        label: r.label,
        destinationUrl: r.destination_url,
        status: r.status,
        scanCount: r.scans_count,
      })),
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qrslice-dynamic-qr-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      `Exported ${filteredRows.length} QR code${filteredRows.length === 1 ? "" : "s"} to CSV.`,
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header>
        <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-[#17142B]">
          <QrCode className="h-7 w-7 text-[#5738F5]" aria-hidden />
          Dynamic QR codes
        </h1>
        <p className="mt-1 max-w-2xl text-sm font-medium leading-relaxed text-[#4B4566]">
          Printed standees and stickers you claimed. Change where each code points any time, without
          reprinting. Your {plan} plan includes {limit} dynamic code{limit === 1 ? "" : "s"}; you
          have {rows.length}.
        </p>
        {rows.length >= limit && (
          <p className="mt-3 rounded-2xl bg-[#EEEAFE] px-4 py-3 text-sm font-bold text-[#4328D9]">
            You are at your plan limit.{" "}
            <a href="/pricing" className="underline underline-offset-2">
              Upgrade to Pro
            </a>{" "}
            to claim more printed codes.
          </p>
        )}
      </header>

      <ClaimBox profileId={profile.id} username={profile.username} onClaimed={refresh} />

      {rows.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border border-[#E4DEFF] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B6584]"
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by code, label, or URL..."
              className={`${qrInputCls} pl-9`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "paused")}
              className="min-h-11 rounded-xl border border-[#DDD3FF] bg-white px-3 text-sm font-semibold text-[#17142B]"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
            <Button
              type="button"
              variant="outline"
              onClick={handleExportCsv}
              className="min-h-11 rounded-xl border-2 border-[#17142B] font-bold"
            >
              <Download className="mr-1.5 h-4 w-4" aria-hidden />
              Export CSV
            </Button>
            <a
              href="/dashboard/workspace"
              className="inline-flex min-h-11 items-center rounded-xl border-2 border-[#DDD3FF] bg-[#FBFAFF] px-3 text-sm font-bold text-[#4328D9] hover:border-[#5738F5]"
            >
              Workspace tools
            </a>
          </div>
        </section>
      )}

      {rows.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[#C9BFFB] bg-[#FBFAFF] p-8 text-center">
          <p className="font-extrabold text-[#17142B]">No printed codes yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm font-medium leading-relaxed text-[#6B6584]">
            Bought a QRslice standee or sticker? Scan it, or enter its code and back-label PIN
            above, to claim it here.
          </p>
        </section>
      ) : filteredRows.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[#C9BFFB] bg-[#FBFAFF] p-8 text-center">
          <p className="font-extrabold text-[#17142B]">No matching QR codes</p>
          <p className="mx-auto mt-1 max-w-md text-sm font-medium text-[#6B6584]">
            Try clearing your search or changing the status filter.
          </p>
        </section>
      ) : (
        filteredRows.map((row) => (
          <OwnedCodeCard
            key={row.id}
            row={row}
            profileId={profile.id}
            username={profile.username}
            onChanged={refresh}
          />
        ))
      )}
    </div>
  );
}

function ClaimBox({
  profileId,
  username,
  onClaimed,
}: {
  profileId: string;
  username: string;
  onClaimed: () => void;
}) {
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [destination, setDestination] = useState<QrDestinationInput>({
    kind: "hosted",
    hostedType: "menu",
    username,
  });
  const claim = useMutation({
    mutationFn: () =>
      claimQrAssignment({
        data: {
          code,
          pin,
          profileId,
          destination: { ...destination, username: destination.username || username },
        },
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      setCode("");
      setPin("");
      onClaimed();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Claim failed."),
  });

  return (
    <section className="rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-black text-[#17142B]">Claim a printed code</h2>
      <p className="mt-1 text-sm font-medium text-[#4B4566]">
        Enter the code under the QR and the 6-digit PIN from the back label.
      </p>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          claim.mutate();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="dash-claim-code" className={qrLabelCls}>
              Code
            </label>
            <input
              id="dash-claim-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. AB3K9XYZ"
              autoComplete="off"
              className={`${qrInputCls} mt-2 font-mono`}
            />
          </div>
          <div>
            <label htmlFor="dash-claim-pin" className={qrLabelCls}>
              Claim PIN
            </label>
            <input
              id="dash-claim-pin"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit PIN"
              inputMode="numeric"
              autoComplete="one-time-code"
              className={`${qrInputCls} mt-2 font-mono`}
            />
          </div>
        </div>
        <QrDestinationForm
          value={destination}
          onChange={setDestination}
          usernameHint={`Your username is @${username}. Hosted pages must be published first.`}
          idPrefix="dash-claim-destination"
        />
        <Button
          type="submit"
          disabled={claim.isPending || !code.trim() || pin.length !== 6}
          className="min-h-11 rounded-xl bg-[#5738F5] px-6 font-extrabold text-white transition hover:bg-[#4328D9] disabled:opacity-60 motion-safe:hover:-translate-y-px"
        >
          {claim.isPending ? "Claiming…" : "Claim and go live"}
        </Button>
      </form>
    </section>
  );
}

function OwnedCodeCard({
  row,
  profileId,
  username,
  onChanged,
}: {
  row: QrAssignmentRow;
  profileId: string;
  username: string;
  onChanged: () => void;
}) {
  const meta = QR_PRODUCT_META[row.product_type];
  const [destination, setDestination] = useState<QrDestinationInput>({
    kind: row.destination_type ?? meta.defaultDestination,
    hostedType: row.destination_hosted_type ?? meta.defaultHostedType ?? "menu",
    hostedSlug: row.destination_hosted_slug,
    username,
    url:
      row.destination_type === "external" ||
      row.destination_type === "review" ||
      row.destination_type === "instagram"
        ? (row.destination_url ?? "")
        : "",
  });

  const update = useMutation({
    mutationFn: (input: { destination?: QrDestinationInput; paused?: boolean }) =>
      updateMyQrAssignment({
        data: { id: row.id, profileId, ...input },
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      onChanged();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed."),
  });

  return (
    <section className="rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-mono text-lg font-black text-[#17142B]">{qrCodeDisplay(row.code)}</h2>
          <p className="mt-1 text-sm font-medium text-[#4B4566]">
            {meta.label} {row.print_format}
            {row.label ? ` · ${row.label}` : ""} · {QR_STATUS_META[row.status].label} ·{" "}
            {row.scans_count.toLocaleString("en-IN")} scans
          </p>
          <p className="mt-1 text-sm font-semibold text-[#17142B]">
            {row.destination_label || "No destination yet"}
          </p>
          {row.destination_url && (
            <p className="break-all text-xs font-medium text-[#6B6584]">{row.destination_url}</p>
          )}
        </div>
        {row.status === "paused" ? (
          <Button
            size="sm"
            className="min-h-11 rounded-full bg-[#5738F5] font-extrabold text-white hover:bg-[#4328D9]"
            disabled={update.isPending}
            onClick={() => update.mutate({ paused: false })}
          >
            <PlayCircle className="h-4 w-4" aria-hidden /> Resume
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            className="min-h-11 rounded-full border-rose-200 font-bold text-rose-700 hover:bg-rose-50"
            disabled={update.isPending}
            onClick={() => update.mutate({ paused: true })}
          >
            <PauseCircle className="h-4 w-4" aria-hidden /> Pause
          </Button>
        )}
      </div>
      <div className="mt-5 rounded-2xl bg-[#FBFAFF] p-4 ring-1 ring-[#E4DEFF]">
        <QrDestinationForm
          value={destination}
          onChange={setDestination}
          usernameHint={`Your username is @${username}.`}
          idPrefix={`owned-${row.code}`}
        />
        <Button
          className="mt-4 min-h-11 rounded-xl bg-[#5738F5] px-6 font-extrabold text-white transition hover:bg-[#4328D9] disabled:opacity-60 motion-safe:hover:-translate-y-px"
          disabled={update.isPending}
          onClick={() =>
            update.mutate({
              destination: {
                ...destination,
                username: destination.username || username,
              },
            })
          }
        >
          {update.isPending ? "Saving…" : "Update destination"}
        </Button>
        <p className={qrHintCls}>The printed code stays the same. Only where it points changes.</p>
      </div>
    </section>
  );
}
