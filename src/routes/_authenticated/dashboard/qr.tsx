import { panelHead } from "@/lib/metadata";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, lazy, Suspense } from "react";
import { toast } from "sonner";
import {
  QrCode,
  Plus,
  Copy,
  Check,
  ExternalLink,
  Pencil,
  Trash2,
  Download,
  Sparkles,
  RefreshCw,
  Sliders,
  AlertCircle,
  Eye,
  Link as LinkIcon,
  Image as ImageIcon,
  BarChart3,
  ChevronDown,
  Layers,
  Globe,
  Printer,
  Megaphone,
  Tag,
  Filter,
} from "lucide-react";
const LazyQrTimelineChart = lazy(async () => {
  const { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } =
    await import("recharts");
  return {
    default: function QrTimelineChart({
      data,
      statsDays,
    }: {
      data: Array<{ date: string; scans: number }>;
      statsDays: number;
    }) {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              fontSize={10}
              tickFormatter={(val) => (statsDays === 1 ? val.slice(11) : val.slice(5))}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              fontSize={10}
              width={24}
            />
            <Tooltip />
            <Bar dataKey="scans" name="Scans" fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      );
    },
  };
});
import { supabase } from "@/integrations/supabase/client";
import { useProfile, dynamicQrsQuery } from "@/lib/dashboard";
import { Card, ProBadge } from "@/components/dashboard/ProBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  downloadQrPng,
  downloadQrSvg,
  renderCompositeQrPng,
  copyQrImageToClipboard,
} from "@/lib/qr-engine";
import {
  validateQrSlug,
  generateRandomSlug,
  createDynamicQrFn,
  updateDynamicQrFn,
  deleteDynamicQrFn,
  getQrAnalytics,
  formatRelativeTime,
} from "@/lib/qr.functions";
import {
  listCampaignsFn,
  createCampaignFn,
  updateCampaignFn,
  deleteCampaignFn,
  assignQrToCampaignFn,
} from "@/lib/campaign.functions";
import { calculateCampaignAggregations, generateCampaignSlug } from "@/lib/campaigns";
import type { DynamicQr, DynamicQrStyle, Campaign } from "@/lib/types";
import { PUBLIC_HOST, publicUrl } from "@/lib/validation";
import { isPaid } from "@/lib/plans";
import { CheckoutModal } from "@/components/dashboard/CheckoutModal";

export const Route = createFileRoute("/_authenticated/dashboard/qr")({
  head: () => panelHead("QR Studio", "Manage creator profile QR and dynamic redirect codes."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-64 rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  ),
  component: CreatorQrStudioPage,
});

const PALETTES = [
  { name: "Brand Purple", dark: "#5738F5", light: "#FFFFFF" },
  { name: "Deep Ink", dark: "#2E1065", light: "#EDE9FE" },
  { name: "Slate", dark: "#0F172A", light: "#F8FAFC" },
  { name: "Emerald", dark: "#065F46", light: "#ECFDF5" },
  { name: "Monochrome", dark: "#000000", light: "#FFFFFF" },
];

const FRAME_PRESETS = [
  { id: "scan", label: "SCAN ME" },
  { id: "visit", label: "VISIT WEBSITE" },
  { id: "follow", label: "FOLLOW ME" },
  { id: "custom", label: "Custom Label" },
];

const FRAME_TEMPLATES = [
  { id: "banner-top" as const, label: "Top Banner" },
  { id: "banner-bottom" as const, label: "Bottom Banner" },
  { id: "none" as const, label: "No Frame" },
];

