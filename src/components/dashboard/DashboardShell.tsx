import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  User,
  LayoutList,
  BarChart3,
  FileText,
  Settings,
  Copy,
  ExternalLink,
  LogOut,
  Eye,
  CheckCircle2,
  Shield,
  ShieldAlert,
  Plus,
  QrCode,
  LayoutTemplate,
  Wifi,
  Battery,
  Users,
  Home,
  Globe,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { DashboardContext, blocksQuery } from "@/lib/dashboard";
import type { Profile } from "@/lib/types";
import { PUBLIC_HOST, publicUrl } from "@/lib/validation";
import { isPaid, planDisplayName } from "@/lib/plans";
import { checkAccess } from "@/lib/admin";
import { ProBadge } from "./ProBadge";
import { ClaimUsername } from "./ClaimUsername";
import { CheckoutModal } from "./CheckoutModal";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";

const NAV = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/dashboard/profile", label: "Profile", icon: User },
  { to: "/dashboard/blocks", label: "Blocks", icon: LayoutList },
  { to: "/dashboard/hosted", label: "Hosted pages", icon: Globe },
  { to: "/dashboard/templates", label: "Templates", icon: LayoutTemplate },
  { to: "/dashboard/qr", label: "QR codes", icon: QrCode },
  { to: "/dashboard/dynamic-qr", label: "Dynamic QR", icon: Zap },
  { to: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/dashboard/leads", label: "Leads", icon: Users },
  { to: "/dashboard/media-kit", label: "Media kit", icon: FileText },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
] as const;

