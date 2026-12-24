import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Code2, FileSpreadsheet, Globe, KeyRound, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseBulkQrCsv, type BulkQrParseResult } from "@/lib/qr-bulk-csv";
import { panelHead } from "@/lib/metadata";

export const Route = createFileRoute("/_authenticated/dashboard/workspace")({
  head: () =>
    panelHead(
      "Workspace tools",
      "Bulk CSV import, API keys, custom domain DNS verification, and team roles.",
    ),
  component: WorkspaceHubPage,
});

function WorkspaceHubPage() {
  const [csvText, setCsvText] = useState("code,label,destination_url,folder,tags\n");
  const [parseResult, setParseResult] = useState<BulkQrParseResult | null>(null);

  function handleValidateCsv() {
    setParseResult(parseBulkQrCsv(csvText));
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#17142B]">Workspace tools</h1>
          <p className="mt-1 text-sm font-medium text-[#4B4566]">
            Bulk CSV import, API key docs, custom domain DNS verification, and team roles.
          </p>
        </div>
        <Link
          to="/dashboard/dynamic-qr"
          className="inline-flex min-h-11 items-center rounded-xl border-2 border-[#17142B] bg-white px-4 text-sm font-bold text-[#17142B] shadow-[2px_2px_0_#5738F5]"
        >
          Back to Dynamic QR
        </Link>
      </header>

      {/* Phase 2: Bulk CSV Import Validator */}
      <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-[#5738F5]" aria-hidden />
          <h2 className="text-lg font-black text-[#17142B]">Bulk CSV Import</h2>
        </div>
        <p className="mt-1 text-sm text-[#4B4566]">
          Paste rows with headers <code>code,label,destination_url,folder,tags</code> to validate
          URL safety (http/https only) before applying.
        </p>
        <textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={5}
          className="mt-3 w-full rounded-xl border-2 border-[#DDD3FF] bg-[#FBFAFF] p-3 font-mono text-xs text-[#17142B]"
          aria-label="Bulk QR CSV input"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            onClick={handleValidateCsv}
            className="min-h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] font-bold text-white shadow-[2px_2px_0_#17142B]"
          >
            Validate CSV
          </Button>
          {parseResult && (
            <span className="text-sm font-semibold text-[#17142B]">
              {parseResult.valid.length} valid · {parseResult.errors.length} error
              {parseResult.errors.length === 1 ? "" : "s"}
            </span>
          )}
        </div>
        {parseResult && parseResult.errors.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-rose-700">
            {parseResult.errors.map((err) => (
              <li key={`${err.row}-${err.message}`}>
                Row {err.row}: {err.message}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-5 md:grid-cols-3">
        {/* Phase 6: API Keys */}
        <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm">
          <KeyRound className="h-5 w-5 text-[#5738F5]" aria-hidden />
          <h2 className="mt-3 text-base font-black text-[#17142B]">API Keys</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#4B4566]">
            Database table <code>api_keys</code> is live with owner-scoped RLS. Keys are stored
            hashed, scoped, and rate-limited.
          </p>
          <Link
            to="/docs"
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#4328D9] hover:underline"
          >
            <Code2 className="h-4 w-4" aria-hidden />
            Read API Docs
          </Link>
        </section>

        {/* Phase 7: Custom Domain DNS */}
        <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm">
          <Globe className="h-5 w-5 text-[#5738F5]" aria-hidden />
          <h2 className="mt-3 text-base font-black text-[#17142B]">Custom Domain DNS</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#4B4566]">
            Database table <code>custom_domain_verifications</code> is live with owner-scoped RLS.
            SSL is only enabled after DNS TXT ownership verification succeeds.
          </p>
        </section>

        {/* Phase 8: Team Seats */}
        <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm">
          <Users className="h-5 w-5 text-[#5738F5]" aria-hidden />
          <h2 className="mt-3 text-base font-black text-[#17142B]">Team Seats</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#4B4566]">
            Database table <code>team_members</code> is live with RLS supporting <code>owner</code>,{" "}
            <code>admin</code>, <code>editor</code>, and <code>viewer</code> roles.
          </p>
        </section>
      </div>
    </div>
  );
}
