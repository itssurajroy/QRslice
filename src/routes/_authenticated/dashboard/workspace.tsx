import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Code2, Copy, FileSpreadsheet, Globe, KeyRound, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/lib/dashboard";
import { parseBulkQrCsv, type BulkQrParseResult } from "@/lib/qr-bulk-csv";
import { panelHead } from "@/lib/metadata";
import {
  addCustomDomain,
  createApiKey,
  inviteTeamMember,
  listApiKeys,
  listCustomDomains,
  listTeamMembers,
  revokeApiKey,
} from "@/lib/workspace.functions";
import {
  exportMyLeadsCsv,
  revokeTeamMember,
  saveBulkQrCodes,
  verifyCustomDomainDns,
} from "@/lib/workspace-actions.functions";

export const Route = createFileRoute("/_authenticated/dashboard/workspace")({
  head: () =>
    panelHead(
      "Workspace tools",
      "Bulk CSV import, API keys, custom domain DNS verification, and team roles.",
    ),
  component: WorkspaceHubPage,
});

function WorkspaceHubPage() {
  const profile = useProfile();
  const qc = useQueryClient();

  // Phase 2: Bulk CSV validator state
  const [csvText, setCsvText] = useState("code,label,destination_url,folder,tags\n");
  const [parseResult, setParseResult] = useState<BulkQrParseResult | null>(null);

  // Phase 6: API Keys
  const [keyName, setKeyName] = useState("");
  const [newPlaintextKey, setNewPlaintextKey] = useState<string | null>(null);
  const apiKeysQuery = useQuery({
    queryKey: ["workspace-api-keys"],
    queryFn: () => listApiKeys(),
  });
  const createKeyMut = useMutation({
    mutationFn: () => createApiKey({ data: { name: keyName, scopes: ["qr:read", "qr:write"] } }),
    onSuccess: (res) => {
      setNewPlaintextKey(res.plaintextKey);
      setKeyName("");
      toast.success("API key created. Copy it now — it will not be shown again.");
      void qc.invalidateQueries({ queryKey: ["workspace-api-keys"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create API key."),
  });
  const revokeKeyMut = useMutation({
    mutationFn: (id: string) => revokeApiKey({ data: { id } }),
    onSuccess: () => {
      toast.success("API key revoked.");
      void qc.invalidateQueries({ queryKey: ["workspace-api-keys"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not revoke API key."),
  });

  // Phase 7: Custom Domain DNS
  const [domainInput, setDomainInput] = useState("");
  const domainsQuery = useQuery({
    queryKey: ["workspace-domains", profile.id],
    queryFn: () => listCustomDomains({ data: { profileId: profile.id } }),
  });
  const addDomainMut = useMutation({
    mutationFn: () => addCustomDomain({ data: { profileId: profile.id, domain: domainInput } }),
    onSuccess: () => {
      setDomainInput("");
      toast.success("Domain added. Create the TXT record below to verify ownership.");
      void qc.invalidateQueries({ queryKey: ["workspace-domains", profile.id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not add domain."),
  });

  // Phase 8: Team Seats
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "editor" | "viewer">("editor");
  const teamQuery = useQuery({
    queryKey: ["workspace-team", profile.id],
    queryFn: () => listTeamMembers({ data: { profileId: profile.id } }),
  });
  const inviteMut = useMutation({
    mutationFn: () =>
      inviteTeamMember({ data: { profileId: profile.id, email: inviteEmail, role: inviteRole } }),
    onSuccess: () => {
      setInviteEmail("");
      toast.success("Team invite recorded.");
      void qc.invalidateQueries({ queryKey: ["workspace-team", profile.id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not invite member."),
  });

  const verifyDomainMut = useMutation({
    mutationFn: (id: string) => verifyCustomDomainDns({ data: { id, profileId: profile.id } }),
    onSuccess: (res) => {
      if (res.verified) {
        toast.success(`${res.domain} DNS TXT verified.`);
      } else {
        toast.info(`${res.domain} is still pending DNS TXT propagation.`);
      }
      void qc.invalidateQueries({ queryKey: ["workspace-domains", profile.id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "DNS check failed."),
  });

  const revokeTeamMut = useMutation({
    mutationFn: (id: string) => revokeTeamMember({ data: { id, profileId: profile.id } }),
    onSuccess: () => {
      toast.success("Team invite removed.");
      void qc.invalidateQueries({ queryKey: ["workspace-team", profile.id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not remove member."),
  });

  const exportLeadsMut = useMutation({
    mutationFn: () => exportMyLeadsCsv({ data: { profileId: profile.id } }),
    onSuccess: (res) => {
      const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `qrslice-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${res.count} lead${res.count === 1 ? "" : "s"}.`);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not export leads."),
  });

  const saveBulkMut = useMutation({
    mutationFn: () =>
      saveBulkQrCodes({
        data: { profileId: profile.id, rows: parseResult?.valid ?? [] },
      }),
    onSuccess: (res) => {
      toast.success(`Saved ${res.saved} QR row${res.saved === 1 ? "" : "s"}.`);
      void qc.invalidateQueries({ queryKey: ["my-qr-assignments", profile.id] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save CSV rows."),
  });

  function handleValidateCsv() {
    setParseResult(parseBulkQrCsv(csvText));
  }

  function copyText(value: string, label: string) {
    void navigator.clipboard.writeText(value);
    toast.success(`${label} copied.`);
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#17142B]">Workspace tools</h1>
          <p className="mt-1 text-sm font-medium text-[#4B4566]">
            Bulk CSV import, API keys, custom domain DNS verification, and team roles.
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
          URL safety (http/https only).
        </p>
        <textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={4}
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
          {parseResult && parseResult.valid.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => saveBulkMut.mutate()}
              disabled={saveBulkMut.isPending}
              className="min-h-11 rounded-xl border-2 border-emerald-600 font-bold text-emerald-700"
            >
              {saveBulkMut.isPending
                ? "Saving…"
                : `Apply ${parseResult.valid.length} Valid Row${parseResult.valid.length === 1 ? "" : "s"}`}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => exportLeadsMut.mutate()}
            disabled={exportLeadsMut.isPending}
            className="min-h-11 rounded-xl border-2 border-[#17142B] font-bold"
          >
            {exportLeadsMut.isPending ? "Exporting…" : "Export Leads CSV"}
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

      {/* Phase 6: API Keys CRUD */}
      <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#5738F5]" aria-hidden />
            <h2 className="text-lg font-black text-[#17142B]">API Keys</h2>
          </div>
          <Link
            to="/docs"
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-[#4328D9] hover:underline"
          >
            <Code2 className="h-4 w-4" aria-hidden />
            API Docs
          </Link>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            createKeyMut.mutate();
          }}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="text"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            placeholder="Key name (e.g. Production script)"
            className="min-h-11 flex-1 rounded-xl border-2 border-[#DDD3FF] bg-[#FBFAFF] px-3 text-sm"
            required
          />
          <Button
            type="submit"
            disabled={createKeyMut.isPending || !keyName.trim()}
            className="min-h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] font-bold text-white"
          >
            {createKeyMut.isPending ? "Creating…" : "Create Key"}
          </Button>
        </form>

        {newPlaintextKey && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-emerald-300 bg-emerald-50 p-3">
            <code className="break-all font-mono text-xs font-bold text-emerald-900">
              {newPlaintextKey}
            </code>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => copyText(newPlaintextKey, "API key")}
            >
              <Copy className="mr-1 h-3.5 w-3.5" aria-hidden />
              Copy once
            </Button>
          </div>
        )}

        <div className="mt-4 space-y-2">
          {(apiKeysQuery.data ?? []).length === 0 ? (
            <p className="text-xs text-[#6B6584]">No API keys yet.</p>
          ) : (
            (apiKeysQuery.data ?? []).map((k) => (
              <div
                key={k.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DDD3FF] bg-[#FBFAFF] p-3 text-xs"
              >
                <div>
                  <span className="font-bold text-[#17142B]">{k.name}</span>{" "}
                  <code className="text-[#4328D9]">{k.key_prefix}…</code> ·{" "}
                  <span className="text-[#4B4566]">
                    {k.scopes.join(", ")} · {k.rate_limit_per_min}/min
                  </span>
                </div>
                {k.revoked_at ? (
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-bold text-rose-700">
                    Revoked
                  </span>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => revokeKeyMut.mutate(k.id)}
                    disabled={revokeKeyMut.isPending}
                    className="h-9 border-rose-300 text-rose-700"
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Phase 7: Custom Domain DNS */}
      <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-[#5738F5]" aria-hidden />
          <h2 className="text-lg font-black text-[#17142B]">Custom Domain DNS</h2>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addDomainMut.mutate();
          }}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="links.yourdomain.com"
            className="min-h-11 flex-1 rounded-xl border-2 border-[#DDD3FF] bg-[#FBFAFF] px-3 text-sm"
            required
          />
          <Button
            type="submit"
            disabled={addDomainMut.isPending || !domainInput.trim()}
            className="min-h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] font-bold text-white"
          >
            {addDomainMut.isPending ? "Adding…" : "Add Domain"}
          </Button>
        </form>
        <div className="mt-4 space-y-2">
          {(domainsQuery.data ?? []).length === 0 ? (
            <p className="text-xs text-[#6B6584]">No custom domains added yet.</p>
          ) : (
            (domainsQuery.data ?? []).map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-[#DDD3FF] bg-[#FBFAFF] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#17142B]">{d.domain}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-bold ${
                      d.verified_at
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {d.verified_at ? "Verified" : "Pending DNS TXT"}
                  </span>
                  {!d.verified_at && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => verifyDomainMut.mutate(d.id)}
                      disabled={verifyDomainMut.isPending}
                      className="h-8 text-xs"
                    >
                      Verify DNS
                    </Button>
                  )}
                </div>
                <p className="mt-1 break-all font-mono text-[11px] text-[#4B4566]">
                  TXT: {d.txt_token}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Phase 8: Team Seats */}
      <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#5738F5]" aria-hidden />
          <h2 className="text-lg font-black text-[#17142B]">Team Seats</h2>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            inviteMut.mutate();
          }}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="teammate@example.com"
            className="min-h-11 flex-1 rounded-xl border-2 border-[#DDD3FF] bg-[#FBFAFF] px-3 text-sm"
            required
          />
          <select
            aria-label="Team member role"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as "admin" | "editor" | "viewer")}
            className="min-h-11 rounded-xl border-2 border-[#DDD3FF] bg-white px-3 text-sm font-semibold"
          >
            <option value="admin">Admin</option>
            <option value="editor">Editor</option>
            <option value="viewer">Viewer</option>
          </select>
          <Button
            type="submit"
            disabled={inviteMut.isPending || !inviteEmail.trim()}
            className="min-h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] font-bold text-white"
          >
            {inviteMut.isPending ? "Inviting…" : "Invite"}
          </Button>
        </form>
        <div className="mt-4 space-y-2">
          {(teamQuery.data ?? []).length === 0 ? (
            <p className="text-xs text-[#6B6584]">No team members invited yet.</p>
          ) : (
            (teamQuery.data ?? []).map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#DDD3FF] bg-[#FBFAFF] p-3 text-xs"
              >
                <span className="font-bold text-[#17142B]">{m.invited_email}</span>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#EEEAFE] px-2.5 py-0.5 font-bold text-[#4328D9] uppercase">
                    {m.role}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => revokeTeamMut.mutate(m.id)}
                    disabled={revokeTeamMut.isPending}
                    className="h-8 border-rose-300 text-xs text-rose-700"
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
