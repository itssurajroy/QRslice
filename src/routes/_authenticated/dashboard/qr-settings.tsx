import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Lock, Route as RouteIcon, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/lib/dashboard";
import { listMyQrAssignments } from "@/lib/qr-assignments.functions";
import { getQrAdvancedSettings, updateQrAdvancedSettings } from "@/lib/qr-advanced.functions";
import { panelHead } from "@/lib/metadata";

export const Route = createFileRoute("/_authenticated/dashboard/qr-settings")({
  head: () =>
    panelHead(
      "Advanced QR rules",
      "Configure passwords, expiry, scan limits, targeting rules, GA4, Meta Pixel, and UTM parameters.",
    ),
  component: QrAdvancedSettingsPage,
});

function QrAdvancedSettingsPage() {
  const profile = useProfile();
  const [selectedId, setSelectedId] = useState("");
  const [folder, setFolder] = useState("");
  const [tags, setTags] = useState("");
  const [password, setPassword] = useState("");
  const [oneTime, setOneTime] = useState(false);
  const [expiresAt, setExpiresAt] = useState("");
  const [maxScans, setMaxScans] = useState("");
  const [alerts, setAlerts] = useState(false);
  const [mobileUrl, setMobileUrl] = useState("");
  const [desktopUrl, setDesktopUrl] = useState("");
  const [ga4Id, setGa4Id] = useState("");
  const [pixelId, setPixelId] = useState("");
  const [utmSource, setUtmSource] = useState("");
  const [utmMedium, setUtmMedium] = useState("");
  const [utmCampaign, setUtmCampaign] = useState("");

  const listQuery = useQuery({
    queryKey: ["my-qr-assignments", profile.id],
    queryFn: () => listMyQrAssignments({ data: { profileId: profile.id } }),
  });

  const rows = listQuery.data?.status === "ok" ? listQuery.data.rows : [];
  const activeId = selectedId || rows[0]?.id || "";

  const loadMut = useMutation({
    mutationFn: (id: string) => getQrAdvancedSettings({ data: { id, profileId: profile.id } }),
    onSuccess: (s) => {
      setFolder(s.folder);
      setTags(s.tags.join(", "));
      setOneTime(s.oneTime);
      setExpiresAt(s.expiresAt ? s.expiresAt.slice(0, 16) : "");
      setMaxScans(s.maxScans ? String(s.maxScans) : "");
      setAlerts(s.scanAlertEmailEnabled);
      setMobileUrl(s.redirectRules.mobileUrl ?? "");
      setDesktopUrl(s.redirectRules.desktopUrl ?? "");
      setGa4Id(s.ga4MeasurementId);
      setPixelId(s.metaPixelId);
      setUtmSource(s.utmSource);
      setUtmMedium(s.utmMedium);
      setUtmCampaign(s.utmCampaign);
      setPassword("");
      toast.success(`Loaded settings for ${s.code}`);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not load QR settings."),
  });

  const saveMut = useMutation({
    mutationFn: () =>
      updateQrAdvancedSettings({
        data: {
          id: activeId,
          profileId: profile.id,
          folder,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          password: password || undefined,
          oneTime,
          expiresAt: expiresAt || null,
          maxScans: maxScans ? Number(maxScans) : null,
          scanAlertEmailEnabled: alerts,
          redirectRules: { mobileUrl, desktopUrl },
          ga4MeasurementId: ga4Id,
          metaPixelId: pixelId,
          utmSource,
          utmMedium,
          utmCampaign,
        },
      }),
    onSuccess: () => {
      setPassword("");
      toast.success("Advanced QR rules saved.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save settings."),
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#17142B]">Advanced QR rules</h1>
          <p className="mt-1 text-sm text-[#4B4566]">
            Access controls, device targeting, GA4/Meta Pixel, and UTM parameters.
          </p>
        </div>
        <Link
          to="/dashboard/dynamic-qr"
          className="inline-flex min-h-11 items-center rounded-xl border-2 border-[#17142B] bg-white px-4 text-sm font-bold text-[#17142B] shadow-[2px_2px_0_#5738F5]"
        >
          Back to Dynamic QR
        </Link>
      </header>

      {rows.length === 0 ? (
        <section className="rounded-2xl border-2 border-dashed border-[#C9BFFB] bg-[#FBFAFF] p-8 text-center">
          <p className="font-extrabold text-[#17142B]">No dynamic QR codes yet</p>
          <p className="mt-1 text-sm text-[#4B4566]">
            Claim a printed QR code first to configure advanced rules.
          </p>
        </section>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMut.mutate();
          }}
          className="space-y-6"
        >
          <section className="flex flex-col gap-3 rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="text-xs font-bold uppercase text-[#4328D9]">Select QR Code</label>
              <select
                value={activeId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border-2 border-[#DDD3FF] bg-white px-3 text-sm font-semibold"
              >
                {rows.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} {r.label ? `— ${r.label}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => loadMut.mutate(activeId)}
              disabled={loadMut.isPending || !activeId}
              className="min-h-11 rounded-xl border-2 border-[#17142B] font-bold"
            >
              {loadMut.isPending ? "Loading…" : "Load saved rules"}
            </Button>
          </section>

          <section className="space-y-4 rounded-2xl border-2 border-[#E4DEFF] bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-black text-[#17142B]">
              <Lock className="h-4 w-4 text-[#5738F5]" aria-hidden />
              Access Controls &amp; Organization (Phases 2–3)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                placeholder="Folder (e.g. Cafe Tables)"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="Tags (comma-separated)"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Set new password (optional)"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
              <input
                type="number"
                min={1}
                value={maxScans}
                onChange={(e) => setMaxScans(e.target.value)}
                placeholder="Max scan limit (optional)"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                aria-label="Expiry date and time"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
              <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-[#17142B]">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={oneTime}
                    onChange={(e) => setOneTime(e.target.checked)}
                  />
                  One-time QR
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={alerts}
                    onChange={(e) => setAlerts(e.target.checked)}
                  />
                  Scan email alerts
                </label>
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border-2 border-[#E4DEFF] bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-black text-[#17142B]">
              <RouteIcon className="h-4 w-4 text-[#5738F5]" aria-hidden />
              Device Targeting (Phase 4)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={mobileUrl}
                onChange={(e) => setMobileUrl(e.target.value)}
                placeholder="Mobile URL (https://...)"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
              <input
                value={desktopUrl}
                onChange={(e) => setDesktopUrl(e.target.value)}
                placeholder="Desktop URL (https://...)"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border-2 border-[#E4DEFF] bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-black text-[#17142B]">
              <Sparkles className="h-4 w-4 text-[#5738F5]" aria-hidden />
              Tracking &amp; UTM (Phase 5)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={ga4Id}
                onChange={(e) => setGa4Id(e.target.value)}
                placeholder="GA4 Measurement ID (G-...)"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
              <input
                value={pixelId}
                onChange={(e) => setPixelId(e.target.value)}
                placeholder="Meta Pixel ID (digits)"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
              <input
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                placeholder="utm_source"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
              <input
                value={utmMedium}
                onChange={(e) => setUtmMedium(e.target.value)}
                placeholder="utm_medium"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm"
              />
              <input
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="utm_campaign"
                className="min-h-11 rounded-xl border-2 border-[#DDD3FF] px-3 text-sm sm:col-span-2"
              />
            </div>
          </section>

          <Button
            type="submit"
            disabled={saveMut.isPending || !activeId}
            className="min-h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-6 font-bold text-white shadow-[3px_3px_0_#17142B]"
          >
            {saveMut.isPending ? "Saving…" : "Save Advanced Rules"}
          </Button>
        </form>
      )}
    </div>
  );
}
