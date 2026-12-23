import { panelHead } from "@/lib/metadata";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo, useEffect, useCallback } from "react";
import { toast } from "sonner";
import QRCode from "qrcode";
import {
  ArrowDown,
  ArrowUp,
  Pencil,
  Plus,
  Trash2,
  Link2,
  Heading,
  Image as ImageIcon,
  Youtube,
  Share2,
  IndianRupee,
  Mail,
  QrCode,
  Music,
  Clock,
  Code,
  Tag,
  LayoutGrid,
  Copy,
  FolderPlus,
  Calendar,
  BarChart2,
  Megaphone,
  Download,
  ExternalLink,
  Activity,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Pin,
  PinOff,
  Search,
  Filter,
  Folder,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { blocksQuery, useDash, useProfile, SAVE_ERROR } from "@/lib/dashboard";
import { getCreatorEvents } from "@/lib/public.functions";
import { Card, ProBadge } from "@/components/dashboard/ProBadge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Field } from "@/components/AuthShell";
import { downloadDataUrl } from "@/components/qr/qr-utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Block, BlockData, Profile, PriceListItem, SocialGridItem } from "@/lib/types";
import { isSafeUrl, isValidUpiId, parseVideoUrl, parseAudioUrl } from "@/lib/validation";
import { isPaid, canUseBlockType, BUSINESS_BLOCK_TYPES } from "@/lib/plans";
import { CheckoutModal } from "@/components/dashboard/CheckoutModal";
import { uploadImage } from "@/lib/upload";

export const Route = createFileRoute("/_authenticated/dashboard/blocks")({
  head: () => panelHead("Blocks", "Manage your QRslice blocks."),
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-14 rounded-2xl" />
      <Skeleton className="h-14 rounded-2xl" />
      <Skeleton className="h-14 rounded-2xl" />
    </div>
  ),
  component: Blocks,
});

const TYPES = [
  {
    type: "link",
    label: "Link",
    icon: Link2,
    category: "links",
    desc: "Standard clickable link button with tracking",
  },
  {
    type: "header",
    label: "Header text",
    icon: Heading,
    category: "links",
    desc: "Organize blocks with headline section markers",
  },
  {
    type: "image",
    label: "Image banner",
    icon: ImageIcon,
    category: "media",
    desc: "Upload high-res picture or banner graphic",
  },
  {
    type: "video",
    label: "Video embed",
    icon: Youtube,
    category: "media",
    desc: "Responsive YouTube or Vimeo player",
  },
  {
    type: "audio",
    label: "Music & Audio",
    icon: Music,
    pro: true,
    category: "media",
    desc: "Spotify, Apple Music, or SoundCloud player",
  },
  {
    type: "price_list",
    label: "Price list",
    icon: Tag,
    pro: true,
    category: "monetization",
    desc: "Catalog of services, rates, and booking links",
  },
  {
    type: "countdown",
    label: "Countdown timer",
    icon: Clock,
    pro: true,
    biz: true,
    category: "engagement",
    desc: "Urgency timer for drops, sales, or launches",
  },
  {
    type: "custom_html",
    label: "Custom HTML",
    icon: Code,
    pro: true,
    category: "links",
    desc: "Embed custom widgets, forms, or iframes",
  },
  {
    type: "social_grid",
    label: "Social grid",
    icon: LayoutGrid,
    category: "media",
    desc: "2-4 column grid linking your creator channels",
  },
  {
    type: "social",
    label: "Social icons",
    icon: Share2,
    category: "media",
    desc: "Compact horizontal row of connected channels",
  },
  {
    type: "poll",
    label: "Community Poll",
    icon: BarChart2,
    category: "engagement",
    desc: "Live audience voting with instant percentage bars",
  },
  {
    type: "announcement",
    label: "Announcement bar",
    icon: Megaphone,
    category: "engagement",
    desc: "Pinned banner across page with optional CTA",
  },
  {
    type: "upi",
    label: "UPI Tip Jar",
    icon: IndianRupee,
    category: "monetization",
    desc: "Accept direct tips via GPay, PhonePe, Paytm",
  },
  {
    type: "email",
    label: "Lead Capture",
    icon: Mail,
    pro: true,
    category: "engagement",
    desc: "Collect emails and subscriber lists directly",
  },
  {
    type: "qr",
    label: "QR code block",
    icon: QrCode,
    category: "links",
    desc: "Embed your page's scannable high-res QR code",
  },
] as const;

// Legacy store product blocks: no longer addable or rendered on the public
// page, but listed honestly here so creators can delete them.
const LEGACY_PRODUCT_INFO = {
  type: "product",
  label: "Legacy product block",
  icon: EyeOff,
  category: "monetization",
  desc: "Hidden from your page",
} as const;
const typeInfo = (t: string) =>
  t === "product" ? LEGACY_PRODUCT_INFO : (TYPES.find((x) => x.type === t) ?? TYPES[0]);

type Draft = Omit<Partial<Block>, "data"> & { type: string; data: BlockData };

function summary(b: Block) {
  const d = (b.data ?? {}) as BlockData;
  switch (b.type) {
    case "link":
      return b.title || "Untitled link";
    case "header":
      return b.title || "Header";
    case "image":
      return d.caption || "Image";
    case "video":
      return b.title || b.url || "Video embed";
    case "audio":
      return b.title || b.url || "Audio player";
    case "price_list":
      return b.title || `Price list (${d.items?.length ?? 0} items)`;
    case "countdown":
      return b.title || d.label || "Countdown timer";
    case "custom_html":
      return b.title || "Custom HTML snippet";
    case "social_grid":
      return b.title || `Social grid (${d.grid_items?.length ?? d.socials?.length ?? 0} channels)`;
    case "social":
      return `${d.socials?.length ?? 0} social links`;
    case "poll":
      return b.title || d.poll_question || "Community Poll";
    case "announcement":
      return b.title || d.announcement_message || "Announcement bar";
    case "product":
      return b.title ? `${b.title} (legacy, hidden)` : "Legacy product block (hidden)";
    case "upi":
      return "Support me (UPI)";
    case "email":
      return b.title || "Email capture";
    case "qr":
      return "Profile QR code";
  }
  return b.type;
}