function CreatorQrStudioPage() {
  const profile = useProfile();
  const qc = useQueryClient();
  const isPaidUser = isPaid(profile.plan);
  const isBusiness = profile.plan === "business";
  const qrs = useQuery({
    ...dynamicQrsQuery(profile.id),
    enabled: isBusiness,
  });

  // Profile QR state
  const [profileColor, setProfileColor] = useState(profile.qr_color || "#2E1065");
  const [profileFrame, setProfileFrame] = useState("SCAN ME");
  const [profileFrameStyle, setProfileFrameStyle] = useState<
    "banner-top" | "banner-bottom" | "none"
  >("banner-top");
  const [profileQrPng, setProfileQrPng] = useState<string | null>(null);
  const [profileQrLoading, setProfileQrLoading] = useState(false);
  const [copiedProfile, setCopiedProfile] = useState(false);

  // Dynamic QR create dialog state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDest, setNewDest] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newColor, setNewColor] = useState("#5738F5");
  const [newFrameStyle, setNewFrameStyle] = useState<"banner-top" | "banner-bottom" | "none">(
    "banner-top",
  );
  const [newFrameLabel, setNewFrameLabel] = useState("SCAN ME");
  const [customFrameText, setCustomFrameText] = useState("");
  const [newLogoUrl, setNewLogoUrl] = useState("");
  const [newLogoHalo, setNewLogoHalo] = useState<"circle" | "square">("circle");
  const [createBusy, setCreateBusy] = useState(false);
  const [modalPreviewPng, setModalPreviewPng] = useState<string | null>(null);

  // Inline destination edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUrl, setEditUrl] = useState("");
  const [editBusy, setEditBusy] = useState(false);

  // Delete dialog state
  const [qrToDelete, setQrToDelete] = useState<DynamicQr | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Copied slugs
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Print Export Resolution state for Profile QR
  const [profileResolution, setProfileResolution] = useState<512 | 1024 | 2048 | "svg">(
    isPaid(profile.plan) ? 1024 : 512,
  );

  // Quick Stats Modal state for dynamic QRs
  const [selectedQrForStats, setSelectedQrForStats] = useState<DynamicQr | null>(null);
  const [statsDays, setStatsDays] = useState<number>(7);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const quickStatsQuery = useQuery({
    queryKey: ["qr-quick-stats", profile.id, selectedQrForStats?.id, statsDays],
    enabled: !!selectedQrForStats,
    queryFn: async () => {
      return getQrAnalytics({
        data: {
          profileId: profile.id,
          qrId: selectedQrForStats!.id,
          days: statsDays,
          granularity: statsDays === 1 ? "hour" : "day",
        },
      });
    },
  });

  // Campaigns query & state
  const campaigns = useQuery({
    queryKey: ["campaigns", profile.id],
    queryFn: () => listCampaignsFn({ data: { profileId: profile.id } }),
    enabled: isBusiness,
  });
  const [selectedCampaignFilter, setSelectedCampaignFilter] = useState<string>("all");
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Partial<Campaign> | null>(null);
  const [campaignToDelete, setCampaignToDelete] = useState<Campaign | null>(null);
  const [newCampaignId, setNewCampaignId] = useState<string>("");

  const campaignMetrics = calculateCampaignAggregations(campaigns.data ?? [], qrs.data ?? []);

  const filteredQrs = (qrs.data ?? []).filter((qr) => {
    if (selectedCampaignFilter === "all") return true;
    if (selectedCampaignFilter === "none") return !qr.campaign_id;
    return qr.campaign_id === selectedCampaignFilter;
  });

  async function handleAssignCampaign(qr: DynamicQr, campaignId: string | null) {
    try {
      await assignQrToCampaignFn({
        data: {
          qrId: qr.id,
          profileId: profile.id,
          campaignId,
        },
      });
      await qc.invalidateQueries({ queryKey: ["dynamic_qrs", profile.id] });
      await qc.invalidateQueries({ queryKey: ["campaigns", profile.id] });
      toast.success("Campaign updated for QR");
    } catch (err: any) {
      toast.error(err.message || "Failed to assign campaign");
    }
  }

  async function handleDeleteCampaign(campaign: Campaign) {
    try {
      await deleteCampaignFn({
        data: {
          id: campaign.id,
          profileId: profile.id,
        },
      });
      await qc.invalidateQueries({ queryKey: ["campaigns", profile.id] });
      await qc.invalidateQueries({ queryKey: ["dynamic_qrs", profile.id] });
      setCampaignToDelete(null);
      if (selectedCampaignFilter === campaign.id) {
        setSelectedCampaignFilter("all");
      }
      toast.success("Campaign deleted");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete campaign");
    }
  }

  const profileUrl = publicUrl(profile.username);

  function handleExportProfile(res: 512 | 1024 | 2048 | "svg") {
    if (!isPaid(profile.plan) && res !== 512) {
      toast.info("Pro plan required — upgrade to unlock high-resolution and SVG exports.");
      setCheckoutOpen(true);
      return;
    }
    if (res === "svg") {
      downloadQrSvg({
        payload: profileUrl,
        darkColor: profileColor,
        frameLabel: profileFrameStyle !== "none" ? profileFrame || undefined : undefined,
        frameStyle: profileFrameStyle,
        customLogoUrl: "/logo-icon.png",
        logoHaloShape: "circle",
        fileName: `qrslice-${profile.username}.svg`,
        width: 512,
      });
      toast.success("QR code downloaded");
    } else {
      downloadQrPng({
        payload: profileUrl,
        darkColor: profileColor,
        frameLabel: profileFrameStyle !== "none" ? profileFrame || undefined : undefined,
        frameStyle: profileFrameStyle,
        customLogoUrl: "/logo-icon.png",
        logoHaloShape: "circle",
        fileName: `qrslice-${profile.username}-${res}px.png`,
        width: res,
      });
      toast.success("QR code downloaded");
    }
  }

  function handleExportDynamicQr(qr: DynamicQr, res: 512 | 1024 | 2048 | "svg") {
    if (!isPaid(profile.plan) && res !== 512) {
      toast.info("Pro plan required — upgrade to unlock high-resolution and SVG exports.");
      setCheckoutOpen(true);
      return;
    }
    const qrStyle = (qr.qr_style || {}) as Record<string, string>;
    const redirectUrl = `https://${PUBLIC_HOST}/r/${qr.code}`;
    const itemDarkColor = qrStyle["darkColor"] || "#2E1065";
    const itemFrameLabel = qrStyle["frameLabel"] || "";
    const itemFrameStyle =
      (qrStyle["frameStyle"] as any) || (itemFrameLabel ? "banner-top" : "none");
    const itemLogoUrl = qrStyle["logoUrl"] || undefined;
    const itemLogoHalo = (qrStyle["logoHaloShape"] as any) || "circle";

    if (res === "svg") {
      downloadQrSvg({
        payload: redirectUrl,
        darkColor: itemDarkColor,
        frameLabel: itemFrameLabel || undefined,
        frameStyle: itemFrameStyle,
        customLogoUrl: itemLogoUrl,
        logoHaloShape: itemLogoHalo,
        fileName: `qr-${qr.code}.svg`,
        width: 512,
      });
    } else {
      downloadQrPng({
        payload: redirectUrl,
        darkColor: itemDarkColor,
        frameLabel: itemFrameLabel || undefined,
        frameStyle: itemFrameStyle,
        customLogoUrl: itemLogoUrl,
        logoHaloShape: itemLogoHalo,
        fileName: `qr-${qr.code}-${res}px.png`,
        width: res,
      });
    }
  }

  // Update profile QR preview
  useEffect(() => {
    let alive = true;
    setProfileQrLoading(true);
    renderCompositeQrPng({
      payload: profileUrl,
      darkColor: profileColor,
      lightColor: "#FFFFFF",
      frameLabel: profileFrameStyle !== "none" ? profileFrame || undefined : undefined,
      frameStyle: profileFrameStyle,
      customLogoUrl: "/logo-icon.png",
      logoHaloShape: "circle",
      width: 1024,
    })
      .then((png) => {
        if (!alive) return;
        setProfileQrPng(png);
        setProfileQrLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setProfileQrLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [profileUrl, profileColor, profileFrame, profileFrameStyle]);

  // Compute active label for modal
  const effectiveModalFrameLabel =
    newFrameStyle === "none"
      ? ""
      : newFrameLabel === "custom"
        ? customFrameText.trim()
        : newFrameLabel;

  // Update modal preview QR
  useEffect(() => {
    if (!isCreateOpen) return;
    let alive = true;
    const previewTarget = newSlug.trim()
      ? `https://${PUBLIC_HOST}/r/${newSlug.trim()}`
      : `https://${PUBLIC_HOST}/r/demo`;

    renderCompositeQrPng({
      payload: previewTarget,
      darkColor: newColor,
      lightColor: "#FFFFFF",
      frameLabel: effectiveModalFrameLabel || undefined,
      frameStyle: newFrameStyle,
      customLogoUrl: newLogoUrl.trim() || undefined,
      logoHaloShape: newLogoHalo,
      width: 512,
    })
      .then((png) => {
        if (!alive) return;
        setModalPreviewPng(png);
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, [
    isCreateOpen,
    newSlug,
    newColor,
    newFrameStyle,
    effectiveModalFrameLabel,
    newLogoUrl,
    newLogoHalo,
  ]);

  // Open create modal with auto slug
  function handleOpenCreate() {
    if (profile.plan !== "business") {
      toast.info(
        "Dynamic QR codes with editable redirect targets and scan tracking are a Business feature.",
      );
      setCheckoutOpen(true);
      return;
    }
    setNewTitle("My Dynamic QR");
    setNewDest("https://");
    setNewSlug(generateRandomSlug(7));
    setNewColor("#5738F5");
    setNewFrameStyle("banner-top");
    setNewFrameLabel("SCAN ME");
    setCustomFrameText("");
    setNewLogoUrl("");
    setNewLogoHalo("circle");
    setNewCampaignId(
      selectedCampaignFilter !== "all" && selectedCampaignFilter !== "none"
        ? selectedCampaignFilter
        : "",
    );
    setIsCreateOpen(true);
  }

  function handleOpenCampaign() {
    if (profile.plan !== "business") {
      toast.info("Marketing campaigns with UTM tracking are a Business feature.");
      setCheckoutOpen(true);
      return;
    }
    setEditingCampaign({});
    setIsCampaignModalOpen(true);
  }

  // Handle create submit
  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    const slugCheck = validateQrSlug(newSlug);
    if (!slugCheck.ok) {
      toast.error(slugCheck.message);
      return;
    }
    if (!newDest.trim() || !/^https?:\/\/.+/i.test(newDest.trim())) {
      toast.error("Please enter a valid destination URL (http:// or https://)");
      return;
    }

    setCreateBusy(true);
    try {
      const qrStyle: DynamicQrStyle = {
        darkColor: newColor,
        lightColor: "#FFFFFF",
        frameStyle: newFrameStyle,
        frameLabel: effectiveModalFrameLabel || "",
        logoUrl: newLogoUrl.trim() || undefined,
        logoHaloShape: newLogoHalo,
      };

      await createDynamicQrFn({
        data: {
          profileId: profile.id,
          code: newSlug.trim(),
          destinationUrl: newDest.trim(),
          title: newTitle.trim() || "Untitled QR",
          campaignId: newCampaignId ? newCampaignId : null,
          qrStyle: qrStyle as Record<string, unknown>,
        },
      });

      await qc.invalidateQueries({ queryKey: ["dynamic_qrs", profile.id] });
      await qc.invalidateQueries({ queryKey: ["campaigns", profile.id] });
      setIsCreateOpen(false);
      toast.success("Dynamic QR created successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to create dynamic QR");
    } finally {
      setCreateBusy(false);
    }
  }

  // Handle toggle active/paused
  async function handleToggleActive(qr: DynamicQr, nextActive: boolean) {
    try {
      await updateDynamicQrFn({
        data: {
          id: qr.id,
          profileId: profile.id,
          isActive: nextActive,
        },
      });
      await qc.invalidateQueries({ queryKey: ["dynamic_qrs", profile.id] });
      toast.success(nextActive ? "QR code activated" : "QR code paused");
    } catch (err: any) {
      toast.error(err.message || "Failed to update status");
    }
  }

  // Handle save inline destination edit
  async function handleSaveDestination(qr: DynamicQr) {
    const url = editUrl.trim();
    if (!/^https?:\/\/.+/i.test(url)) {
      toast.error("Enter a valid URL starting with http:// or https://");
      return;
    }

    setEditBusy(true);
    try {
      await updateDynamicQrFn({
        data: {
          id: qr.id,
          profileId: profile.id,
          destinationUrl: url,
        },
      });
      await qc.invalidateQueries({ queryKey: ["dynamic_qrs", profile.id] });
      setEditingId(null);
      toast.success("Destination updated! Prints will redirect to the new URL immediately.");
    } catch (err: any) {
      toast.error(err.message || "Failed to update destination");
    } finally {
      setEditBusy(false);
    }
  }

  // Handle delete
  async function handleDeleteQr() {
    if (!qrToDelete) return;
    setDeleteBusy(true);
    try {
      await deleteDynamicQrFn({
        data: {
          id: qrToDelete.id,
          profileId: profile.id,
        },
      });
      await qc.invalidateQueries({ queryKey: ["dynamic_qrs", profile.id] });
      setQrToDelete(null);
      toast.success("Dynamic QR deleted");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete QR");
    } finally {
      setDeleteBusy(false);
    }
  }

  const slugValidation = validateQrSlug(newSlug);

  return (
    <div className="space-y-8 sm:p-2 max-w-6xl min-w-0">
      {/* Studio Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Creator Studio
          </span>
          <h1 className="text-2xl font-black text-violet-ink sm:text-3xl">QR Studio</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate printable profile codes and manage dynamic QR links that you can redirect on
            the fly.
          </p>
        </div>
        <Button
          onClick={handleOpenCreate}
          size="lg"
          className="gap-2 rounded-2xl font-bold shadow-md shadow-primary/20"
        >
          <Plus className="h-4 w-4" />
          Create Dynamic QR
          {!isBusiness && <ProBadge label="Business" />}
        </Button>
      </div>

      {/* 1. Default Profile QR Section */}
      <Card
        title="Profile QR Code"
        desc="Your permanent profile QR code. Points directly to your bio page and never changes."
      >
        <div className="grid gap-6 lg:grid-cols-12 items-center">
          {/* Settings Left Column */}
          <div className="space-y-5 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span
                  id="profile-qr-color-label"
                  className="text-xs font-bold text-foreground block uppercase tracking-wider"
                >
                  QR Accent Colour
                </span>
                {!isPaid(profile.plan) && <ProBadge />}
              </div>
              <div
                role="group"
                aria-labelledby="profile-qr-color-label"
                className="flex flex-wrap gap-2"
              >
                {PALETTES.map((p) => {
                  const isDefault = p.dark.toLowerCase() === "#2e1065";
                  const locked = !isPaid(profile.plan) && !isDefault;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        if (locked) {
                          toast.info(
                            "Pro plan required — upgrade to unlock custom QR accent colors.",
                          );
                          setCheckoutOpen(true);
                          return;
                        }
                        setProfileColor(p.dark);
                      }}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                        profileColor.toLowerCase() === p.dark.toLowerCase()
                          ? "border-primary bg-primary/10 text-primary font-bold shadow-2xs"
                          : "border-border hover:bg-pale text-muted-foreground"
                      } ${locked ? "opacity-70" : ""}`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/10"
                        style={{ background: p.dark }}
                      />
                      {p.name}
                      {locked && <span className="text-[10px] text-primary font-bold">Pro</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span
                id="profile-frame-template-label"
                className="text-xs font-bold text-foreground mb-2 block uppercase tracking-wider"
              >
                Frame Template
              </span>
              <div
                role="group"
                aria-labelledby="profile-frame-template-label"
                className="flex flex-wrap gap-2"
              >
                {FRAME_TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setProfileFrameStyle(t.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      profileFrameStyle === t.id
                        ? "border-primary bg-primary text-primary-foreground font-bold shadow-2xs"
                        : "border-border hover:bg-pale text-muted-foreground"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {profileFrameStyle !== "none" && (
              <div>
                <span
                  id="profile-cta-label"
                  className="text-xs font-bold text-foreground mb-2 block uppercase tracking-wider"
                >
                  Call-to-Action Label
                </span>
                <div
                  role="group"
                  aria-labelledby="profile-cta-label"
                  className="flex flex-wrap gap-2"
                >
                  {FRAME_PRESETS.filter((f) => f.id !== "custom").map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setProfileFrame(f.label)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        profileFrame === f.label
                          ? "border-primary bg-primary text-primary-foreground font-bold shadow-2xs"
                          : "border-border hover:bg-pale text-muted-foreground"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 rounded-xl bg-pale p-3 text-xs text-muted-foreground border border-border">
              <LinkIcon className="h-4 w-4 shrink-0 text-primary" />
              <span className="font-mono truncate">{profileUrl}</span>
            </div>

            {/* Print Export Resolution Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span
                  id="profile-export-resolution-label"
                  className="text-xs font-bold text-foreground block uppercase tracking-wider"
                >
                  Print Export Resolution
                </span>
                {!isPaid(profile.plan) && <ProBadge />}
              </div>
              <div
                role="group"
                aria-labelledby="profile-export-resolution-label"
                className="flex flex-wrap gap-2"
              >
                {[
                  { id: 512 as const, label: "Standard (512px)", pro: false },
                  { id: 1024 as const, label: "High-Res (1024px)", pro: true },
                  { id: 2048 as const, label: "Print-Ready (2048px)", pro: true },
                  { id: "svg" as const, label: "Infinite Vector SVG", pro: true },
                ].map((r) => {
                  const locked = !isPaid(profile.plan) && r.pro;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        if (locked) {
                          toast.info(
                            "Pro plan required — upgrade to unlock high-resolution and SVG exports.",
                          );
                          setCheckoutOpen(true);
                          return;
                        }
                        setProfileResolution(r.id);
                      }}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        profileResolution === r.id
                          ? "border-primary bg-primary text-primary-foreground font-bold shadow-2xs"
                          : "border-border hover:bg-pale text-muted-foreground"
                      } ${locked ? "opacity-70" : ""}`}
                    >
                      {r.label}
                      {locked && (
                        <span className="ml-1.5 text-[10px] text-primary font-bold">Pro</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Download Buttons */}
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                onClick={() => handleExportProfile(profileResolution)}
                className="gap-2 rounded-xl font-bold shadow-sm"
              >
                <Download className="h-4 w-4" />
                Download{" "}
                {profileResolution === "svg" ? "Vector SVG" : `PNG (${profileResolution}px)`}
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-1.5 rounded-xl font-semibold">
                    <Printer className="h-4 w-4" />
                    All Resolutions
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem onClick={() => handleExportProfile(512)}>
                    Standard (512px PNG)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExportProfile(1024)}>
                    High-Res (1024px PNG)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExportProfile(2048)}>
                    Print-Ready (2048px PNG)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExportProfile("svg")}>
                    Infinite Vector SVG
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                variant="outline"
                onClick={async () => {
                  if (!profileQrPng) return;
                  const ok = await copyQrImageToClipboard(profileQrPng);
                  if (ok) {
                    setCopiedProfile(true);
                    toast.success("Copied to clipboard!");
                    setTimeout(() => setCopiedProfile(false), 2000);
                  }
                }}
                className="gap-1.5 rounded-xl font-semibold"
              >
                {copiedProfile ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copiedProfile ? "Copied" : "Copy Image"}
              </Button>
            </div>
          </div>

          {/* Preview Right Column */}
          <div className="flex justify-center lg:col-span-5">
            <div className="flex flex-col items-center rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="relative flex h-56 w-56 items-center justify-center overflow-hidden rounded-xl bg-white shadow-inner p-2">
                {profileQrLoading ? (
                  <RefreshCw className="h-8 w-8 animate-spin text-primary" />
                ) : profileQrPng ? (
                  <img
                    src={profileQrPng}
                    alt="Profile QR code"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Skeleton className="h-48 w-48 rounded-lg" />
                )}
              </div>
              <p className="mt-2 text-center text-[11px] font-bold text-muted-foreground tracking-wider uppercase">
                Profile QR Preview
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* 2. Campaigns & UTM Tracking */}
      <Card
        title={`Marketing Campaigns (${campaigns.data?.length ?? 0})`}
        desc="Organize your dynamic QRs into marketing campaigns with automatic UTM parameter injection for analytics tracking."
        action={
          <Button size="sm" onClick={handleOpenCampaign} className="gap-1.5 text-xs font-bold">
            <Plus className="h-3.5 w-3.5" />
            New Campaign
            {!isBusiness && <ProBadge label="Business" />}
          </Button>
        }
      >
        {campaigns.isLoading ? (
          <Skeleton className="h-28 w-full rounded-2xl" />
        ) : !campaignMetrics.length ? (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center bg-background/50">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Megaphone className="h-5 w-5" />
            </div>
            <p className="font-bold text-sm text-foreground">No campaigns created yet</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
              Group your flyer, packaging, and promo QRs under a campaign to automatically append
              UTM parameters (source, medium, campaign) into target links.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={handleOpenCampaign}
              className="mt-3 gap-1.5 text-xs font-bold"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Campaign
              {!isBusiness && <ProBadge label="Business" />}
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {campaignMetrics.map((c) => (
              <div
                key={c.id}
                className={`rounded-2xl border p-4 transition ${
                  selectedCampaignFilter === c.id
                    ? "border-primary bg-primary/5 shadow-xs"
                    : "border-border bg-card hover:border-primary/40"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-foreground truncate">{c.name}</h4>
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                        {c.totalScans} {c.totalScans === 1 ? "scan" : "scans"}
                      </span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {c.qrCount} {c.qrCount === 1 ? "QR" : "QRs"}
                      </span>
                    </div>
                    {c.description && (
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-1">
                        {c.description}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-1.5 flex-wrap text-[11px] text-muted-foreground font-mono">
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                        utm_campaign={c.utm_campaign || c.slug}
                      </span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                        utm_source={c.utm_source || "qrslice"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Edit campaign ${c.name}`}
                      className="h-7 w-7 text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        setEditingCampaign(c);
                        setIsCampaignModalOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete campaign ${c.name}`}
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => setCampaignToDelete(c)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-2.5">
                  <span className="text-[11px] text-muted-foreground">
                    Filter QRs by this campaign
                  </span>
                  <Button
                    size="sm"
                    variant={selectedCampaignFilter === c.id ? "default" : "outline"}
                    className="h-6 rounded-lg px-2.5 text-[11px] font-bold"
                    onClick={() =>
                      setSelectedCampaignFilter(selectedCampaignFilter === c.id ? "all" : c.id)
                    }
                  >
                    {selectedCampaignFilter === c.id ? "Filtered ✓" : `View QRs (${c.qrCount})`}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 3. Dynamic QRs Section */}
      <Card
        title={`Dynamic QR Codes (${qrs.data?.length ?? 0})`}
        desc="Reprint-safe dynamic QR codes. Update your target destination link whenever you want without changing printed materials."
        action={
          <Button onClick={handleOpenCreate} size="sm" className="gap-1.5 text-xs font-bold">
            <Plus className="h-3.5 w-3.5" />
            New Dynamic QR
            {!isBusiness && <ProBadge label="Business" />}
          </Button>
        }
      >
        {/* Campaign Filter Chips */}
        {Boolean(campaignMetrics.length) && (
          <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-xs font-bold text-muted-foreground flex items-center gap-1 shrink-0">
              <Filter className="h-3 w-3" /> Filter:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCampaignFilter("all")}
              className={`rounded-full px-3 py-1 text-xs font-bold transition shrink-0 ${
                selectedCampaignFilter === "all"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              All QRs ({(qrs.data ?? []).length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedCampaignFilter("none")}
              className={`rounded-full px-3 py-1 text-xs font-bold transition shrink-0 ${
                selectedCampaignFilter === "none"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              Unassigned ({(qrs.data ?? []).filter((q) => !q.campaign_id).length})
            </button>
            {campaignMetrics.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCampaignFilter(c.id)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition shrink-0 ${
                  selectedCampaignFilter === c.id
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {c.name} ({c.qrCount})
              </button>
            ))}
          </div>
        )}

        {qrs.isLoading ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        ) : !qrs.data || qrs.data.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center bg-background/50">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-lavender/50 text-primary">
              <QrCode className="h-7 w-7" />
            </div>
            <h3 className="font-bold text-base text-foreground">No dynamic QR codes yet</h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground leading-relaxed">
              Create your first dynamic QR code to launch flyers, packaging, event banners, or store
              signs that can be redirected instantly at any time.
            </p>
            <Button onClick={handleOpenCreate} className="mt-4 gap-2 rounded-xl text-xs font-bold">
              <Plus className="h-4 w-4" />
              Create First Dynamic QR
              {!isBusiness && <ProBadge label="Business" />}
            </Button>
          </div>
        ) : !filteredQrs.length ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No dynamic QR codes match the selected campaign filter.{" "}
            <button
              type="button"
              onClick={() => setSelectedCampaignFilter("all")}
              className="font-bold text-primary hover:underline ml-1"
            >
              Show all QRs
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQrs.map((qr) => (
              <DynamicQrItemRow
                key={qr.id}
                qr={qr}
                campaigns={campaigns.data ?? []}
                isEditing={editingId === qr.id}
                editUrl={editUrl}
                editBusy={editBusy}
                copiedSlug={copiedSlug}
                onCopySlug={(id, url) => {
                  navigator.clipboard.writeText(url);
                  setCopiedSlug(id);
                  toast.success("Short link copied!");
                  setTimeout(() => setCopiedSlug(null), 2000);
                }}
                onStartEdit={(qr) => {
                  setEditingId(qr.id);
                  setEditUrl(qr.destination_url);
                }}
                onCancelEdit={() => setEditingId(null)}
                onEditUrlChange={setEditUrl}
                onSaveEdit={handleSaveDestination}
                onToggleActive={handleToggleActive}
                onDelete={(qr) => setQrToDelete(qr)}
                onOpenStats={(qr) => setSelectedQrForStats(qr)}
                onExport={(qr, res) => handleExportDynamicQr(qr, res)}
                onAssignCampaign={handleAssignCampaign}
              />
            ))}
          </div>
        )}
      </Card>

      {/* Create Dynamic QR Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <QrCode className="h-5 w-5 text-primary" />
              Create Dynamic QR Code
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="dynamic-qr-title" className="text-xs font-bold text-foreground">
                  QR Title
                </label>
                <Input
                  id="dynamic-qr-title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Summer Promo Flyer"
                  maxLength={60}
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="dynamic-qr-dest" className="text-xs font-bold text-foreground">
                  Destination URL
                </label>
                <Input
                  id="dynamic-qr-dest"
                  value={newDest}
                  onChange={(e) => setNewDest(e.target.value)}
                  placeholder="https://yourbrand.com/landing"
                  type="url"
                  required
                />
                <p className="text-[11px] text-muted-foreground">
                  You can edit this destination at any time without reprinting.
                </p>
              </div>

              {/* Slug with Auto Generator */}
              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="dynamic-qr-slug" className="text-xs font-bold text-foreground">
                    Custom Short Slug
                  </label>
                  <button
                    type="button"
                    onClick={() => setNewSlug(generateRandomSlug(7))}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" /> Auto-generate
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-xl border border-border bg-pale px-3 py-2 text-xs font-mono text-muted-foreground">
                    /r/
                  </span>
                  <Input
                    id="dynamic-qr-slug"
                    value={newSlug}
                    onChange={(e) =>
                      setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))
                    }
                    placeholder="my-link"
                    className="font-mono text-xs"
                    maxLength={32}
                    required
                  />
                </div>
                {!slugValidation.ok && (
                  <p className="text-[11px] text-destructive font-medium">
                    {slugValidation.message}
                  </p>
                )}
              </div>

              {/* Campaign Assignment */}
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="dynamic-qr-campaign" className="text-xs font-bold text-foreground">
                  Marketing Campaign (Optional)
                </label>
                <select
                  id="dynamic-qr-campaign"
                  value={newCampaignId}
                  onChange={(e) => setNewCampaignId(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">None (Standard Dynamic QR)</option>
                  {(campaigns.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.utm_campaign || c.slug})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-muted-foreground">
                  Assigning to a campaign automatically injects UTM parameters (utm_source,
                  utm_medium, utm_campaign) into the target link.
                </p>
              </div>

              {/* Style Options */}
              <div className="space-y-1.5 sm:col-span-2">
                <span
                  id="dynamic-qr-color-label"
                  className="text-xs font-bold text-foreground block"
                >
                  QR Accent Colour
                </span>
                <div
                  role="group"
                  aria-labelledby="dynamic-qr-color-label"
                  className="flex flex-wrap gap-2"
                >
                  {PALETTES.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setNewColor(p.dark)}
                      className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium transition ${
                        newColor === p.dark
                          ? "border-primary bg-primary/10 text-primary font-bold shadow-2xs"
                          : "border-border hover:bg-pale text-muted-foreground"
                      }`}
                    >
                      <span className="h-3 w-3 rounded-full" style={{ background: p.dark }} />
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Frame Style Template */}
              <div className="space-y-1.5 sm:col-span-2">
                <span
                  id="dynamic-qr-frame-label"
                  className="text-xs font-bold text-foreground block"
                >
                  Frame Style Template
                </span>
                <div
                  role="group"
                  aria-labelledby="dynamic-qr-frame-label"
                  className="flex flex-wrap gap-2"
                >
                  {FRAME_TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setNewFrameStyle(t.id)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        newFrameStyle === t.id
                          ? "border-primary bg-primary text-primary-foreground font-bold shadow-2xs"
                          : "border-border hover:bg-pale text-muted-foreground"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Frame Label */}
              {newFrameStyle !== "none" && (
                <div className="space-y-1.5 sm:col-span-2">
                  <span
                    id="dynamic-qr-cta-label"
                    className="text-xs font-bold text-foreground block"
                  >
                    Call-to-Action Label
                  </span>
                  <div
                    role="group"
                    aria-labelledby="dynamic-qr-cta-label"
                    className="flex flex-wrap gap-2 mb-2"
                  >
                    {FRAME_PRESETS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setNewFrameLabel(f.id === "custom" ? "custom" : f.label)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          newFrameLabel === f.label ||
                          (f.id === "custom" && newFrameLabel === "custom")
                            ? "border-primary bg-primary text-primary-foreground font-bold shadow-2xs"
                            : "border-border hover:bg-pale text-muted-foreground"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {newFrameLabel === "custom" && (
                    <Input
                      aria-label="Custom Call-to-Action Label"
                      value={customFrameText}
                      onChange={(e) => setCustomFrameText(e.target.value)}
                      placeholder="e.g. GET 20% OFF"
                      className="text-xs"
                      maxLength={24}
                    />
                  )}
                </div>
              )}

              {/* Brand Logo URL (Optional) */}
              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="dynamic-qr-logo" className="text-xs font-bold text-foreground">
                    Center Logo Badge (Optional)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNewLogoUrl("/logo-icon.png");
                        setNewLogoHalo("circle");
                      }}
                      className="text-[11px] text-primary hover:underline font-semibold"
                    >
                      Use QRslice Logo
                    </button>
                    {newLogoUrl && (
                      <button
                        type="button"
                        onClick={() => setNewLogoUrl("")}
                        className="text-[11px] text-destructive hover:underline font-normal"
                      >
                        Clear logo
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    id="dynamic-qr-logo"
                    value={newLogoUrl}
                    onChange={(e) => setNewLogoUrl(e.target.value)}
                    placeholder="https://example.com/logo.png"
                    className="text-xs font-mono"
                    type="url"
                  />
                  {newLogoUrl && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setNewLogoHalo("circle")}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                          newLogoHalo === "circle"
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border"
                        }`}
                      >
                        Circle
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewLogoHalo("square")}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                          newLogoHalo === "square"
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border"
                        }`}
                      >
                        Square
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Live Preview Inside Modal */}
            {modalPreviewPng && (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-pale/40 p-4">
                <div className="h-44 w-44 overflow-hidden rounded-xl bg-white p-2 shadow-sm flex items-center justify-center">
                  <img
                    src={modalPreviewPng}
                    alt="QR code preview"
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Live Composite Preview
                </span>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                disabled={createBusy}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createBusy || !slugValidation.ok}
                className="gap-2 font-bold"
              >
                {createBusy ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Create Dynamic QR
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick Stats Modal */}
      <Dialog
        open={!!selectedQrForStats}
        onOpenChange={(open) => !open && setSelectedQrForStats(null)}
      >
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between pr-6">
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Quick Stats: {selectedQrForStats?.title}
              </DialogTitle>
            </div>
            <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground flex-wrap">
              <span className="font-mono font-semibold text-primary break-all">
                https://{PUBLIC_HOST}/r/{selectedQrForStats?.code}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `https://${PUBLIC_HOST}/r/${selectedQrForStats?.code}`,
                  );
                  toast.success("Short link copied!");
                }}
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 font-medium"
              >
                <Copy className="h-3 w-3" /> Copy
              </button>
              <a
                href={`https://${PUBLIC_HOST}/r/${selectedQrForStats?.code}`}
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 font-medium"
              >
                <ExternalLink className="h-3 w-3" /> Visit
              </a>
              <span className="text-border">|</span>
              <span className="truncate max-w-[200px] text-foreground font-medium">
                {selectedQrForStats?.destination_url}
              </span>
            </div>
          </DialogHeader>

          {/* Timeframe Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border py-2 mt-2">
            <span className="text-xs font-semibold text-muted-foreground">Analytics Timeframe</span>
            <div className="flex flex-wrap gap-1">
              {[1, 7, 14, 30, 90].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    if (d > 7 && !isPaid(profile.plan)) {
                      setCheckoutOpen(true);
                      return;
                    }
                    setStatsDays(d);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    statsDays === d
                      ? "bg-primary text-primary-foreground font-bold"
                      : "text-muted-foreground hover:bg-pale"
                  }`}
                >
                  {d === 1 ? "24h" : `${d}d`}
                  {d > 7 && !isPaid(profile.plan) && (
                    <span className="ml-1 text-[9px] text-primary">Pro</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Metric Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Total Scans
              </p>
              <p className="mt-1 text-2xl font-black text-foreground">
                {quickStatsQuery.data?.totalScans ?? selectedQrForStats?.total_scans ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Unique Scanners
              </p>
              <p className="mt-1 text-2xl font-black text-foreground">
                {quickStatsQuery.data?.uniqueScanners ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Last Scanned
              </p>
              <p className="mt-1 text-sm font-bold text-foreground truncate">
                {formatRelativeTime(
                  quickStatsQuery.data?.perQrStats[0]?.lastScannedAt ??
                    selectedQrForStats?.last_scanned_at,
                )}
              </p>
            </div>
          </div>

          {/* Scan Activity Timeline Chart */}
          <div className="space-y-2 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Scan Activity Timeline
            </h4>
            <div className="h-44 w-full min-w-0 rounded-xl border border-border bg-card p-3">
              {quickStatsQuery.isLoading ? (
                <Skeleton className="h-full w-full rounded-lg" />
              ) : (quickStatsQuery.data?.timeline?.length ?? 0) === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  No scans recorded in this period yet.
                </div>
              ) : (
                <Suspense fallback={<Skeleton className="h-full w-full rounded-lg" />}>
                  <LazyQrTimelineChart
                    data={quickStatsQuery.data?.timeline ?? []}
                    statsDays={statsDays}
                  />
                </Suspense>
              )}
            </div>
          </div>

          {/* OS Breakdown */}
          <div className="space-y-2 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Operating System Breakdown
            </h4>
            {isPaid(profile.plan) ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {quickStatsQuery.data?.osDistribution?.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded-xl border border-border p-2.5 bg-card"
                  >
                    <span className="text-xs font-semibold text-foreground">{item.name}</span>
                    <span className="text-xs font-mono font-bold text-muted-foreground">
                      {item.count} ({item.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border p-4 text-center bg-pale/30">
                <p className="text-xs text-muted-foreground">
                  Detailed device and OS analytics are part of Pro.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCheckoutOpen(true)}
                  className="mt-2 text-xs font-bold"
                >
                  Upgrade to Pro
                </Button>
              </div>
            )}
          </div>

          {/* Export Resolution Picker inside Stats Dialog */}
          {selectedQrForStats && (
            <div className="border-t border-border pt-4 mt-2">
              <span className="text-xs font-bold text-foreground block mb-2 uppercase tracking-wider">
                Print Export Options
              </span>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleExportDynamicQr(selectedQrForStats, 512)}
                  className="text-xs font-semibold"
                >
                  <Download className="mr-1 h-3 w-3" /> Standard (512px)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleExportDynamicQr(selectedQrForStats, 1024)}
                  className="text-xs font-semibold"
                >
                  <Download className="mr-1 h-3 w-3" /> High-Res (1024px)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleExportDynamicQr(selectedQrForStats, 2048)}
                  className="text-xs font-semibold"
                >
                  <Download className="mr-1 h-3 w-3" /> Print-Ready (2048px)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleExportDynamicQr(selectedQrForStats, "svg")}
                  className="text-xs font-semibold"
                >
                  <Download className="mr-1 h-3 w-3" /> Infinite Vector SVG
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert */}
      <AlertDialog open={!!qrToDelete} onOpenChange={(open) => !open && setQrToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Dynamic QR?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <strong className="text-foreground">{qrToDelete?.title}</strong>? Any printed
              materials pointing to{" "}
              <code className="text-xs bg-muted p-1 rounded font-mono">/r/{qrToDelete?.code}</code>{" "}
              will stop redirecting immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteBusy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteQr}
              disabled={deleteBusy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteBusy ? "Deleting..." : "Delete Permanently"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Campaign Editor Dialog */}
      <CampaignEditorDialog
        open={isCampaignModalOpen}
        campaign={editingCampaign}
        profileId={profile.id}
        onClose={() => {
          setIsCampaignModalOpen(false);
          setEditingCampaign(null);
        }}
        onSaved={async () => {
          setIsCampaignModalOpen(false);
          setEditingCampaign(null);
          await qc.invalidateQueries({ queryKey: ["campaigns", profile.id] });
          await qc.invalidateQueries({ queryKey: ["dynamic_qrs", profile.id] });
        }}
      />

      {/* Delete Campaign Alert */}
      <AlertDialog
        open={!!campaignToDelete}
        onOpenChange={(open) => !open && setCampaignToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Campaign?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <strong className="text-foreground">{campaignToDelete?.name}</strong>? Any dynamic QRs
              linked to this campaign will be preserved, but will no longer have these UTM tags
              appended.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => campaignToDelete && handleDeleteCampaign(campaignToDelete)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Campaign
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        initialPlan="pro"
        profileId={profile.id}
      />
    </div>
  );
}

function DynamicQrItemRow({
  qr,
  campaigns,
  isEditing,
  editUrl,
  editBusy,
  copiedSlug,
  onCopySlug,
  onStartEdit,
  onCancelEdit,
  onEditUrlChange,
  onSaveEdit,
  onToggleActive,
  onDelete,
  onOpenStats,
  onExport,
  onAssignCampaign,
}: {
  qr: DynamicQr;
  campaigns: Campaign[];
  isEditing: boolean;
  editUrl: string;
  editBusy: boolean;
  copiedSlug: string | null;
  onCopySlug: (id: string, url: string) => void;
  onStartEdit: (qr: DynamicQr) => void;
  onCancelEdit: () => void;
  onEditUrlChange: (url: string) => void;
  onSaveEdit: (qr: DynamicQr) => void;
  onToggleActive: (qr: DynamicQr, next: boolean) => void;
  onDelete: (qr: DynamicQr) => void;
  onOpenStats: (qr: DynamicQr) => void;
  onExport: (qr: DynamicQr, res: 512 | 1024 | 2048 | "svg") => void;
  onAssignCampaign: (qr: DynamicQr, campaignId: string | null) => void;
}) {
  const redirectUrl = publicUrl(`r/${qr.code}`);
  const qrStyle = (qr.qr_style || {}) as Record<string, string>;
  const itemDarkColor = qrStyle["darkColor"] || "#2E1065";
  const itemFrameLabel = qrStyle["frameLabel"] || "";
  const itemFrameStyle =
    (qrStyle["frameStyle"] as "banner-top" | "banner-bottom" | "card" | "none") ||
    (itemFrameLabel ? "banner-top" : "none");
  const itemLogoUrl = qrStyle["logoUrl"] || null;
  const itemLogoHalo = (qrStyle["logoHaloShape"] as "circle" | "square") || "circle";

  const [thumbPng, setThumbPng] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    renderCompositeQrPng({
      payload: redirectUrl,
      darkColor: itemDarkColor,
      frameLabel: itemFrameLabel || undefined,
      frameStyle: itemFrameStyle,
      customLogoUrl: itemLogoUrl || undefined,
      logoHaloShape: itemLogoHalo,
      width: 256,
    })
      .then((png) => {
        if (alive) setThumbPng(png);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [redirectUrl, itemDarkColor, itemFrameLabel, itemFrameStyle, itemLogoUrl, itemLogoHalo]);

  return (
    <div className="rounded-2xl border border-border bg-card p-4 transition hover:border-primary/40 shadow-xs">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Left Thumbnail + Info */}
        <div className="flex items-center gap-4 flex-1 min-w-0">
          {/* Composite Thumbnail */}
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-white p-1 shadow-2xs">
            {thumbPng ? (
              <img src={thumbPng} alt={qr.title} className="h-full w-full object-contain" />
            ) : (
              <QrCode className="h-6 w-6 text-muted-foreground/30" />
            )}
          </div>

          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-bold text-base text-foreground truncate">{qr.title}</h4>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                  qr.is_active
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                }`}
              >
                {qr.is_active ? "Active" : "Paused"}
              </span>

              {/* Scan Counters */}
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                <QrCode className="h-3 w-3" />
                {qr.total_scans ?? 0} {qr.total_scans === 1 ? "scan" : "scans"}
              </span>
              <span className="text-[11px] text-muted-foreground">
                Last scanned:{" "}
                <span className="font-medium text-foreground">
                  {formatRelativeTime(qr.last_scanned_at)}
                </span>
              </span>

              {/* Campaign badge */}
              {qr.campaign && (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:text-violet-300">
                  <Megaphone className="h-3 w-3" />
                  {qr.campaign.name}
                </span>
              )}
            </div>

            {/* Redirect Slug */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-xs font-semibold text-primary truncate">
                {redirectUrl}
              </span>
              <button
                type="button"
                aria-label={`Copy short link for ${qr.title}`}
                onClick={() => onCopySlug(qr.id, redirectUrl)}
                className="text-muted-foreground hover:text-foreground transition shrink-0"
                title="Copy short link"
              >
                {copiedSlug === qr.id ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
              <a
                href={redirectUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open redirect for ${qr.title}`}
                className="text-muted-foreground hover:text-foreground transition shrink-0"
                title="Open redirect"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Destination Editing */}
            {isEditing ? (
              <div className="flex items-center gap-2 pt-2 max-w-lg">
                <Input
                  aria-label={`Destination URL for ${qr.title}`}
                  value={editUrl}
                  onChange={(e) => onEditUrlChange(e.target.value)}
                  placeholder="https://..."
                  className="text-xs h-9"
                  autoFocus
                />
                <Button
                  size="sm"
                  disabled={editBusy}
                  onClick={() => onSaveEdit(qr)}
                  className="h-9 px-3 text-xs font-bold"
                >
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onCancelEdit}
                  className="h-9 px-3 text-xs"
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="truncate">
                  Destination:{" "}
                  <span className="font-medium text-foreground">{qr.destination_url}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onStartEdit(qr)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline ml-1"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          {/* Quick Stats Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenStats(qr)}
            className="h-8 gap-1.5 rounded-xl text-xs font-semibold"
          >
            <BarChart3 className="h-3.5 w-3.5 text-primary" />
            Quick Stats
          </Button>

          {/* Active Toggle */}
          <div className="flex items-center gap-1.5 px-1">
            <span className="text-[11px] font-medium text-muted-foreground hidden sm:inline">
              {qr.is_active ? "Live" : "Paused"}
            </span>
            <Switch
              checked={qr.is_active}
              onCheckedChange={(checked) => onToggleActive(qr, checked)}
              aria-label="Toggle active status"
            />
          </div>

          {/* Campaign Assignment Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-xl text-xs font-semibold"
              >
                <Tag className="h-3.5 w-3.5 text-primary" />
                <span className="hidden md:inline">
                  {qr.campaign ? qr.campaign.name : "Campaign"}
                </span>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onClick={() => onAssignCampaign(qr, null)}>
                <span className={!qr.campaign_id ? "font-bold text-primary" : ""}>
                  None (Standard)
                </span>
              </DropdownMenuItem>
              {campaigns.map((c) => (
                <DropdownMenuItem key={c.id} onClick={() => onAssignCampaign(qr, c.id)}>
                  <span className={qr.campaign_id === c.id ? "font-bold text-primary" : ""}>
                    {c.name}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Export Resolution Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-xl text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                Export
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onExport(qr, 512)}>
                Standard (512px PNG)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport(qr, 1024)}>
                High-Res (1024px PNG)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport(qr, 2048)}>
                Print-Ready (2048px PNG)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport(qr, "svg")}>
                Infinite Vector SVG
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Delete */}
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Delete ${qr.title}`}
            onClick={() => onDelete(qr)}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function CampaignEditorDialog({
  open,
  campaign,
  profileId,
  onClose,
  onSaved,
}: {
  open: boolean;
  campaign: Partial<Campaign> | null;
  profileId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(campaign?.name ?? "");
  const [slug, setSlug] = useState(campaign?.slug ?? "");
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [description, setDescription] = useState(campaign?.description ?? "");
  const [utmSource, setUtmSource] = useState(campaign?.utm_source ?? "qrslice");
  const [utmMedium, setUtmMedium] = useState(campaign?.utm_medium ?? "qr");
  const [utmCampaign, setUtmCampaign] = useState(campaign?.utm_campaign ?? "");
  const [utmTerm, setUtmTerm] = useState(campaign?.utm_term ?? "");
  const [utmContent, setUtmContent] = useState(campaign?.utm_content ?? "");
  const [isActive, setIsActive] = useState(campaign?.is_active ?? true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (campaign && open) {
      setName(campaign.name ?? "");
      setSlug(campaign.slug ?? "");
      setIsSlugManuallyEdited(Boolean(campaign.slug));
      setDescription(campaign.description ?? "");
      setUtmSource(campaign.utm_source ?? "qrslice");
      setUtmMedium(campaign.utm_medium ?? "qr");
      setUtmCampaign(campaign.utm_campaign ?? "");
      setUtmTerm(campaign.utm_term ?? "");
      setUtmContent(campaign.utm_content ?? "");
      setIsActive(campaign.is_active ?? true);
    } else {
      setName("");
      setSlug("");
      setIsSlugManuallyEdited(false);
      setDescription("");
      setUtmSource("qrslice");
      setUtmMedium("qr");
      setUtmCampaign("");
      setUtmTerm("");
      setUtmContent("");
      setIsActive(true);
    }
  }, [campaign, open]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Campaign name is required");
      return;
    }
    setBusy(true);
    try {
      if (campaign?.id) {
        await updateCampaignFn({
          data: {
            id: campaign.id,
            profileId,
            name: name.trim(),
            slug: slug.trim() || undefined,
            description: description.trim() || undefined,
            utm_source: utmSource.trim() || undefined,
            utm_medium: utmMedium.trim() || undefined,
            utm_campaign: utmCampaign.trim() || undefined,
            utm_term: utmTerm.trim() || undefined,
            utm_content: utmContent.trim() || undefined,
            is_active: isActive,
          },
        });
      } else {
        await createCampaignFn({
          data: {
            profileId,
            name: name.trim(),
            slug: slug.trim() || undefined,
            description: description.trim() || undefined,
            utm_source: utmSource.trim() || undefined,
            utm_medium: utmMedium.trim() || undefined,
            utm_campaign: utmCampaign.trim() || undefined,
            utm_term: utmTerm.trim() || undefined,
            utm_content: utmContent.trim() || undefined,
            is_active: isActive,
          },
        });
      }
      onSaved();
    } catch (err: any) {
      toast.error(err.message || "Failed to save campaign");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-primary" />
            {campaign?.id ? "Edit Campaign" : "New Marketing Campaign"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 pt-2">
          <div>
            <label htmlFor="campaign-name" className="text-xs font-bold text-foreground block mb-1">
              Campaign Name
            </label>
            <Input
              id="campaign-name"
              value={name}
              onChange={(e) => {
                const val = e.target.value;
                setName(val);
                if (!campaign?.id && !isSlugManuallyEdited) {
                  setSlug(generateCampaignSlug(val));
                }
              }}
              placeholder="e.g. Summer Promo 2026"
              required
              className="text-xs rounded-xl"
            />
          </div>

          <div>
            <label htmlFor="campaign-slug" className="text-xs font-bold text-foreground block mb-1">
              Campaign Slug
            </label>
            <Input
              id="campaign-slug"
              value={slug}
              onChange={(e) => {
                setIsSlugManuallyEdited(true);
                setSlug(e.target.value);
              }}
              placeholder="summer-promo-2026"
              className="text-xs font-mono rounded-xl"
            />
          </div>

          <div>
            <label
              htmlFor="campaign-description"
              className="text-xs font-bold text-foreground block mb-1"
            >
              Description (Optional)
            </label>
            <Input
              id="campaign-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Flyers and billboard codes for summer launch"
              className="text-xs rounded-xl"
            />
          </div>

          <div className="rounded-2xl border border-border bg-muted/30 p-3.5 space-y-3">
            <span className="text-xs font-bold text-foreground block uppercase tracking-wider">
              Automatic UTM Parameters
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="campaign-utm-source"
                  className="text-[11px] font-semibold text-muted-foreground block mb-0.5"
                >
                  utm_source
                </label>
                <Input
                  id="campaign-utm-source"
                  value={utmSource}
                  onChange={(e) => setUtmSource(e.target.value)}
                  placeholder="qrslice"
                  className="text-xs font-mono rounded-xl h-8"
                />
              </div>
              <div>
                <label
                  htmlFor="campaign-utm-medium"
                  className="text-[11px] font-semibold text-muted-foreground block mb-0.5"
                >
                  utm_medium
                </label>
                <Input
                  id="campaign-utm-medium"
                  value={utmMedium}
                  onChange={(e) => setUtmMedium(e.target.value)}
                  placeholder="qr"
                  className="text-xs font-mono rounded-xl h-8"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="campaign-utm-campaign"
                className="text-[11px] font-semibold text-muted-foreground block mb-0.5"
              >
                utm_campaign
              </label>
              <Input
                id="campaign-utm-campaign"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder={slug || "campaign-name"}
                className="text-xs font-mono rounded-xl h-8"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="campaign-utm-term"
                  className="text-[11px] font-semibold text-muted-foreground block mb-0.5"
                >
                  utm_term (optional)
                </label>
                <Input
                  id="campaign-utm-term"
                  value={utmTerm}
                  onChange={(e) => setUtmTerm(e.target.value)}
                  placeholder="flyer"
                  className="text-xs font-mono rounded-xl h-8"
                />
              </div>
              <div>
                <label
                  htmlFor="campaign-utm-content"
                  className="text-[11px] font-semibold text-muted-foreground block mb-0.5"
                >
                  utm_content (optional)
                </label>
                <Input
                  id="campaign-utm-content"
                  value={utmContent}
                  onChange={(e) => setUtmContent(e.target.value)}
                  placeholder="cta-top"
                  className="text-xs font-mono rounded-xl h-8"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <label htmlFor="campaign-active-switch" className="text-xs font-bold text-foreground">
              Active Tracking
            </label>
            <Switch id="campaign-active-switch" checked={isActive} onCheckedChange={setIsActive} />
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy} className="rounded-xl text-xs font-bold">
              {busy ? "Saving..." : campaign?.id ? "Update Campaign" : "Create Campaign"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
