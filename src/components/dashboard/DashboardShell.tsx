import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  User,
  LayoutList,
  BarChart3,
  ShoppingBag,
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
  Sparkles,
  Wifi,
  Battery,
  Users,
  Home,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { PublicPageView } from "@/components/profile/PublicPageView";
import { DashboardContext, blocksQuery, productsQuery } from "@/lib/dashboard";
import type { Profile } from "@/lib/types";
import { PUBLIC_HOST, publicUrl } from "@/lib/validation";
import { isPaid } from "@/lib/plans";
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
  { to: "/dashboard/templates", label: "Templates", icon: Sparkles },
  { to: "/dashboard/qr", label: "QR Studio", icon: QrCode },
  { to: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/dashboard/store", label: "Store", icon: ShoppingBag },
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
  const products = useQuery(productsQuery(profile.id));
  const withPreview =
    path === "/dashboard/profile" ||
    path === "/dashboard/blocks" ||
    path === "/dashboard/templates" ||
    path === "/dashboard/store";
  const link = `${PUBLIC_HOST}/${profile.username}`;
  const livePath = `/${profile.username}`;

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    nav({ to: "/sign-in", replace: true });
  }

  const preview = (
    <div className="relative mx-auto w-[310px] rounded-[3.2rem] bg-[#0F0F12] p-[10px] shadow-[0_35px_70px_-20px_rgba(46,16,101,0.45),0_15px_30px_-10px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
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
          <PublicPageView
            profile={{ ...profile, ...(draft ?? {}) }}
            blocks={blocks.data ?? []}
            products={products.data ?? []}
            preview
          />
        </div>
      </div>
    </div>
  );

  return (
    <DashboardContext.Provider value={{ flashSaved, setDraft }}>
      <div className="min-h-screen bg-pale/40">
        {/* Desktop Sidebar Navigation */}
        <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-border bg-card px-4 py-5 lg:flex shadow-sm">
          <div className="flex items-center justify-between px-2">
            <Logo />
            <span className="rounded-full bg-lavender px-2 py-0.5 text-[10px] font-bold text-violet-ink">
              Studio
            </span>
          </div>

          <div className="mt-7 px-3 flex items-center gap-3 rounded-2xl bg-pale/60 p-2.5 border border-border/60">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-9 w-9 rounded-xl object-cover ring-1 ring-border/50"
              />
            ) : (
              <div className="h-9 w-9 rounded-xl bg-violet-ink text-primary-foreground flex items-center justify-center font-bold text-sm">
                {(profile.display_name || profile.username).charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-foreground truncate">
                {profile.display_name || profile.username}
              </div>
              <div className="text-[11px] text-muted-foreground truncate">@{profile.username}</div>
            </div>
          </div>

          <p className="label-tiny mt-6 px-3 text-muted-foreground">Editor Navigation</p>
          <nav className="mt-2 flex flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: true }}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground transition-all hover:bg-pale hover:text-ink"
                activeProps={{ className: "bg-lavender !text-violet-ink shadow-sm" }}
              >
                <Icon className="h-4 w-4" />
                {label}
                {!isPaid(profile.plan) &&
                  (to === "/dashboard/store" ||
                    to === "/dashboard/media-kit" ||
                    to === "/dashboard/leads") && (
                    <span className="ml-auto text-xs font-bold text-primary">Pro</span>
                  )}
              </Link>
            ))}
            {(access.data?.moderator || access.data?.admin) && (
              <Button
                variant="ghost"
                className="justify-start mt-2 text-amber-900 bg-amber-50/80 hover:bg-amber-100/80 border border-amber-200/60"
                asChild
              >
                <Link to="/moderator">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  Moderator Console
                </Link>
              </Button>
            )}
            {access.data?.admin && (
              <Button variant="ghost" className="justify-start mt-1.5" asChild>
                <Link to="/admin">
                  <Shield className="h-4 w-4 text-primary" />
                  Admin Console
                </Link>
              </Button>
            )}
          </nav>

          <div className="mt-auto border-t border-border pt-4">
            <button
              type="button"
              onClick={signOut}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-pale hover:text-destructive transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="lg:pl-64 min-w-0">
          {/* Header */}
          <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
            {/* Mobile Top Bar */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 lg:hidden">
              <Logo />
              <button
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                className="text-muted-foreground"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>

            {/* Mobile Nav Scroller */}
            <nav
              aria-label="Mobile Dashboard Navigation"
              className="flex gap-1.5 overflow-x-auto px-3 pb-2.5 lg:hidden no-scrollbar"
            >
              {NAV.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{ exact: true }}
                  className="min-h-[36px] flex items-center whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-pale hover:text-ink"
                  activeProps={{ className: "bg-lavender text-violet-ink font-bold shadow-xs" }}
                >
                  {label}
                  {!isPaid(profile.plan) &&
                    (to === "/dashboard/store" ||
                      to === "/dashboard/media-kit" ||
                      to === "/dashboard/leads") && (
                      <span className="ml-1 text-[10px] text-primary font-bold">Pro</span>
                    )}
                </Link>
              ))}
            </nav>

            {/* Desktop Top Toolbar */}
            <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3 lg:border-0 lg:px-8 lg:py-3.5">
              <div className="flex min-w-0 max-w-full items-center gap-2">
                <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Your Link:
                </span>
                <span className="min-w-0 flex-1 max-w-xs truncate rounded-xl border border-border bg-pale px-3 py-1 text-xs font-bold text-violet-ink">
                  {link}
                </span>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl text-xs font-semibold"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(publicUrl(profile.username));
                      toast.success("Profile link copied to clipboard!");
                    } catch {
                      toast.error("Couldn't copy. Please try again.");
                    }
                  }}
                >
                  <Copy className="h-3.5 w-3.5 mr-1" />
                  Copy link
                </Button>
                <Button size="sm" asChild className="rounded-xl text-xs font-semibold shadow-sm">
                  <a href={livePath} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5 mr-1" />
                    View live page
                  </a>
                </Button>
              </div>
            </div>

            {/* Sub-toolbar: Multi-profile selector & plan badge */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5 lg:px-8">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Active Profile:</span>
                <Select
                  value={profile.id}
                  onValueChange={(id) => {
                    window.sessionStorage.setItem("qrslice-profile", id);
                    setDraft(null);
                    qc.invalidateQueries({ queryKey: ["my-profile"] });
                  }}
                >
                  <SelectTrigger
                    className="w-36 sm:w-44 max-w-full rounded-xl h-8 text-xs font-medium"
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
                  className="h-8 rounded-xl text-xs font-semibold"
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
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  {profile.plan === "business" && (pages.data?.length ?? 0) >= 3
                    ? "3/3 Profiles (Limit)"
                    : profile.plan === "business"
                      ? "Create Profile"
                      : "Add Profile"}
                  {profile.plan !== "business" && (
                    <span
                      title="Business plan allows managing up to 3 creator profiles"
                      className="ml-1.5 rounded bg-violet-100 px-1.5 py-0.5 text-[9px] font-bold text-violet-800"
                    >
                      Business (up to 3)
                    </span>
                  )}
                </Button>
              </div>

              {!isPaid(profile.plan) && (
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Unlock 0% Fee Store & Media Kit:
                  </span>
                  <ProBadge onClick={() => setCheckoutOpen(true)} />
                </div>
              )}
            </div>

            {saved && (
              <div className="flex items-center gap-2 border-t border-border bg-emerald-50 px-6 py-2 text-xs font-bold text-success animate-in fade-in">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved. Your page is live.
              </div>
            )}
          </header>

          {/* Split Screen Creator Studio Layout */}
          <div className="mx-auto flex max-w-[1240px] gap-8 px-4 py-6 md:py-8 lg:px-8">
            {/* Left Hand Editor Content */}
            <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">
              {/* Mobile Preview Toggle */}
              {withPreview && (
                <div className="mb-4 xl:hidden">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-xl text-xs font-semibold"
                    onClick={() => setShowPreview(!showPreview)}
                  >
                    <Eye className="h-3.5 w-3.5 mr-1.5" />
                    {showPreview ? "Hide Live Simulator" : "Show Live Mobile Simulator"}
                  </Button>
                  {showPreview && <div className="mt-4">{preview}</div>}
                </div>
              )}
              <div key={`${profile.id}-${path}`} className="min-w-0">
                {isNavigating ? (
                  <div className="space-y-4 p-4 animate-pulse">
                    <div className="h-9 w-48 rounded-xl bg-muted" />
                    <div className="h-36 w-full rounded-2xl bg-muted" />
                    <div className="h-48 w-full rounded-2xl bg-muted" />
                  </div>
                ) : (
                  children
                )}
              </div>
            </main>

            {/* Right Hand Persistent Live Simulator */}
            {withPreview && (
              <div className="hidden w-[330px] flex-none xl:block">
                <div className="sticky top-28">
                  <div className="mb-3 flex items-center justify-between px-2">
                    <span className="label-tiny text-muted-foreground">Interactive Simulator</span>
                    <span className="flex items-center gap-1 text-[11px] font-bold text-success">
                      <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
                      Live Sync
                    </span>
                  </div>
                  {preview}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Claim Page Dialog */}
      <Dialog open={claiming} onOpenChange={setClaiming}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl">
          <DialogTitle>Claim a New Creator Page</DialogTitle>
          <ClaimUsername defaultName={profile.display_name} onClaimed={() => setClaiming(false)} />
        </DialogContent>
      </Dialog>

      {/* Multi-Profile Upgrade Prompt Dialog for Free/Pro users */}
      <Dialog open={upgradePromptOpen} onOpenChange={setUpgradePromptOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 mx-auto">
            <Sparkles className="h-6 w-6" />
          </div>
          <DialogTitle className="text-center text-xl font-bold mt-3">
            Unlock Multi-Profile Management
          </DialogTitle>
          <p className="text-center text-xs text-muted-foreground mt-2 leading-relaxed">
            Multi-profile management is a <strong>Business plan</strong> feature. You are currently
            on the <span className="capitalize font-semibold text-foreground">{profile.plan}</span>{" "}
            plan which allows 1 profile. Upgrade to Business to launch and switch between up to 3
            distinct creator profiles under one account.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button
              className="w-full rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold"
              onClick={() => {
                setUpgradePromptOpen(false);
                setCheckoutOpen(true);
              }}
            >
              Upgrade to Business (₹299/mo)
            </Button>
            <Button
              variant="outline"
              className="w-full rounded-xl"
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
        initialPlan="business"
        profileId={profile.id}
      />
    </DashboardContext.Provider>
  );
}