function Blocks() {
  const profile = useProfile();
  const qc = useQueryClient();
  const { flashSaved } = useDash();
  const { data: blocks, isLoading, isError, refetch } = useQuery(blocksQuery(profile.id));

  // Events query for per-block click counts (F1)
  const eventsQuery = useQuery({
    queryKey: ["creator-events-blocks", profile.id],
    queryFn: () => getCreatorEvents({ data: { profileId: profile.id, days: 30 } }),
  });

  const blockClicks = useMemo(() => {
    const map = new Map<string, number>();
    (eventsQuery.data ?? []).forEach((ev) => {
      if (ev.type === "click" && ev.block_id) {
        map.set(ev.block_id, (map.get(ev.block_id) ?? 0) + 1);
      }
    });
    return map;
  }, [eventsQuery.data]);

  const [editing, setEditing] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<Block | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<"pro" | "business">("pro");
  const [savingInline, setSavingInline] = useState(false);

  // Bulk select states (F1)
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkMoveModalOpen, setBulkMoveModalOpen] = useState(false);
  const [targetCollectionName, setTargetCollectionName] = useState("");

  // Per-link QR Modal state (F3)
  const [qrModalBlock, setQrModalBlock] = useState<Block | null>(null);
  const [perLinkQrData, setPerLinkQrData] = useState<string | null>(null);
  const [perLinkQrError, setPerLinkQrError] = useState(false);

  // Link health check state (F1)
  const [healthStatus, setHealthStatus] = useState<{ checked: boolean; issues: number } | null>(
    null,
  );

  // Power-User Features State:
  // 1. Collapsed blocks set
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  // 2. In-page search and category filter
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<
    "all" | "active" | "inactive" | "pinned" | "links" | "media" | "monetization"
  >("all");
  // 3. Add-Block Picker Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerCategory, setPickerCategory] = useState<
    "all" | "links" | "media" | "monetization" | "engagement"
  >("all");
  // 4. Undo stack for deleted/moved blocks
  const [undoStack, setUndoStack] = useState<{ action: string; block?: Block; blocks?: Block[] }[]>(
    [],
  );

  const paid = isPaid(profile.plan);
  const isBiz = profile.plan === "business";
  const key = blocksQuery(profile.id).queryKey;

  const refresh = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: blocksQuery(profile.id).queryKey });
    flashSaved();
  }, [qc, profile.id, flashSaved]);

  useEffect(() => {
    if (!qrModalBlock?.url) {
      setPerLinkQrData(null);
      setPerLinkQrError(false);
      return;
    }
    setPerLinkQrData(null);
    setPerLinkQrError(false);
    QRCode.toDataURL(qrModalBlock.url, {
      width: 512,
      margin: 2,
      color: { dark: "#17142B", light: "#FFFFFF" },
    })
      .then((url) => setPerLinkQrData(url))
      .catch(() => setPerLinkQrError(true));
  }, [qrModalBlock]);

  function add(type: string) {
    if (!canUseBlockType(profile.plan, type)) {
      if ((BUSINESS_BLOCK_TYPES as readonly string[]).includes(type)) {
        setCheckoutPlan("business");
      } else {
        setCheckoutPlan("pro");
      }
      setCheckoutOpen(true);
      return;
    }
    if (type === "qr" || type === "upi") {
      save({ type, data: {} });
      return;
    }

    let initialData: BlockData = {};
    if (type === "email") {
      initialData = { button_text: "Join my list" };
    } else if (type === "social") {
      initialData = { socials: [{ network: "instagram", url: "" }] };
    } else if (type === "social_grid") {
      initialData = {
        columns: 2,
        grid_items: [
          { network: "instagram", label: "Instagram", url: "", handle: "" },
          { network: "youtube", label: "YouTube", url: "", handle: "" },
        ],
      };
    } else if (type === "price_list") {
      initialData = {
        items: [
          {
            title: "Standard Service",
            description: "Consultation, deliverable package or booking",
            price: 500,
            currency: "INR",
            button_text: "Book Now",
          },
        ],
      };
    } else if (type === "countdown") {
      const inSevenDays = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
      initialData = {
        target_date: inSevenDays,
        label: "Special Event Countdown",
        expired_message: "The event is now live!",
        button_text: "Explore",
      };
    } else if (type === "custom_html") {
      initialData = {
        html: '<div style="padding:12px;border-radius:12px;background:rgba(124,58,237,0.1);color:#a78bfa;font-weight:bold;text-align:center;">\n  Custom Creator Announcement\n</div>',
      };
    } else if (type === "poll") {
      initialData = {
        poll_question: "What project should I launch next?",
        poll_options: [
          { id: "opt-1", text: "New Video Series", votes: 0 },
          { id: "opt-2", text: "Interactive Workshop", votes: 0 },
        ],
      };
    } else if (type === "announcement") {
      initialData = {
        announcement_badge: "NEW",
        announcement_message: "Latest update is now available! Click to check it out.",
        announcement_button_text: "View",
      };
    }

    setEditing({
      type,
      title: "",
      data: initialData,
    });
  }

  async function duplicateBlock(b: Block) {
    setSavingInline(true);
    const pos = (blocks?.reduce((m, x) => Math.max(m, x.position), -1) ?? -1) + 1;
    const payload = {
      profile_id: profile.id,
      type: b.type,
      title: b.title ? `${b.title} (Copy)` : null,
      url: b.url,
      image_url: b.image_url,
      product_id: b.product_id,
      data: b.data as never,
      position: pos,
      active: true,
    };
    const { error } = await supabase.from("blocks").insert(payload);
    setSavingInline(false);
    if (error) {
      toast.error(SAVE_ERROR);
      return;
    }
    toast.success("Block duplicated.");
    await refresh();
  }

  async function save(d: Draft) {
    setSavingInline(true);
    if (!canUseBlockType(profile.plan, d.type)) {
      setCheckoutPlan(
        (BUSINESS_BLOCK_TYPES as readonly string[]).includes(d.type) ? "business" : "pro",
      );
      setCheckoutOpen(true);
      setSavingInline(false);
      return false;
    }

    let cleanData = { ...(d.data as Record<string, unknown>) };
    if (d.type === "social_grid") {
      const items = (d.data.grid_items ?? [])
        .map((item) => {
          let u = item.url?.trim() || "";
          if (u && !/^https?:\/\//i.test(u)) u = `https://${u}`;
          return {
            ...item,
            url: u,
            label:
              item.label?.trim() ||
              (item.network || "social").charAt(0).toUpperCase() +
                (item.network || "social").slice(1),
            handle: item.handle?.trim() || "",
          };
        })
        .filter((item) => item.url && isSafeUrl(item.url));

      cleanData = {
        ...cleanData,
        grid_items: items,
        socials: items.map((item) => ({
          network: item.network,
          url: item.url,
          label: item.label,
        })),
        is_grid: true,
      };
    }

    if (d.type === "upi" && d.data?.upi_id !== undefined) {
      const upi = String(d.data.upi_id).trim();
      if (upi) {
        if (!isValidUpiId(upi)) {
          setSavingInline(false);
          toast.error("Enter a valid UPI ID (e.g. name@okhdfcbank).");
          return false;
        }
        await supabase.from("profiles").update({ upi_id: upi }).eq("id", profile.id);
        await qc.invalidateQueries({ queryKey: ["my-profile"] });
      }
    }

    const payload = {
      type: d.type,
      title: d.title ?? null,
      url: d.url ?? null,
      image_url: d.image_url ?? null,
      product_id: d.product_id ?? null,
      data: cleanData as never,
    };

    let error: { message?: string } | null = null;
    const pos = (blocks?.reduce((m, b) => Math.max(m, b.position), -1) ?? -1) + 1;

    if (d.id) {
      const res = await supabase.from("blocks").update(payload).eq("id", d.id);
      error = res.error;
      if (error && d.type === "social_grid") {
        const fallbackRes = await supabase
          .from("blocks")
          .update({ ...payload, type: "social" })
          .eq("id", d.id);
        error = fallbackRes.error;
      }
    } else {
      const res = await supabase
        .from("blocks")
        .insert({ ...payload, profile_id: profile.id, position: pos });
      error = res.error;
      if (error && d.type === "social_grid") {
        const fallbackRes = await supabase
          .from("blocks")
          .insert({ ...payload, type: "social", profile_id: profile.id, position: pos });
        error = fallbackRes.error;
      }
    }

    setSavingInline(false);
    if (error) {
      console.error("Save block error:", error);
      toast.error(error.message || "Failed to save block.");
      return false;
    }

    toast.success(`${typeInfo(d.type).label} saved!`);
    setEditing(null);
    await refresh();
    return true;
  }

  async function move(i: number, dir: -1 | 1) {
    if (!blocks) return;
    const list = [...blocks];
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const tmp = list[i];
    const other = list[j];
    if (!tmp || !other) return;
    list[i] = other;
    list[j] = tmp;
    const next = list.map((b, idx) => ({ ...b, position: idx }));
    qc.setQueryData(key, next);
    setSavingInline(true);
    const results = await Promise.all(
      next.map((b) => supabase.from("blocks").update({ position: b.position }).eq("id", b.id)),
    );
    setSavingInline(false);
    if (results.some((r) => r.error)) toast.error(SAVE_ERROR);
    await refresh();
  }

  async function toggle(b: Block, active: boolean) {
    if (active && !canUseBlockType(profile.plan, b.type)) {
      setCheckoutPlan(
        (BUSINESS_BLOCK_TYPES as readonly string[]).includes(b.type) ? "business" : "pro",
      );
      setCheckoutOpen(true);
      return;
    }
    qc.setQueryData(
      key,
      blocks?.map((x) => (x.id === b.id ? { ...x, active } : x)),
    );
    setSavingInline(true);
    const { error } = await supabase.from("blocks").update({ active }).eq("id", b.id);
    setSavingInline(false);
    if (error) toast.error(SAVE_ERROR);
    await refresh();
  }

  async function remove(b: Block) {
    setSavingInline(true);
    const { error } = await supabase.from("blocks").delete().eq("id", b.id);
    setDeleting(null);
    setSavingInline(false);
    if (error) {
      toast.error(SAVE_ERROR);
      return;
    }
    // Push to undo stack
    setUndoStack((prev) => [{ action: "delete", block: b }, ...prev.slice(0, 9)]);
    setSelectedIds((prev) => prev.filter((id) => id !== b.id));
    toast.success("Block deleted", {
      action: {
        label: "Undo",
        onClick: () => handleUndo(),
      },
    });
    await refresh();
  }

  const handleUndo = useCallback(async () => {
    if (!undoStack.length) return;
    const last = undoStack[0];
    if (last && last.action === "delete" && last.block) {
      setSavingInline(true);
      const b = last.block;
      const { error } = await supabase.from("blocks").insert({
        id: b.id,
        profile_id: b.profile_id,
        type: b.type,
        title: b.title,
        url: b.url,
        image_url: b.image_url,
        product_id: b.product_id,
        price_inr: b.price_inr,
        active: b.active,
        position: b.position,
        data: b.data,
      });
      setSavingInline(false);
      if (error) {
        toast.error("Could not undo block deletion.");
        return;
      }
      setUndoStack((prev) => prev.slice(1));
      toast.success("Block restored.");
      await refresh();
    }
  }, [undoStack, refresh]);

  async function togglePin(b: Block) {
    const d = (b.data ?? {}) as BlockData;
    const nextPinned = !d.is_pinned;
    const nextData = { ...d, is_pinned: nextPinned };

    setSavingInline(true);
    const { error } = await supabase
      .from("blocks")
      .update({ data: nextData as any })
      .eq("id", b.id);
    setSavingInline(false);

    if (error) {
      toast.error(SAVE_ERROR);
      return;
    }
    toast.success(nextPinned ? "Block pinned to top of page" : "Block unpinned");
    await refresh();
  }

  async function executeBulkToggle(active: boolean) {
    if (!selectedIds.length) return;
    setSavingInline(true);
    const { error } = await supabase.from("blocks").update({ active }).in("id", selectedIds);
    setSavingInline(false);
    if (error) {
      toast.error(SAVE_ERROR);
      return;
    }
    toast.success(`${active ? "Activated" : "Deactivated"} ${selectedIds.length} blocks.`);
    await refresh();
  }

  async function executeBulkMove(collection: string) {
    if (!selectedIds.length) return;
    setSavingInline(true);
    const selectedBlocks = (blocks ?? []).filter((b) => selectedIds.includes(b.id));
    const updates = selectedBlocks.map((b) => {
      const d = (b.data ?? {}) as BlockData;
      return supabase
        .from("blocks")
        .update({ data: { ...d, collection: collection.trim() || null } as any })
        .eq("id", b.id);
    });
    const results = await Promise.all(updates);
    setSavingInline(false);
    if (results.some((r) => r.error)) {
      toast.error(SAVE_ERROR);
      await refresh();
      return;
    }
    setBulkMoveModalOpen(false);
    setTargetCollectionName("");
    toast.success(`Moved ${selectedIds.length} blocks to "${collection || "Uncategorized"}".`);
    await refresh();
  }

  async function executeBulkDelete() {
    if (!selectedIds.length) return;
    setSavingInline(true);
    const { error } = await supabase.from("blocks").delete().in("id", selectedIds);
    setSavingInline(false);
    setBulkDeleting(false);
    if (error) {
      toast.error(SAVE_ERROR);
      return;
    }
    toast.success(`Deleted ${selectedIds.length} blocks.`);
    setSelectedIds([]);
    await refresh();
  }

  // Global keyboard shortcuts (Ctrl+Z, N, /, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in input, textarea, or contentEditable
      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        if (!isInput) {
          e.preventDefault();
          handleUndo();
        }
      } else if (e.key === "Escape") {
        setAddModalOpen(false);
        setEditing(null);
        setBulkMoveModalOpen(false);
      } else if (!isInput) {
        if (e.key.toLowerCase() === "n") {
          e.preventDefault();
          setAddModalOpen(true);
        } else if (e.key === "/") {
          e.preventDefault();
          const searchInput = document.getElementById("blocks-search-input");
          if (searchInput) searchInput.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleUndo]);

  // Toggle collapse state for a block
  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Collapse all / Expand all
  const collapseAll = () => {
    if (!blocks) return;
    setCollapsedIds(new Set(blocks.map((b) => b.id)));
  };

  const expandAll = () => {
    setCollapsedIds(new Set());
  };

  // Filtered blocks based on in-page search and category filter
  const displayedBlocks = useMemo(() => {
    if (!blocks) return [];
    return blocks
      .filter((b) => {
        const d = (b.data ?? {}) as BlockData;
        // Search filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const titleMatch = (b.title ?? "").toLowerCase().includes(q);
          const urlMatch = (b.url ?? "").toLowerCase().includes(q);
          const typeMatch = b.type.toLowerCase().includes(q);
          const collectionMatch = (d.collection ?? "").toLowerCase().includes(q);
          if (!titleMatch && !urlMatch && !typeMatch && !collectionMatch) return false;
        }

        // Pill filter
        if (filterType === "active") return b.active;
        if (filterType === "inactive") return !b.active;
        if (filterType === "pinned") return !!d.is_pinned;
        if (filterType === "links") return ["link", "header", "custom_html", "qr"].includes(b.type);
        if (filterType === "media")
          return ["image", "video", "audio", "social_grid", "social"].includes(b.type);
        if (filterType === "monetization") return ["product", "price_list", "upi"].includes(b.type);

        return true;
      })
      .sort((a, b) => {
        const aPinned = ((a.data ?? {}) as BlockData).is_pinned ? 1 : 0;
        const bPinned = ((b.data ?? {}) as BlockData).is_pinned ? 1 : 0;
        if (aPinned !== bPinned) return bPinned - aPinned;
        return (a.position ?? 0) - (b.position ?? 0);
      });
  }, [blocks, searchQuery, filterType]);

  const allCollapsed = blocks && blocks.length > 0 && collapsedIds.size >= blocks.length;

  const runHealthCheck = () => {
    if (!blocks || !blocks.length) {
      toast.info("No blocks added yet.");
      return;
    }
    let broken = 0;
    blocks.forEach((b) => {
      if (b.type === "link" || b.url) {
        if (!b.url || !isSafeUrl(b.url)) {
          broken++;
        }
      }
    });
    setHealthStatus({ checked: true, issues: broken });
    if (broken === 0) {
      toast.success(
        "Link check: all link URLs are present and well-formed. (Destinations are not fetched.)",
      );
    } else {
      toast.warning(`Link Health Check: Found ${broken} link(s) with invalid or missing URLs.`);
    }
  };

  const addBlockButton = (
    <Button
      size="sm"
      onClick={() => setAddModalOpen(true)}
      className="gap-1.5 rounded-full px-5 font-bold text-white bg-[#5738F5] hover:bg-[#4328D9] shadow-sm"
    >
      <Plus className="h-4 w-4" />
      <span>Add block</span>
      <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.2 text-[10px] font-mono bg-primary-foreground/20 text-primary-foreground rounded">
        N
      </kbd>
    </Button>
  );

  return (
    <div className="min-w-0 space-y-5">
      <header className="flex flex-col gap-4 border-b-2 border-[#DDD3FF] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-bold tracking-wide text-[#4328D9] uppercase">
            {blocks ? `${blocks.length} ${blocks.length === 1 ? "block" : "blocks"} · ` : ""}
            {blocks ? `${blocks.filter((b) => b.active).length} live` : "Your page"}
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-[-0.03em] text-[#17142B] sm:text-4xl">
            Blocks
          </h1>
          <p className="mt-1 text-sm font-medium text-[#4B4763]">
            Add, reorder, and edit blocks. Changes publish immediately.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-live="polite"
            className={`inline-flex min-h-11 items-center rounded-xl border-2 px-3 text-xs font-bold ${
              savingInline
                ? "animate-pulse border-[#5738F5] bg-[#EEEAFE] text-[#4328D9]"
                : "border-[#DDD3FF] bg-white text-[#4B4763]"
            }`}
          >
            {savingInline ? "Saving…" : "Saved"}
          </span>
          {blocks && blocks.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={allCollapsed ? expandAll : collapseAll}
              className="h-11 gap-1.5 rounded-xl border-2 border-[#DDD3FF] px-4 text-xs font-bold hover:border-[#5738F5]/60 hover:bg-[#F4F1FF]"
              title={allCollapsed ? "Expand all blocks" : "Collapse all blocks into compact list"}
            >
              <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{allCollapsed ? "Expand All" : "Collapse All"}</span>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={runHealthCheck}
            className="h-11 gap-1.5 rounded-xl border-2 border-[#DDD3FF] px-4 text-xs font-bold hover:border-[#5738F5]/60 hover:bg-[#F4F1FF]"
          >
            <Activity className="h-3.5 w-3.5 text-primary" />
            <span>Link Health</span>
          </Button>
          {addBlockButton}
        </div>
      </header>

      <Card>
        {/* Search, Filter Bar & Batch Actions (Power-User Feature) */}
        {blocks && blocks.length > 0 && (
          <div className="space-y-3 border-b border-border pb-4 mb-4">
            {/* Search Input & Category Pills */}
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  id="blocks-search-input"
                  aria-label="Search blocks"
                  placeholder="Search blocks by title, url, collection, or type... (/)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-11 rounded-full border-primary/15 bg-white pl-10 pr-9 text-xs font-semibold focus-visible:ring-primary/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 text-xs">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "active", label: "Active" },
                    { id: "pinned", label: "Pinned" },
                    { id: "links", label: "Links" },
                    { id: "media", label: "Media" },
                    { id: "monetization", label: "Monetization" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterType(f.id)}
                    aria-pressed={filterType === f.id}
                    className={`min-h-10 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 ${
                      filterType === f.id
                        ? "bg-[#5738F5] text-white shadow-sm"
                        : "bg-lavender/70 text-muted-foreground hover:bg-lavender hover:text-[#4328D9]"
                    }}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bulk Action Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  aria-label="Select all blocks"
                  checked={
                    displayedBlocks.length > 0 &&
                    displayedBlocks.every((b) => selectedIds.includes(b.id))
                  }
                  onChange={() => {
                    const allDisplayedSelected = displayedBlocks.every((b) =>
                      selectedIds.includes(b.id),
                    );
                    if (allDisplayedSelected) {
                      setSelectedIds((prev) =>
                        prev.filter((id) => !displayedBlocks.some((b) => b.id === id)),
                      );
                    } else {
                      setSelectedIds((prev) => [
                        ...prev,
                        ...displayedBlocks.map((b) => b.id).filter((id) => !prev.includes(id)),
                      ]);
                    }
                  }}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                />
                <span className="font-semibold text-muted-foreground">
                  {selectedIds.length > 0
                    ? `${selectedIds.length} of ${blocks.length} selected`
                    : `Select all (${displayedBlocks.length})`}
                </span>
              </div>

              {selectedIds.length > 0 && (
                <div className="flex items-center gap-1.5 animate-in fade-in">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => executeBulkToggle(true)}
                    className="min-h-11 gap-1 rounded-full px-3.5 text-xs font-bold"
                    title="Activate selected blocks"
                  >
                    <Eye className="h-3 w-3 text-primary" />
                    <span>Activate</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => executeBulkToggle(false)}
                    className="min-h-11 gap-1 rounded-full px-3.5 text-xs font-bold"
                    title="Deactivate selected blocks"
                  >
                    <EyeOff className="h-3 w-3 text-muted-foreground" />
                    <span>Deactivate</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setBulkMoveModalOpen(true)}
                    className="min-h-11 gap-1 rounded-full px-3.5 text-xs font-bold"
                    title="Assign selected blocks to collection"
                  >
                    <Folder className="h-3 w-3 text-primary" />
                    <span>Move</span>
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setBulkDeleting(true)}
                    className="min-h-11 gap-1 rounded-full px-3.5 text-xs font-bold"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete ({selectedIds.length})</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {isError ? (
          <div className="space-y-3">
            <p role="alert" className="text-muted-foreground">
              Couldn't load your blocks.
            </p>
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : !blocks?.length ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-primary/25 bg-lavender/40 px-4 py-12 text-center">
            <p className="text-muted-foreground">Add your first block to build your page.</p>
            {addBlockButton}
          </div>
        ) : displayedBlocks.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-primary/25 bg-lavender/40 px-4 py-10 text-center text-xs text-muted-foreground">
            <Search className="h-6 w-6 text-muted-foreground/40 mb-1" />
            <p className="font-semibold text-foreground">No blocks match your search or filter</p>
            <p>Try clearing your search term or selecting the "All" category filter.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setFilterType("all");
              }}
              className="mt-2 text-xs"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {displayedBlocks.map((b, i) => {
              const info = typeInfo(b.type);
              const d = (b.data ?? {}) as BlockData;
              const clicks = blockClicks.get(b.id) ?? 0;
              const isSelected = selectedIds.includes(b.id);
              const isCollapsed = collapsedIds.has(b.id);
              const isPinned = !!d.is_pinned;

              return (
                <li
                  key={b.id}
                  className={`qs-card flex flex-col rounded-2xl border-2 border-[#DDD3FF] bg-white shadow-[3px_3px_0_#E4DEFF] transition hover:border-[#17142B] hover:shadow-[4px_4px_0_#5738F5] ${
                    b.active ? "border-primary/10" : "border-primary/10 bg-lavender/30 opacity-70"
                  } ${isSelected ? "bg-lavender/50 ring-4 ring-primary/20" : ""} ${
                    isPinned ? "border-primary/40 bg-lavender/40" : ""
                  }`}
                >
                  {/* Card Header Row */}
                  <div className="flex flex-wrap items-center gap-2 p-3 sm:gap-3">
                    {/* Bulk Select Checkbox */}
                    <input
                      type="checkbox"
                      aria-label={`Select ${b.title || b.type}`}
                      checked={isSelected}
                      onChange={() => {
                        setSelectedIds((prev) =>
                          prev.includes(b.id) ? prev.filter((x) => x !== b.id) : [...prev, b.id],
                        );
                      }}
                      className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer flex-none mr-1"
                    />

                    {/* Move Up/Down Controls */}
                    <div className="flex flex-col">
                      <button
                        type="button"
                        aria-label="Move up"
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                        className="qs-stack-btn flex items-center justify-center text-muted-foreground disabled:opacity-30 hover:text-primary transition"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        disabled={i === displayedBlocks.length - 1}
                        onClick={() => move(i, 1)}
                        className="qs-stack-btn flex items-center justify-center text-muted-foreground disabled:opacity-30 hover:text-primary transition"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Icon */}
                    <span
                      className={`relative flex h-10 w-10 flex-none items-center justify-center rounded-2xl ${isPinned ? "bg-[#5738F5] text-white" : "bg-lavender"}`}
                    >
                      <info.icon
                        className={`h-4 w-4 ${isPinned ? "text-white" : "text-[#4328D9]"}`}
                      />
                      {isPinned && (
                        <Pin className="absolute -right-1 -top-1 h-3 w-3 fill-[#5738F5] text-[#5738F5]" />
                      )}
                    </span>

                    {/* Block Content Info */}
                    <div
                      className="min-w-[150px] flex-1 cursor-pointer select-none"
                      onClick={() => toggleCollapse(b.id)}
                    >
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold" title={summary(b)}>
                          {summary(b)}
                        </p>
                        {isPinned && (
                          <span className="flex-none rounded-full border border-primary/25 bg-lavender px-2 py-0.5 text-[10px] font-bold text-[#4328D9]">
                            PINNED TO TOP
                          </span>
                        )}
                        {/* Per-block click count badge */}
                        {b.type === "link" && (
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary flex-none">
                            {clicks} {clicks === 1 ? "click" : "clicks"}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                        <span className="font-medium">{info.label}</span>
                        {d.collection && (
                          <span className="rounded bg-lavender/60 px-1.5 py-0.2 text-[10px] font-semibold text-primary">
                            {d.collection}
                          </span>
                        )}
                        {(d.scheduled_start || (d as any).scheduled_at) && (
                          <span className="rounded-full bg-lavender px-2 py-0.5 text-[10px] font-bold text-[#4328D9]">
                            Scheduled
                          </span>
                        )}
                        {isBiz && d.tab && d.tab !== "all" && (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground uppercase">
                            {d.tab}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quick Pin Toggle Button */}
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={isPinned ? "Unpin block" : "Pin block to top of page"}
                      title={isPinned ? "Unpin block" : "Pin block to top of page"}
                      onClick={() => togglePin(b)}
                      className={`h-8 w-8 rounded-full ${isPinned ? "text-primary hover:text-[#4328D9]" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      {isPinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                    </Button>

                    {/* Active Toggle */}
                    <Switch
                      checked={b.active}
                      onCheckedChange={(v) => toggle(b, v)}
                      aria-label="Show on page"
                    />

                    {/* Per-link QR Code Button */}
                    {b.type === "link" && b.url && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="View QR code for this link"
                        title="Download QR code for this link"
                        onClick={() => setQrModalBlock(b)}
                        className="h-8 w-8"
                      >
                        <QrCode className="h-4 w-4 text-primary" />
                      </Button>
                    )}

                    {/* Duplicate Block Button */}
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Duplicate block"
                      title="Duplicate block"
                      onClick={() => duplicateBlock(b)}
                      className="h-8 w-8"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>

                    {/* Edit Full Button */}
                    {b.type !== "qr" && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Edit"
                        onClick={() => {
                          if (!canUseBlockType(profile.plan, b.type)) {
                            setCheckoutPlan(
                              (BUSINESS_BLOCK_TYPES as readonly string[]).includes(b.type)
                                ? "business"
                                : "pro",
                            );
                            setCheckoutOpen(true);
                            return;
                          }
                          setEditing({ ...b, data: (b.data ?? {}) as unknown as BlockData });
                        }}
                        className="h-8 w-8"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}

                    {/* Collapse / Expand Toggle Button */}
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={isCollapsed ? "Expand card" : "Collapse card"}
                      title={isCollapsed ? "Expand card" : "Collapse card"}
                      onClick={() => toggleCollapse(b.id)}
                      className="h-8 w-8 text-muted-foreground"
                    >
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronUp className="h-4 w-4" />
                      )}
                    </Button>

                    {/* Delete Button */}
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete"
                      onClick={() => setDeleting(b)}
                      className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Collapsed Inline Details Drawer (Only shown if NOT collapsed) */}
                  {!isCollapsed && b.url && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-3xl border-t border-primary/10 bg-lavender/30 px-4 pb-3 pt-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="text-muted-foreground font-mono truncate" title={b.url}>
                          {b.url}
                        </span>
                        <a
                          href={b.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-0.5 font-medium shrink-0"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Visit</span>
                        </a>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground ml-auto">
                        <span>Position #{i + 1}</span>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {blocks?.some((b) => b.type === "upi") && !profile.upi_id && (
          <p className="mt-3 text-sm text-destructive">
            Add your UPI ID in{" "}
            <Link to="/dashboard/settings" className="font-semibold underline">
              Settings
            </Link>{" "}
            first.
          </p>
        )}
      </Card>

      {/* Block Editor Dialog */}
      {editing && (
        <BlockEditor
          draft={editing}
          profile={profile}
          existingBlocks={blocks ?? []}
          onClose={() => setEditing(null)}
          onSave={save}
          onUpgradePrompt={(plan) => {
            setCheckoutPlan(plan);
            setCheckoutOpen(true);
          }}
        />
      )}

      {/* Delete Single Block Dialog */}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this block?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the block from your live page. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleting && remove(deleting)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Dialog (F1) */}
      <AlertDialog open={bulkDeleting} onOpenChange={setBulkDeleting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedIds.length} selected blocks?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes every selected block from your live page. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={executeBulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete All Selected
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Move to Collection Modal */}
      <Dialog open={bulkMoveModalOpen} onOpenChange={setBulkMoveModalOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderPlus className="h-5 w-5 text-primary" />
              <span>Move {selectedIds.length} Blocks to Collection</span>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Field
              label="Collection / Category Name"
              htmlFor="bulk-move-collection-input"
              help="Type a collection name (e.g. 'Socials', 'My Gear', 'Resources') or leave empty to uncategorize."
            >
              <Input
                id="bulk-move-collection-input"
                placeholder="e.g. My Gear"
                value={targetCollectionName}
                onChange={(e) => setTargetCollectionName(e.target.value)}
                autoFocus
              />
            </Field>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setBulkMoveModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => executeBulkMove(targetCollectionName)}
              className="font-bold"
            >
              Move Blocks
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Categorized Add Block Picker Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="flex max-w-2xl flex-col rounded-2xl">
          <DialogHeader className="pb-2">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                <span>Add Block to Your Page</span>
              </DialogTitle>
              <span className="text-[11px] text-muted-foreground hidden sm:inline">
                Press <kbd className="px-1.5 py-0.5 rounded bg-pale font-mono text-[10px]">Esc</kbd>{" "}
                to close
              </span>
            </div>
          </DialogHeader>

          {/* Search Input & Categories */}
          <div className="space-y-3 py-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search block types"
                placeholder="Search block types (e.g. link, poll, music, UPI)..."
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                className="h-11 rounded-full border-primary/15 pl-10 text-xs font-semibold"
                autoFocus
              />
              {pickerSearch && (
                <button
                  type="button"
                  aria-label="Clear block search"
                  onClick={() => setPickerSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Category Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {(
                [
                  { id: "all", label: "All Blocks" },
                  { id: "links", label: "Links & Content" },
                  { id: "media", label: "Media & Social" },
                  { id: "monetization", label: "Monetization" },
                  { id: "engagement", label: "Engagement" },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setPickerCategory(cat.id)}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition ${
                    pickerCategory === cat.id
                      ? "bg-[#5738F5] text-white shadow-sm"
                      : "bg-lavender/70 text-muted-foreground hover:bg-lavender hover:text-[#4328D9]"
                  }}`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Blocks Grid */}
          <div className="flex-1 overflow-y-auto pr-1 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TYPES.filter((t) => {
                if (pickerCategory !== "all" && t.category !== pickerCategory) return false;
                if (pickerSearch.trim()) {
                  const q = pickerSearch.toLowerCase().trim();
                  const labelMatch = t.label.toLowerCase().includes(q);
                  const typeMatch = t.type.toLowerCase().includes(q);
                  const descMatch = (t.desc ?? "").toLowerCase().includes(q);
                  if (!labelMatch && !typeMatch && !descMatch) return false;
                }
                return true;
              }).map((t) => {
                const isLockedBiz = "biz" in t && t.biz && !isBiz;
                const isLockedPro = "pro" in t && t.pro && !paid;

                return (
                  <button
                    key={t.type}
                    type="button"
                    onClick={() => {
                      setAddModalOpen(false);
                      setPickerSearch("");
                      add(t.type);
                    }}
                    className="group flex items-start gap-3 rounded-2xl border border-primary/10 bg-white p-3.5 text-left transition hover:border-primary/40 hover:shadow-sm"
                  >
                    <div className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-[#5738F5] text-white transition-transform">
                      <t.icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-sm text-foreground truncate">
                          {t.label}
                        </span>
                        {isLockedBiz ? (
                          <span className="flex-none rounded-full bg-lavender px-2 py-0.5 text-[10px] font-bold text-[#4328D9]">
                            Business
                          </span>
                        ) : isLockedPro ? (
                          <span className="flex-none">
                            <ProBadge />
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
                        {t.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Per-Link QR Code Modal (F3) */}
      {qrModalBlock && (
        <Dialog open onOpenChange={(o) => !o && setQrModalBlock(null)}>
          <DialogContent className="max-w-sm rounded-2xl text-center">
            <DialogHeader>
              <DialogTitle className="text-center font-bold">Link QR Code</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <p className="text-xs font-semibold text-muted-foreground truncate">
                {qrModalBlock.title || qrModalBlock.url}
              </p>
              {perLinkQrData ? (
                <div className="mx-auto inline-block rounded-2xl border border-primary/10 bg-white p-3">
                  <img
                    src={perLinkQrData}
                    alt="Link QR Code"
                    className="h-52 w-52 rounded-xl object-contain"
                  />
                </div>
              ) : perLinkQrError ? (
                <div className="mx-auto flex h-52 w-52 items-center justify-center rounded-2xl bg-lavender/60 p-4 text-center text-xs font-semibold text-[#4328D9]">
                  Couldn&apos;t generate this QR code. Close and try again.
                </div>
              ) : (
                <div className="mx-auto flex h-52 w-52 items-center justify-center rounded-2xl bg-lavender/60">
                  <Skeleton className="h-44 w-44 rounded-2xl" />
                </div>
              )}
              <div className="rounded-2xl border border-primary/10 bg-lavender/40 p-3.5 text-left text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Target URL:</span>
                <p className="truncate font-mono mt-0.5" title={qrModalBlock.url ?? undefined}>
                  {qrModalBlock.url}
                </p>
              </div>
            </div>
            <DialogFooter className="gap-2 sm:justify-center">
              <Button variant="outline" size="sm" onClick={() => setQrModalBlock(null)}>
                Close
              </Button>
              <Button
                size="sm"
                className="gap-2 font-bold"
                disabled={!perLinkQrData}
                onClick={() => {
                  if (!perLinkQrData) return;
                  downloadDataUrl(
                    perLinkQrData,
                    `qrslice-${qrModalBlock.title?.toLowerCase().replace(/\s+/g, "-") || "link"}-qr.png`,
                  );
                  toast.success("Downloaded link QR code PNG");
                }}
              >
                <Download className="h-4 w-4" />
                <span>Download QR code</span>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        initialPlan={checkoutPlan}
        profileId={profile.id}
      />
    </div>
  );
}

function BlockEditor({
  draft,
  profile,
  existingBlocks,
  onClose,
  onSave,
  onUpgradePrompt,
}: {
  draft: Draft;
  profile: Profile;
  existingBlocks: Block[];
  onClose: () => void;
  onSave: (d: Draft) => Promise<boolean>;
  onUpgradePrompt: (plan: "pro" | "business") => void;
}) {
  const [d, setD] = useState<Draft>(draft);
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const paid = isPaid(profile.plan);
  const isBiz = profile.plan === "business";

  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const setData = (p: Partial<BlockData>) => setD((x) => ({ ...x, data: { ...x.data, ...p } }));

  // Existing collections list across creator's blocks
  const existingCollections = useMemo(() => {
    const set = new Set<string>();
    existingBlocks.forEach((b) => {
      const col = (b.data as BlockData)?.collection;
      if (col && typeof col === "string" && col.trim()) {
        set.add(col.trim());
      }
    });
    return Array.from(set);
  }, [existingBlocks]);

  function validate() {
    const e: Record<string, string> = {};
    if (d.type === "link") {
      if (!d.title?.trim()) e.title = "Add a title.";
      else if (d.title.length > 60) e.title = "Max 60 characters.";
      if (!isSafeUrl(d.url)) e.url = "Use a full https:// link.";

      // Collections check (Free max 3 collections)
      const targetCol = d.data.collection?.trim();
      if (
        targetCol &&
        !paid &&
        !existingCollections.includes(targetCol) &&
        existingCollections.length >= 3
      ) {
        e.collection = "Free plan allows up to 3 collections. Upgrade to Pro for unlimited.";
      }
    }
    if (d.type === "header") {
      if (!d.title?.trim()) e.title = "Add some text.";
      else if (d.title.length > 80) e.title = "Max 80 characters.";
    }
    if (d.type === "image" && !d.image_url) e.image = "Upload an image.";
    if (d.type === "video") {
      if (!parseVideoUrl(d.url)) e.url = "Use a valid YouTube, Shorts, Vimeo, or TikTok link.";
      if (d.title && d.title.length > 60) e.title = "Max 60 characters.";
    }
    if (d.type === "audio") {
      if (!parseAudioUrl(d.url)) e.url = "Use a valid Spotify, SoundCloud, or Apple Music link.";
      if (d.title && d.title.length > 60) e.title = "Max 60 characters.";
    }
    if (d.type === "price_list") {
      if (!d.title?.trim()) e.title = "Add a section title.";
      const items = d.data.items ?? [];
      if (!items.length) {
        e.items = "Add at least one item.";
      } else {
        const invalid = items.some((it) => !it.title?.trim());
        if (invalid) e.items = "Each item must have a title.";
        const badUrl = items.some((it) => it.url && !isSafeUrl(it.url));
        if (badUrl) e.items = "Item links must be valid https:// URLs.";
      }
    }
    if (d.type === "countdown") {
      if (!d.data.target_date) {
        e.target_date = "Select an end date and time.";
      } else if (isNaN(new Date(d.data.target_date).getTime())) {
        e.target_date = "Enter a valid date and time.";
      }
      if (d.url && !isSafeUrl(d.url)) {
        e.url = "Use a full https:// link.";
      }
    }
    if (d.type === "custom_html") {
      if (!d.data.html?.trim() && !d.title?.trim()) {
        e.html = "Enter custom HTML.";
      }
    }
    if (d.type === "poll") {
      if (!d.title?.trim() && !d.data.poll_question?.trim()) {
        e.title = "Enter a question for your poll.";
      }
      const opts = d.data.poll_options ?? [];
      if (opts.length < 2 || opts.some((o) => !o.text.trim())) {
        e.poll_options = "Provide at least 2 non-empty poll options.";
      }
    }
    if (d.type === "announcement") {
      if (!d.title?.trim() && !d.data.announcement_message?.trim()) {
        e.title = "Enter an announcement message.";
      }
      if (d.url && !isSafeUrl(d.url)) {
        e.url = "Use a valid https:// URL.";
      }
    }
    if (d.type === "social") {
      const bad = (d.data.socials ?? []).some((s) => !isSafeUrl(s.url));
      if (!d.data.socials?.length || bad) e.socials = "Every row needs a full https:// link.";
    }
    if (d.type === "social_grid") {
      const items = (d.data.grid_items ?? []).filter((s) => s.url?.trim());
      if (!items.length) {
        e.grid_items =
          "Add at least one channel with a link (e.g. https://instagram.com/yourhandle).";
      } else {
        const invalid = items.some((s) => {
          let u = (s.url ?? "").trim();
          if (!u) return true;
          if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
          return !isSafeUrl(u);
        });
        if (invalid) e.grid_items = "Please enter valid https:// links for each filled channel.";
      }
    }
    if (d.type === "email") {
      if (!d.title?.trim()) e.title = "Add a heading.";
      else if (d.title.length > 60) e.title = "Max 60 characters.";
      if (!d.data.button_text?.trim()) e.button = "Add button text.";
    }
    if (d.type === "upi") {
      const upi = (d.data.upi_id ?? profile.upi_id ?? "").trim();
      if (!upi) {
        e.upi_id = "Enter your UPI ID (e.g. name@okhdfcbank).";
      } else if (!isValidUpiId(upi)) {
        e.upi_id = "Enter a valid UPI ID (e.g. name@okhdfcbank).";
      }
      if (d.title && d.title.length > 60) {
        e.title = "Max 60 characters.";
      }
    }
    setErr(e);
    return !Object.keys(e).length;
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>
            {d.id ? "Edit" : "Add"} {typeInfo(d.type).label.toLowerCase()}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Business Plan Multi-Page Tab Assignment */}
          {profile.plan === "business" && (
            <Field
              label="Page / Tab"
              htmlFor="block-tab-select"
              help="Choose which sub-page or tab this block appears on."
            >
              <Select
                value={d.data.tab === "shop" ? "links" : (d.data.tab ?? "all")}
                onValueChange={(val) => setData({ tab: val })}
              >
                <SelectTrigger id="block-tab-select" className="h-11 rounded-xl">
                  <SelectValue placeholder="All Pages" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Pages / General</SelectItem>
                  <SelectItem value="links">Links Tab</SelectItem>
                  <SelectItem value="about">About Tab</SelectItem>
                  <SelectItem value="contact">Contact Tab</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          )}

          {/* Link Block with Power Tools (F1) */}
          {d.type === "link" && (
            <div className="space-y-4">
              <Field
                label="Title"
                htmlFor="block-link-title"
                error={err.title}
                help={`${d.title?.length ?? 0}/60`}
              >
                <Input
                  id="block-link-title"
                  maxLength={60}
                  value={d.title ?? ""}
                  onChange={(e) => set({ title: e.target.value })}
                />
              </Field>
              <Field label="URL" htmlFor="block-link-url" error={err.url}>
                <Input
                  id="block-link-url"
                  placeholder="https://"
                  value={d.url ?? ""}
                  onChange={(e) => set({ url: e.target.value.trim() })}
                />
              </Field>
              <Field
                label="Icon (optional)"
                htmlFor="block-link-icon"
                help="An emoji or short text."
              >
                <Input
                  id="block-link-icon"
                  maxLength={4}
                  value={d.data.icon ?? ""}
                  onChange={(e) => setData({ icon: e.target.value })}
                />
              </Field>

              {/* Collections Grouping (F1) */}
              <Field
                label="Collection / Category (optional)"
                htmlFor="block-link-collection"
                error={err.collection}
                help="Group your links under headers on your public page (Free up to 3 collections, Pro unlimited)."
              >
                <div className="space-y-2">
                  <Input
                    id="block-link-collection"
                    placeholder="e.g. My Music, Resources, Socials"
                    value={d.data.collection ?? ""}
                    onChange={(e) => setData({ collection: e.target.value || null })}
                  />
                  {existingCollections.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="text-[11px] text-muted-foreground mr-1">Existing:</span>
                      {existingCollections.map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setData({ collection: col })}
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold border transition ${
                            d.data.collection === col
                              ? "bg-primary text-white border-primary"
                              : "bg-pale border-border text-foreground hover:border-primary/50"
                          }`}
                        >
                          {col}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Field>

              {/* Scheduling & Expiry (F1) */}
              <div className="rounded-xl border border-border/80 bg-pale/40 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    <span className="text-xs font-bold text-foreground">Schedule & Expiry</span>
                  </div>
                  {!paid && (
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                      1 Free Teaser Link
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor="block-schedule-start"
                      className="text-[11px] font-bold text-muted-foreground block mb-1"
                    >
                      Start Date (Live from)
                    </label>
                    <Input
                      id="block-schedule-start"
                      type="datetime-local"
                      className="text-xs h-9"
                      value={d.data.scheduled_start ? d.data.scheduled_start.slice(0, 16) : ""}
                      onChange={(e) =>
                        setData({
                          scheduled_start: e.target.value
                            ? new Date(e.target.value).toISOString()
                            : null,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="block-schedule-end"
                      className="text-[11px] font-bold text-muted-foreground block mb-1"
                    >
                      End Date (Expire on)
                    </label>
                    <Input
                      id="block-schedule-end"
                      type="datetime-local"
                      className="text-xs h-9"
                      value={d.data.scheduled_end ? d.data.scheduled_end.slice(0, 16) : ""}
                      onChange={(e) =>
                        setData({
                          scheduled_end: e.target.value
                            ? new Date(e.target.value).toISOString()
                            : null,
                        })
                      }
                    />
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Links will automatically appear and disappear from your live page based on the
                  dates.
                </p>
              </div>

              {/* UTM Builder (Pro - F1) */}
              <div className="rounded-xl border border-border/80 bg-pale/40 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-foreground">
                      UTM Tracking Parameters
                    </span>
                    <ProBadge onClick={() => !paid && onUpgradePrompt("pro")} />
                  </div>
                  {paid && (
                    <Switch
                      aria-label="Enable UTM tracking parameters"
                      checked={Boolean(d.data.utm?.enabled)}
                      onCheckedChange={(checked) =>
                        setData({ utm: { ...(d.data.utm ?? {}), enabled: checked } })
                      }
                    />
                  )}
                </div>

                {!paid ? (
                  <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
                    <span>Add utm_source, medium, and campaign tags to measure conversions.</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onUpgradePrompt("pro")}
                      className="text-xs h-7 font-bold shrink-0"
                    >
                      Available with Pro
                    </Button>
                  </div>
                ) : (
                  d.data.utm?.enabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                      <div>
                        <label
                          htmlFor="block-utm-source"
                          className="text-[10px] font-bold text-muted-foreground block mb-1"
                        >
                          utm_source
                        </label>
                        <Input
                          id="block-utm-source"
                          placeholder="e.g. bio"
                          className="text-xs h-8"
                          value={d.data.utm?.source ?? ""}
                          onChange={(e) =>
                            setData({
                              utm: { ...(d.data.utm ?? {}), source: e.target.value.trim() },
                            })
                          }
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="block-utm-medium"
                          className="text-[10px] font-bold text-muted-foreground block mb-1"
                        >
                          utm_medium
                        </label>
                        <Input
                          id="block-utm-medium"
                          placeholder="e.g. qrslice"
                          className="text-xs h-8"
                          value={d.data.utm?.medium ?? ""}
                          onChange={(e) =>
                            setData({
                              utm: { ...(d.data.utm ?? {}), medium: e.target.value.trim() },
                            })
                          }
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="block-utm-campaign"
                          className="text-[10px] font-bold text-muted-foreground block mb-1"
                        >
                          utm_campaign
                        </label>
                        <Input
                          id="block-utm-campaign"
                          placeholder="e.g. promo"
                          className="text-xs h-8"
                          value={d.data.utm?.campaign ?? ""}
                          onChange={(e) =>
                            setData({
                              utm: { ...(d.data.utm ?? {}), campaign: e.target.value.trim() },
                            })
                          }
                        />
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {/* Header Block */}
          {d.type === "header" && (
            <Field
              label="Text"
              htmlFor="block-header-text"
              error={err.title}
              help={`${d.title?.length ?? 0}/80`}
            >
              <Input
                id="block-header-text"
                maxLength={80}
                value={d.title ?? ""}
                onChange={(e) => set({ title: e.target.value })}
              />
            </Field>
          )}

          {/* Image Block */}
          {d.type === "image" && (
            <>
              <Field
                label="Image"
                htmlFor="block-image-file"
                error={err.image}
                help="JPG, PNG or WEBP. Max 2 MB."
              >
                <div className="space-y-2">
                  {d.image_url && <img src={d.image_url} alt="" className="max-h-48 rounded-xl" />}
                  <input
                    id="block-image-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={busy}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setBusy(true);
                      try {
                        set({ image_url: await uploadImage(f, "products", 1200) });
                        setErr((x) => ({ ...x, image: "" }));
                      } catch (ex) {
                        setErr((x) => ({ ...x, image: (ex as Error).message }));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                </div>
              </Field>
              <Field label="Caption (optional)" htmlFor="block-image-caption">
                <Input
                  id="block-image-caption"
                  value={d.data.caption ?? ""}
                  onChange={(e) => setData({ caption: e.target.value })}
                />
              </Field>
            </>
          )}

          {/* Video Embed Block */}
          {d.type === "video" && (
            <>
              <Field
                label="Video URL"
                htmlFor="block-video-url"
                error={err.url}
                help="Supports YouTube videos, YouTube Shorts, Vimeo, and TikTok."
              >
                <Input
                  id="block-video-url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={d.url ?? ""}
                  onChange={(e) => set({ url: e.target.value.trim() })}
                />
              </Field>
              <Field label="Title / Label (optional)" htmlFor="block-video-title">
                <Input
                  id="block-video-title"
                  maxLength={60}
                  placeholder="Latest Vlog"
                  value={d.title ?? ""}
                  onChange={(e) => set({ title: e.target.value })}
                />
              </Field>
            </>
          )}

          {/* Audio Embed Block */}
          {d.type === "audio" && (
            <>
              <Field
                label="Audio Track or Playlist URL"
                htmlFor="block-audio-url"
                error={err.url}
                help="Supports Spotify tracks/albums, SoundCloud, and Apple Music."
              >
                <Input
                  id="block-audio-url"
                  placeholder="https://open.spotify.com/track/..."
                  value={d.url ?? ""}
                  onChange={(e) => set({ url: e.target.value.trim() })}
                />
              </Field>
              <Field label="Title / Label (optional)" htmlFor="block-audio-title">
                <Input
                  id="block-audio-title"
                  maxLength={60}
                  placeholder="My New Single"
                  value={d.title ?? ""}
                  onChange={(e) => set({ title: e.target.value })}
                />
              </Field>
            </>
          )}

          {/* Price List Block */}
          {d.type === "price_list" && (
            <div className="space-y-4">
              <Field label="Section Title" htmlFor="block-pricelist-title" error={err.title}>
                <Input
                  id="block-pricelist-title"
                  maxLength={60}
                  placeholder="Services & Pricing"
                  value={d.title ?? ""}
                  onChange={(e) => set({ title: e.target.value })}
                />
              </Field>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-ink">Services / Items</span>
                <div className="space-y-3">
                  {(d.data.items ?? []).map((item, i) => (
                    <div
                      key={item.id ?? i}
                      className="rounded-xl border border-border p-3 space-y-2 bg-pale/40"
                    >
                      <div className="flex gap-2">
                        <Input
                          aria-label={`Service ${i + 1} name`}
                          placeholder="Service name (e.g. 1-on-1 Consultation)"
                          className="h-9 text-xs"
                          value={item.title ?? ""}
                          onChange={(e) => {
                            const updated = [...(d.data.items ?? [])];
                            updated[i] = { ...updated[i], title: e.target.value };
                            setData({ items: updated });
                          }}
                        />
                        <div className="w-24">
                          <Input
                            aria-label={`Service ${i + 1} price`}
                            placeholder="Price (₹)"
                            className="h-9 text-xs"
                            value={item.price ?? ""}
                            onChange={(e) => {
                              const updated = [...(d.data.items ?? [])];
                              updated[i] = { ...updated[i], price: e.target.value };
                              setData({ items: updated });
                            }}
                          />
                        </div>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label="Remove item"
                          className="h-9 w-9 text-muted-foreground hover:text-destructive"
                          onClick={() => {
                            setData({
                              items: (d.data.items ?? []).filter((_, j) => j !== i),
                            });
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <Input
                        aria-label={`Service ${i + 1} description`}
                        placeholder="Description (optional)"
                        className="h-8 text-xs"
                        value={item.description ?? ""}
                        onChange={(e) => {
                          const updated = [...(d.data.items ?? [])];
                          updated[i] = { ...updated[i], description: e.target.value };
                          setData({ items: updated });
                        }}
                      />

                      <div className="flex gap-2">
                        <Input
                          aria-label={`Service ${i + 1} link`}
                          placeholder="Button link (https://...)"
                          className="h-8 text-xs"
                          value={item.url ?? ""}
                          onChange={(e) => {
                            const updated = [...(d.data.items ?? [])];
                            updated[i] = { ...updated[i], url: e.target.value.trim() };
                            setData({ items: updated });
                          }}
                        />
                        <Input
                          aria-label={`Service ${i + 1} button label`}
                          placeholder="Button label (e.g. Book)"
                          className="h-8 text-xs w-32"
                          value={item.button_text ?? ""}
                          onChange={(e) => {
                            const updated = [...(d.data.items ?? [])];
                            updated[i] = { ...updated[i], button_text: e.target.value };
                            setData({ items: updated });
                          }}
                        />
                      </div>
                    </div>
                  ))}

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full text-xs font-semibold"
                    onClick={() => {
                      const cur = d.data.items ?? [];
                      setData({
                        items: [
                          ...cur,
                          {
                            id: `item-${Date.now()}`,
                            title: "",
                            price: 500,
                            currency: "INR",
                            button_text: "Book",
                          },
                        ],
                      });
                    }}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add Service / Price Item
                  </Button>
                </div>
                {err.items && (
                  <p className="text-xs text-destructive animate-in fade-in flex items-center gap-1 pt-0.5">
                    <span className="font-semibold">&bull;</span> {err.items}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Countdown Timer Block */}
          {d.type === "countdown" && (
            <div className="space-y-4">
              <Field
                label="Event Title / Headline"
                htmlFor="block-countdown-title"
                error={err.title}
              >
                <Input
                  id="block-countdown-title"
                  maxLength={60}
                  placeholder="Drop Launches In"
                  value={d.title ?? ""}
                  onChange={(e) => set({ title: e.target.value })}
                />
              </Field>
              <Field
                label="Target Date & Time"
                htmlFor="block-countdown-date"
                error={err.target_date}
              >
                <Input
                  id="block-countdown-date"
                  type="datetime-local"
                  value={d.data.target_date ? d.data.target_date.slice(0, 16) : ""}
                  onChange={(e) => {
                    const iso = e.target.value ? new Date(e.target.value).toISOString() : "";
                    setData({ target_date: iso });
                  }}
                />
              </Field>
              <Field
                label="Expired Message"
                htmlFor="block-countdown-expired"
                help="Text displayed after timer expires."
              >
                <Input
                  id="block-countdown-expired"
                  maxLength={60}
                  placeholder="The drop is live now!"
                  value={d.data.expired_message ?? ""}
                  onChange={(e) => setData({ expired_message: e.target.value })}
                />
              </Field>
              <Field
                label="CTA Button Link (optional)"
                htmlFor="block-countdown-url"
                error={err.url}
              >
                <Input
                  id="block-countdown-url"
                  placeholder="https://..."
                  value={d.url ?? ""}
                  onChange={(e) => set({ url: e.target.value.trim() })}
                />
              </Field>
              <Field label="CTA Button Text" htmlFor="block-countdown-btn">
                <Input
                  id="block-countdown-btn"
                  maxLength={24}
                  placeholder="Get Notified"
                  value={d.data.button_text ?? ""}
                  onChange={(e) => setData({ button_text: e.target.value })}
                />
              </Field>
            </div>
          )}

          {/* Custom HTML Block */}
          {d.type === "custom_html" && (
            <div className="space-y-4">
              <Field label="Section Header (optional)" htmlFor="block-html-title">
                <Input
                  id="block-html-title"
                  maxLength={60}
                  placeholder="Custom Widget"
                  value={d.title ?? ""}
                  onChange={(e) => set({ title: e.target.value })}
                />
              </Field>
              <Field
                label="Custom HTML"
                htmlFor="block-html-code"
                error={err.html}
                help="Sanitized HTML markup (scripts are stripped for security)."
              >
                <textarea
                  id="block-html-code"
                  rows={6}
                  className="w-full rounded-xl border border-input bg-background p-3 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="<p>Custom HTML content here</p>"
                  value={d.data.html ?? ""}
                  onChange={(e) => setData({ html: e.target.value })}
                />
              </Field>
            </div>
          )}

          {/* Feature F6: Community Poll Block */}
          {d.type === "poll" && (
            <div className="space-y-4">
              <Field label="Poll Question" htmlFor="block-poll-question" error={err.title}>
                <Input
                  id="block-poll-question"
                  maxLength={100}
                  placeholder="What should I create next?"
                  value={d.title ?? d.data.poll_question ?? ""}
                  onChange={(e) => {
                    set({ title: e.target.value });
                    setData({ poll_question: e.target.value });
                  }}
                />
              </Field>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-ink">Poll Options</span>
                <div className="space-y-2">
                  {(
                    d.data.poll_options ?? [
                      { id: "opt-1", text: "New Video Series", votes: 0 },
                      { id: "opt-2", text: "Interactive Workshop", votes: 0 },
                    ]
                  ).map((opt, i) => (
                    <div key={opt.id} className="flex gap-2">
                      <Input
                        aria-label={`Poll option ${i + 1}`}
                        placeholder={`Option ${i + 1}`}
                        value={opt.text}
                        onChange={(e) => {
                          const current = [
                            ...(d.data.poll_options ?? [
                              { id: "opt-1", text: "New Video Series", votes: 0 },
                              { id: "opt-2", text: "Interactive Workshop", votes: 0 },
                            ]),
                          ];
                          const item = current[i];
                          if (item) {
                            current[i] = {
                              id: item.id || `opt-${i}`,
                              text: e.target.value,
                              votes: item.votes ?? 0,
                            };
                          }
                          setData({ poll_options: current });
                        }}
                      />
                      {(d.data.poll_options?.length ?? 2) > 2 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label="Remove poll option"
                          onClick={() => {
                            const current = d.data.poll_options ?? [];
                            setData({ poll_options: current.filter((_, idx) => idx !== i) });
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}

                  {(d.data.poll_options?.length ?? 2) < 5 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const current = d.data.poll_options ?? [
                          { id: "opt-1", text: "Option A", votes: 0 },
                          { id: "opt-2", text: "Option B", votes: 0 },
                        ];
                        setData({
                          poll_options: [
                            ...current,
                            {
                              id: `opt-${Date.now()}`,
                              text: `Option ${current.length + 1}`,
                              votes: 0,
                            },
                          ],
                        });
                      }}
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add Option
                    </Button>
                  )}
                </div>
                {err.poll_options ? (
                  <p className="text-xs text-destructive animate-in fade-in flex items-center gap-1 pt-0.5">
                    <span className="font-semibold">&bull;</span> {err.poll_options}
                  </p>
                ) : (
                  <div className="text-[11px] text-muted-foreground">
                    Add 2 to 5 options for visitors to vote on.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Feature F6: Announcement Bar Block */}
          {d.type === "announcement" && (
            <div className="space-y-4">
              <Field
                label="Announcement Message"
                htmlFor="block-announcement-msg"
                error={err.title}
              >
                <Input
                  id="block-announcement-msg"
                  maxLength={120}
                  placeholder="New YouTube video is out! Check it out below"
                  value={d.title ?? d.data.announcement_message ?? ""}
                  onChange={(e) => {
                    set({ title: e.target.value });
                    setData({ announcement_message: e.target.value });
                  }}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Badge Text"
                  htmlFor="block-announcement-badge"
                  help="e.g. NEW, SALE, LIVE"
                >
                  <Input
                    id="block-announcement-badge"
                    maxLength={16}
                    placeholder="NEW"
                    value={d.data.announcement_badge ?? "ANNOUNCEMENT"}
                    onChange={(e) => setData({ announcement_badge: e.target.value })}
                  />
                </Field>
                <Field
                  label="Button Text"
                  htmlFor="block-announcement-btn"
                  help="Optional action button"
                >
                  <Input
                    id="block-announcement-btn"
                    maxLength={20}
                    placeholder="Watch Now"
                    value={d.data.announcement_button_text ?? "View"}
                    onChange={(e) => setData({ announcement_button_text: e.target.value })}
                  />
                </Field>
              </div>
              <Field
                label="Destination URL (Optional)"
                htmlFor="block-announcement-url"
                error={err.url}
              >
                <Input
                  id="block-announcement-url"
                  placeholder="https://..."
                  value={d.url ?? d.data.announcement_link ?? ""}
                  onChange={(e) => {
                    set({ url: e.target.value.trim() });
                    setData({ announcement_link: e.target.value.trim() });
                  }}
                />
              </Field>
            </div>
          )}

          {/* Social Grid Block */}
          {d.type === "social_grid" && (
            <div className="space-y-4">
              <Field label="Section Header (optional)" htmlFor="block-socialgrid-title">
                <Input
                  id="block-socialgrid-title"
                  maxLength={60}
                  placeholder="Follow My Channels"
                  value={d.title ?? ""}
                  onChange={(e) => set({ title: e.target.value })}
                />
              </Field>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-ink">Channels & Accounts</span>
                <div className="space-y-3">
                  {(d.data.grid_items ?? []).map((s, i) => (
                    <div
                      key={s.id ?? i}
                      className="rounded-xl border border-border p-3 space-y-2 bg-pale/40"
                    >
                      <div className="flex gap-2">
                        <Select
                          value={s.network}
                          onValueChange={(v) => {
                            const updated = [...(d.data.grid_items ?? [])];
                            updated[i] = {
                              ...updated[i],
                              network: v,
                              label: v.charAt(0).toUpperCase() + v.slice(1),
                            };
                            setData({ grid_items: updated });
                          }}
                        >
                          <SelectTrigger
                            aria-label={`Channel ${i + 1} network`}
                            className="h-9 w-32 rounded-xl text-xs"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[
                              "instagram",
                              "youtube",
                              "x",
                              "linkedin",
                              "github",
                              "tiktok",
                              "twitch",
                              "discord",
                              "telegram",
                              "website",
                            ].map((n) => (
                              <SelectItem key={n} value={n} className="text-xs">
                                {n === "x" ? "X" : n.charAt(0).toUpperCase() + n.slice(1)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <Input
                          aria-label={`Channel ${i + 1} URL`}
                          placeholder="https://"
                          className="h-9 text-xs"
                          value={s.url}
                          onChange={(e) => {
                            const updated = [...(d.data.grid_items ?? [])];
                            updated[i] = { ...updated[i], url: e.target.value.trim() };
                            setData({ grid_items: updated });
                          }}
                        />

                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label="Remove social channel"
                          className="h-9 w-9 text-muted-foreground hover:text-destructive"
                          onClick={() => {
                            setData({
                              grid_items: (d.data.grid_items ?? []).filter((_, j) => j !== i),
                            });
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="flex gap-2">
                        <Input
                          aria-label={`Channel ${i + 1} display label`}
                          placeholder="Display label (e.g. YouTube Channel)"
                          className="h-8 text-xs"
                          value={s.label ?? ""}
                          onChange={(e) => {
                            const updated = [...(d.data.grid_items ?? [])];
                            updated[i] = { ...updated[i], label: e.target.value };
                            setData({ grid_items: updated });
                          }}
                        />
                        <Input
                          aria-label={`Channel ${i + 1} handle`}
                          placeholder="Handle (e.g. @username)"
                          className="h-8 text-xs"
                          value={s.handle ?? ""}
                          onChange={(e) => {
                            const updated = [...(d.data.grid_items ?? [])];
                            updated[i] = { ...updated[i], handle: e.target.value };
                            setData({ grid_items: updated });
                          }}
                        />
                      </div>
                    </div>
                  ))}

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full text-xs font-semibold"
                    onClick={() => {
                      const cur = d.data.grid_items ?? [];
                      setData({
                        grid_items: [
                          ...cur,
                          { network: "instagram", label: "Instagram", url: "", handle: "" },
                        ],
                      });
                    }}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add Social Channel
                  </Button>
                </div>
                {err.grid_items && (
                  <p className="text-xs text-destructive animate-in fade-in flex items-center gap-1 pt-0.5">
                    <span className="font-semibold">&bull;</span> {err.grid_items}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Social Icons Row Block */}
          {d.type === "social" && (
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-ink">Social links</span>
              <div className="space-y-2">
                {(d.data.socials ?? []).map((s, i) => (
                  <div key={i} className="flex gap-2">
                    <Select
                      value={s.network}
                      onValueChange={(v) =>
                        setData({
                          socials: (d.data.socials ?? []).map((x, j) =>
                            j === i ? { ...x, network: v } : x,
                          ),
                        })
                      }
                    >
                      <SelectTrigger
                        aria-label={`Social link ${i + 1} network`}
                        className="h-11 w-36 rounded-xl"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["instagram", "youtube", "x", "linkedin"].map((n) => (
                          <SelectItem key={n} value={n}>
                            {n === "x" ? "X" : n.charAt(0).toUpperCase() + n.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      aria-label={`Social link ${i + 1} URL`}
                      placeholder="https://"
                      value={s.url}
                      onChange={(e) =>
                        setData({
                          socials: (d.data.socials ?? []).map((x, j) =>
                            j === i ? { ...x, url: e.target.value.trim() } : x,
                          ),
                        })
                      }
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Remove"
                      onClick={() =>
                        setData({ socials: (d.data.socials ?? []).filter((_, j) => j !== i) })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setData({
                      socials: [...(d.data.socials ?? []), { network: "instagram", url: "" }],
                    })
                  }
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add row
                </Button>
              </div>
              {err.socials && (
                <p className="text-xs text-destructive animate-in fade-in flex items-center gap-1 pt-0.5">
                  <span className="font-semibold">&bull;</span> {err.socials}
                </p>
              )}
            </div>
          )}

          {/* Legacy product block: hidden, delete-only */}
          {d.type === "product" && (
            <p className="rounded-2xl border border-border bg-pale/40 p-4 text-sm leading-relaxed text-muted-foreground">
              This is a legacy product block. It is hidden from your public page and cannot be
              edited. You can delete it from the blocks list; your other blocks are unaffected.
            </p>
          )}

          {/* Email Capture Block */}
          {d.type === "email" && (
            <>
              <Field label="Heading" htmlFor="block-email-heading" error={err.title}>
                <Input
                  id="block-email-heading"
                  maxLength={60}
                  value={d.title ?? ""}
                  onChange={(e) => set({ title: e.target.value })}
                />
              </Field>
              <Field label="Button text" htmlFor="block-email-button" error={err.button}>
                <Input
                  id="block-email-button"
                  maxLength={24}
                  value={d.data.button_text ?? ""}
                  onChange={(e) => setData({ button_text: e.target.value })}
                />
              </Field>
            </>
          )}

          {/* UPI Payment Block */}
          {d.type === "upi" && (
            <div className="space-y-4">
              <Field label="Block Label / Title" htmlFor="upi-block-title" error={err.title}>
                <Input
                  id="upi-block-title"
                  maxLength={60}
                  placeholder="Support My Work"
                  value={d.title ?? ""}
                  onChange={(e) => set({ title: e.target.value })}
                />
              </Field>
              <Field
                label="Your UPI ID (VPA)"
                htmlFor="upi-block-vpa"
                error={err.upi_id}
                help="Direct tips will be sent straight to this UPI address (e.g. name@okhdfcbank)."
              >
                <Input
                  id="upi-block-vpa"
                  placeholder="name@okhdfcbank"
                  value={d.data.upi_id ?? profile.upi_id ?? ""}
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    setData({ upi_id: val });
                    if (err.upi_id) {
                      setErr((x) => ({ ...x, upi_id: "" }));
                    }
                  }}
                />
              </Field>
              <div className="rounded-xl border border-border/80 bg-pale/40 p-3 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Standard Tip Presets:</span> ₹50,
                ₹100, ₹250, and ₹500 with custom amount input. 0% platform fees on all UPI
                transfers.
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="sticky -bottom-5 -mx-5 -mb-5 gap-2 border-t border-border bg-background/95 px-5 py-3 backdrop-blur sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:px-6">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={busy || d.type === "product"}
            onClick={async () => {
              if (!validate()) return;
              setBusy(true);
              await onSave(d);
              setBusy(false);
            }}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