export function DashboardShell({ profile, children }: { profile: Profile; children: ReactNode }) {
  const { path, isNavigating } = useRouterState({
    select: (s) => ({ path: s.location.pathname, isNavigating: s.isLoading }),
  });
  const nav = useNavigate();
  const qc = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [draft, setDraft] = useState<Partial<Profile> | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [upgradePromptOpen, setUpgradePromptOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<"pro" | "business">("business");
  const access = useQuery({ queryKey: ["account-access"], queryFn: () => checkAccess() });
  const pages = useQuery({
    queryKey: ["my-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", profile.user_id)
        .order("created_at");
      if (error) throw error;
      return data ?? [];
    },
  });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flashSaved = useCallback(() => {
    setSaved(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(false), 2500);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    qc.invalidateQueries({ queryKey: ["event-counts"] });
    qc.invalidateQueries({ queryKey: ["events"] });
    qc.invalidateQueries({ queryKey: ["blocks"] });
    qc.invalidateQueries({ queryKey: ["leads"] });
    qc.invalidateQueries({ queryKey: ["my-profile"] });
  }, [path, qc]);

  const blocks = useQuery(blocksQuery(profile.id));
  // Templates renders its own selected-theme preview rail, so the shell
  // simulator is intentionally not shown there (duplicate phones).
  const withPreview = path === "/dashboard/profile" || path === "/dashboard/blocks";
  const link = `${PUBLIC_HOST}/${profile.username}`;
  const livePath = `/${profile.username}`;

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    nav({ to: "/sign-in", replace: true });
  }

  const preview = (
    <div className="qs-preview relative mx-auto w-[min(310px,100%)] rounded-[3.2rem] bg-[#0F0F12] p-[10px] shadow-sm ring-1 ring-white/10">
      {/* Side buttons */}
      <div className="absolute -left-[3.5px] top-24 h-10 w-[3.5px] rounded-l bg-zinc-700" />
      <div className="absolute -left-[3.5px] top-38 h-10 w-[3.5px] rounded-l bg-zinc-700" />
      <div className="absolute -right-[3.5px] top-32 h-16 w-[3.5px] rounded-r bg-zinc-700" />

      {/* Screen container */}
      <div className="relative h-[620px] overflow-hidden rounded-[2.6rem] bg-background">
        {/* Dynamic Island & Phone Status Bar */}
        <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-6 pt-3 text-[10px] font-semibold text-foreground/80 pointer-events-none">
          <span>9:41</span>
          <div className="h-4 w-20 rounded-full bg-black flex items-center justify-center">
            <div className="h-2 w-2 rounded-full bg-zinc-800" />
          </div>
          <div className="flex items-center gap-1.5">
            <Wifi className="h-3 w-3" />
            <Battery className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* Scrollable Viewport */}
        <div className="h-full overflow-y-auto no-scrollbar pt-7 pb-14">
          {blocks.isLoading && (
            <p
              role="status"
              className="px-4 py-2 text-center text-[11px] font-bold text-muted-foreground"
            >
              Loading preview…
            </p>
          )}
          {blocks.isError && (
            <p
              role="alert"
              className="px-4 py-2 text-center text-[11px] font-bold text-destructive"
            >
              Preview data couldn&apos;t load — this may not match your live page.{" "}
              <button
                type="button"
                className="underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/50"
                onClick={() => {
                  blocks.refetch();
                }}
              >
                Try again
              </button>
            </p>
          )}
          <PublicPageView
            profile={{ ...profile, ...(draft ?? {}) }}
            blocks={blocks.data ?? []}
            products={[]}
            preview
          />
        </div>
      </div>
    </div>
  );

  return (
    <DashboardContext.Provider value={{ flashSaved, setDraft }}>
      <div className="qs-dashboard min-h-screen bg-[#F4F1FF] text-[#17142B]">
        {/* Desktop Sidebar Navigation */}
        <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col overflow-y-auto bg-[#17142B] px-4 py-5 text-white lg:flex ">
          <div className="flex items-center justify-between px-2">
            <Logo inverted size="sm" />
            <span className="rounded-md border border-[#5738F5]/60 bg-[#5738F5]/20 px-2 py-0.5 text-[11px] font-extrabold text-[#DDD3FF]">
              {planDisplayName(profile.plan)}
            </span>
          </div>

          <div className="mt-7 flex items-center gap-3 rounded-xl border-2 border-[#312A59] bg-[#211C3D] p-3">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-10 w-10 shrink-0 rounded-xl object-cover ring-2 ring-white/30"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5738F5] text-sm font-bold text-white ring-2 ring-white/30">
                {(profile.display_name || profile.username).charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div
                className="truncate text-sm font-bold text-white"
                title={profile.display_name || profile.username}
              >
                {profile.display_name || profile.username}
              </div>
              <div
                className="truncate text-[11px] font-semibold text-white/80"
                title={`@${profile.username}`}
              >
                @{profile.username}
              </div>
            </div>
          </div>

          <p className="label-tiny mt-6 px-4 text-white/75">Editor</p>
          <nav className="mt-2 flex flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: true }}
                className="flex min-h-11 items-center gap-3 rounded-full px-4 py-2.5 text-sm font-bold text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                activeProps={{ className: "bg-[#5738F5] !text-white shadow-sm" }}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 truncate">{label}</span>
                {!isPaid(profile.plan) &&
                  (to === "/dashboard/media-kit" || to === "/dashboard/leads") && (
                    <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white">
                      Pro
                    </span>
                  )}
              </Link>
            ))}
            {(access.data?.moderator || access.data?.admin) && (
              <Button
                variant="ghost"
                className="mt-1 min-h-11 w-full justify-start gap-3 rounded-full bg-white/10 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/20 hover:bg-white/20 hover:text-white"
                asChild
              >
                <Link to="/moderator">
                  <ShieldAlert className="h-4 w-4 text-[#C4B5FD]" />
                  Moderator
                </Link>
              </Button>
            )}
            {access.data?.admin && (
              <Button
                variant="ghost"
                className="min-h-11 w-full justify-start gap-3 rounded-full px-4 py-2.5 text-sm font-bold text-white/80 hover:bg-white/10 hover:text-white"
                asChild
              >
                <Link to="/admin">
                  <Shield className="h-4 w-4 shrink-0 text-[#C4B5FD]" aria-hidden="true" />
                  Admin
                </Link>
              </Button>
            )}
          </nav>

          <p className="label-tiny mt-6 px-4 text-white/75">Quick actions</p>
          <div className="mt-2 flex flex-col gap-1">
            <Link
              to="/dashboard/blocks"
              className="flex min-h-11 items-center gap-3 rounded-full px-4 py-2.5 text-sm font-bold text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              Add a link
            </Link>
            <a
              href={livePath}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center gap-3 rounded-full px-4 py-2.5 text-sm font-bold text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
            >
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              View live page
            </a>
          </div>

          <div className="mt-auto space-y-3 pt-4">
            {!isPaid(profile.plan) && (
              <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                <p className="text-sm font-bold text-white">Pro plan</p>
                <p className="mt-1 text-xs leading-relaxed text-white/85">
                  Analytics, media kit, leads and all themes.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutPlan("pro");
                    setCheckoutOpen(true);
                  }}
                  className="mt-3 min-h-11 w-full rounded-full bg-white px-4 py-2 text-xs font-bold text-[#4328D9] transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/50"
                >
                  Upgrade — ₹149/mo
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={signOut}
              className="flex min-h-11 w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm font-bold text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="lg:pl-64 min-w-0">
          {/* Header */}
          <header className="z-30 border-b border-primary/10 bg-white lg:sticky lg:top-0">
            {/* Mobile Top Bar */}
            <div className="flex items-center justify-between gap-3 px-4 py-2 lg:hidden">
              <div className="flex min-w-0 items-center gap-2">
                <Logo size="sm" />
                <span className="text-xs font-semibold text-[#4328D9]">
                  {planDisplayName(profile.plan)}
                </span>
              </div>
              <button
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>

            {/* Mobile Nav Scroller */}
            <nav
              aria-label="Mobile Dashboard Navigation"
              className="no-scrollbar flex snap-x snap-proximity gap-2 overflow-x-auto overscroll-x-contain px-4 pb-3 scroll-px-4 [-webkit-overflow-scrolling:touch] lg:hidden"
            >
              {NAV.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{ exact: true }}
                  className="flex min-h-11 shrink-0 snap-start items-center whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold text-muted-foreground transition hover:bg-lavender hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#5738F5]/30 motion-reduce:transition-none"
                  activeProps={{ className: "bg-[#5738F5] !text-white font-bold shadow-sm" }}
                >
                  {label}
                  {!isPaid(profile.plan) &&
                    (to === "/dashboard/media-kit" || to === "/dashboard/leads") && (
                      <span className="ml-1.5 rounded-full bg-white/25 px-1.5 py-0.5 text-[10px] font-bold">
                        Pro
                      </span>
                    )}
                </Link>
              ))}
            </nav>

            {/* Desktop Top Toolbar */}
            <div className="flex flex-wrap items-center gap-3 border-t border-primary/10 px-4 py-3 sm:px-6 lg:border-0 lg:px-10">
              <div className="flex min-w-0 max-w-full items-center gap-2">
                <span className="shrink-0 text-xs font-bold text-muted-foreground">Your link</span>
                <span
                  title={link}
                  className="min-w-0 max-w-xs flex-1 truncate rounded-full border border-primary/15 bg-lavender/70 px-4 py-2 text-xs font-bold text-[#4328D9]"
                >
                  {link}
                </span>
              </div>

              <div className="grid w-full grid-cols-2 items-center gap-2 sm:ml-auto sm:flex sm:w-auto sm:flex-wrap">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full px-4 text-xs font-bold"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(publicUrl(profile.username));
                      toast.success("Profile link copied.");
                    } catch {
                      toast.error("Couldn't copy. Please try again.");
                    }
                  }}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy link
                </Button>
                <Button
                  size="sm"
                  asChild
                  className="rounded-full px-4 text-xs font-bold text-white bg-[#5738F5] hover:bg-[#4328D9] shadow-sm"
                >
                  <a href={livePath} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    View live page
                  </a>
                </Button>
              </div>
            </div>

            {/* Sub-toolbar: Multi-profile selector & plan badge */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 px-4 py-3 sm:px-6 lg:px-10">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground">Active profile</span>
                <Select
                  value={profile.id}
                  onValueChange={(id) => {
                    window.sessionStorage.setItem("qrslice-profile", id);
                    setDraft(null);
                    qc.invalidateQueries({ queryKey: ["my-profile"] });
                  }}
                >
                  <SelectTrigger
                    className="h-11 w-36 max-w-full rounded-full border-primary/15 text-xs font-bold sm:w-44"
                    aria-label="Select profile"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(pages.data && pages.data.length > 0 ? pages.data : [profile]).map((p) => (
                      <SelectItem key={p.id} value={p.id} className="text-xs">
                        @{p.username} {p.id === profile.id ? "(active)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  size="sm"
                  variant="outline"
                  className="min-h-11 rounded-full px-4 text-xs font-bold"
                  disabled={profile.plan === "business" && (pages.data?.length ?? 0) >= 3}
                  onClick={() => {
                    if (profile.plan === "business") {
                      if ((pages.data?.length ?? 0) < 3) {
                        setClaiming(true);
                      } else {
                        toast.info(
                          "Maximum limit reached: Business plan supports up to 3 profiles.",
                        );
                      }
                    } else {
                      setUpgradePromptOpen(true);
                    }
                  }}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  {profile.plan === "business" && (pages.data?.length ?? 0) >= 3
                    ? "3/3 profiles (limit)"
                    : profile.plan === "business"
                      ? "Create profile"
                      : "Add profile"}
                  {profile.plan !== "business" && (
                    <span
                      title="Business plan allows managing up to 3 creator profiles"
                      className="ml-1.5 rounded-full bg-lavender px-2 py-0.5 text-[10px] font-bold text-[#4328D9]"
                    >
                      Business
                    </span>
                  )}
                </Button>
              </div>

              {!isPaid(profile.plan) && (
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Analytics and media kit are Pro features.
                  </span>
                  <ProBadge
                    onClick={() => {
                      setCheckoutPlan("pro");
                      setCheckoutOpen(true);
                    }}
                  />
                </div>
              )}
            </div>

            {saved && (
              <div
                role="status"
                className="flex animate-in items-center gap-2 border-t border-primary/10 bg-lavender px-4 py-2 text-xs font-bold text-[#4328D9] fade-in sm:px-6 lg:px-10"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved. Your page is live.
              </div>
            )}
          </header>

          {/* Editor and preview */}
          <div className="flex w-full gap-8 px-4 py-6 sm:px-6 md:py-8 lg:px-10">
            {/* Editor */}
            <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">
              {/* Mobile Preview Toggle */}
              {withPreview && (
                <div className="mb-4 xl:hidden">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 w-full rounded-full px-4 text-xs font-bold sm:w-auto"
                    onClick={() => setShowPreview(!showPreview)}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {showPreview ? "Hide preview" : "Show preview"}
                  </Button>
                  {showPreview && <div className="mt-4">{preview}</div>}
                </div>
              )}
              <div key={`${profile.id}-${path}`} className="min-w-0">
                {isNavigating ? (
                  <div className="space-y-4 animate-pulse" aria-hidden="true">
                    <div className="h-9 w-48 rounded-full bg-lavender" />
                    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                      <div className="h-28 rounded-2xl bg-lavender/70" />
                      <div className="h-28 rounded-2xl bg-lavender/70" />
                      <div className="h-28 rounded-2xl bg-lavender/70" />
                      <div className="h-28 rounded-2xl bg-lavender/70" />
                    </div>
                    <div className="h-48 w-full rounded-2xl bg-lavender/70" />
                  </div>
                ) : (
                  children
                )}
              </div>
            </main>

            {/* Preview rail */}
            {withPreview && (
              <div className="hidden w-[330px] flex-none xl:block">
                <div className="sticky top-28">
                  <div className="mx-auto mb-3 flex w-[310px] max-w-full items-center justify-between">
                    <span className="label-tiny text-muted-foreground">Preview</span>
                    <span className="flex items-center gap-1 text-[11px] font-bold text-success">
                      <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
                      Live
                    </span>
                  </div>
                  {preview}
                  <div className="mx-auto mt-4 w-[310px] max-w-full rounded-2xl border border-primary/10 bg-white p-4 shadow-sm">
                    <p className="label-tiny text-muted-foreground">Page status</p>
                    <dl className="mt-3 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="font-semibold text-muted-foreground">Handle</dt>
                        <dd
                          className="min-w-0 truncate font-bold text-[#17142B]"
                          title={`@${profile.username}`}
                        >
                          @{profile.username}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="font-semibold text-muted-foreground">Plan</dt>
                        <dd className="font-bold text-[#17142B]">
                          {planDisplayName(profile.plan)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="font-semibold text-muted-foreground">Blocks</dt>
                        <dd className="font-bold tabular-nums text-[#17142B]">
                          {blocks.isLoading
                            ? "…"
                            : blocks.isError
                              ? "—"
                              : (blocks.data?.length ?? 0)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="font-semibold text-muted-foreground">Live blocks</dt>
                        <dd className="font-bold tabular-nums text-[#17142B]">
                          {blocks.isLoading
                            ? "…"
                            : blocks.isError
                              ? "—"
                              : (blocks.data ?? []).filter((b) => b.active).length}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-3 border-t border-primary/10 pt-3 text-[11px] leading-relaxed text-muted-foreground">
                      The preview updates as you edit. Changes publish to your live page when you
                      save.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Claim Page Dialog */}
      <Dialog open={claiming} onOpenChange={setClaiming}>
        <DialogContent className="rounded-2xl">
          <DialogTitle>Add a profile</DialogTitle>
          <ClaimUsername defaultName={profile.display_name} onClaimed={() => setClaiming(false)} />
        </DialogContent>
      </Dialog>

      {/* Multi-Profile Upgrade Prompt Dialog for Free/Pro users */}
      <Dialog open={upgradePromptOpen} onOpenChange={setUpgradePromptOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle className="mt-4 text-center text-xl font-black tracking-tight">
            Multiple profiles
          </DialogTitle>
          <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
            Multi-profile management is a <strong>Business plan</strong> feature. You are currently
            on the <span className="font-bold text-[#17142B]">{planDisplayName(profile.plan)}</span>{" "}
            plan which allows 1 profile. Upgrade to Business to launch and switch between up to 3
            distinct creator profiles under one account.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button
              className="w-full rounded-full bg-[#5738F5] hover:bg-[#4328D9] font-bold text-white"
              onClick={() => {
                setUpgradePromptOpen(false);
                setCheckoutPlan("business");
                setCheckoutOpen(true);
              }}
            >
              Upgrade to Business (₹299/mo)
            </Button>
            <Button
              variant="outline"
              className="w-full rounded-full font-bold"
              onClick={() => setUpgradePromptOpen(false)}
            >
              Maybe later
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Checkout Modal */}
      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        initialPlan={checkoutPlan}
        profileId={profile.id}
      />
    </DashboardContext.Provider>
  );
}
