import { panelHead } from "@/lib/metadata";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  Check,
  Download,
  CreditCard,
  Sparkles,
  Receipt,
  Calendar,
  AlertCircle,
  RefreshCw,
  User,
  Globe,
  IndianRupee,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
  Send,
  Clock,
  ExternalLink,
  Users,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/lib/dashboard";
import { Card, ProBadge } from "@/components/dashboard/ProBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/AuthShell";
import { PLANS, isPaid } from "@/lib/plans";
import { isValidUpiId } from "@/lib/validation";
import { deleteMyAccount } from "@/lib/account.functions";
import { downloadCsv } from "@/lib/csv";
import { Switch } from "@/components/ui/switch";
import { ProfileQr } from "@/components/qr/ProfileQr";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckoutModal } from "@/components/dashboard/CheckoutModal";
import { getSubscriptionStatus, cancelSubscription } from "@/lib/billing.functions";
import { createSupportTicketFn, getMySupportTicketsFn } from "@/lib/admin.functions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MfaSettingsSection } from "@/components/auth/MfaManager";

export const Route = createFileRoute("/_authenticated/dashboard/settings")({
  head: () => panelHead("Settings", "Manage your QRslice settings."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-12 w-96 rounded-xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  ),
  component: Settings,
});

function Settings() {
  const profile = useProfile();
  const nav = useNavigate();
  const qc = useQueryClient();
  const del = useServerFn(deleteMyAccount);
  const user = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await supabase.auth.getUser()).data.user,
  });

  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [targetPlan, setTargetPlan] = useState<"pro" | "business">("pro");
  const [cancelling, setCancelling] = useState(false);

  // Payments / UPI state (R3)
  const [upiId, setUpiId] = useState(profile.upi_id ?? "");
  const [upiError, setUpiError] = useState<string | null>(null);
  const [savingUpi, setSavingUpi] = useState(false);

  // Support ticket form state (F9)
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketErrors, setTicketErrors] = useState<{ subject?: string; message?: string }>({});
  const [submittingTicket, setSubmittingTicket] = useState(false);

  const getSubStatus = useServerFn(getSubscriptionStatus);
  const cancelSubFn = useServerFn(cancelSubscription);
  const submitTicketFn = useServerFn(createSupportTicketFn);
  const getTicketsFn = useServerFn(getMySupportTicketsFn);

  const subQuery = useQuery({
    queryKey: ["subscription-status"],
    queryFn: () => getSubStatus({ data: { profileId: profile.id } }),
  });

  const myTicketsQuery = useQuery({
    queryKey: ["my-support-tickets", profile.id],
    queryFn: () => getTicketsFn(),
  });

  const receiptsQuery = useQuery({
    queryKey: ["subscription-receipts", profile.user_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", profile.user_id)
        .order("created_at", { ascending: false });
      if (error) return [];
      return data ?? [];
    },
  });

  const currentPlanId = subQuery.data?.plan || profile.plan || "free";
  const plan = PLANS.find((p) => p.id === currentPlanId) ?? PLANS[0];
  const [domain, setDomain] = useState(profile.custom_domain ?? "");
  const [domainError, setDomainError] = useState<string | null>(null);
  const [savingDomain, setSavingDomain] = useState(false);
  const [qrColor, setQrColor] = useState(profile.qr_color ?? "#2E1065");
  const [qrColorError, setQrColorError] = useState<string | null>(null);

  async function updateSettings(values: Partial<typeof profile>): Promise<boolean> {
    const { error } = await supabase.from("profiles").update(values).eq("id", profile.id);
    if (error) {
      toast.error(error.message || "Couldn't save. Please try again.");
      return false;
    }
    await qc.invalidateQueries({ queryKey: ["my-profile"] });
    toast.success("Saved");
    return true;
  }

  async function saveUpi() {
    const cleaned = upiId.trim();
    if (cleaned && !isValidUpiId(cleaned)) {
      const msg = "Enter a valid UPI ID (e.g. name@okhdfcbank).";
      setUpiError(msg);
      toast.error(msg);
      return;
    }
    setUpiError(null);
    setSavingUpi(true);
    const { error } = await supabase
      .from("profiles")
      .update({ upi_id: cleaned || null })
      .eq("id", profile.id);
    setSavingUpi(false);

    if (error) {
      const msg = error.message || "Failed to save UPI ID.";
      setUpiError(msg);
      toast.error(msg);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["my-profile"] });
    toast.success(
      cleaned
        ? "UPI ID updated! 0% fee tip jar active on your page."
        : "UPI ID cleared from your profile.",
    );
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    const errs: { subject?: string; message?: string } = {};
    if (!ticketSubject.trim()) errs.subject = "Please enter a subject.";
    if (!ticketMessage.trim()) errs.message = "Please enter a message.";
    setTicketErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error("Please enter both subject and message.");
      return;
    }

    setSubmittingTicket(true);
    try {
      await submitTicketFn({
        data: {
          subject: ticketSubject.trim(),
          message: ticketMessage.trim(),
        },
      });
      toast.success("Support ticket submitted! Our team will respond shortly.");
      setTicketSubject("");
      setTicketMessage("");
      setTicketErrors({});
      await qc.invalidateQueries({ queryKey: ["my-support-tickets", profile.id] });
    } catch (err: any) {
      toast.error(err.message || "Failed to submit ticket. Please try again.");
    } finally {
      setSubmittingTicket(false);
    }
  }

  const name = (user.data?.user_metadata?.full_name as string) || "";

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    nav({ to: "/sign-in", replace: true });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-xs text-muted-foreground mt-1">
          Manage your subscription entitlements, payments & UPI, account security, and creator page
          configurations.
        </p>
      </div>

      <Tabs defaultValue="billing" className="space-y-6">
        <TabsList className="bg-pale/80 p-1 rounded-2xl border border-border flex flex-wrap h-auto w-full justify-start">
          <TabsTrigger value="billing" className="gap-2 rounded-xl text-xs font-semibold">
            <CreditCard className="h-3.5 w-3.5" />
            Plan & Billing
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-2 rounded-xl text-xs font-semibold">
            <IndianRupee className="h-3.5 w-3.5" />
            Payments & UPI
          </TabsTrigger>
          <TabsTrigger value="branding" className="gap-2 rounded-xl text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            Branding & Domain
          </TabsTrigger>
          <TabsTrigger value="support" className="gap-2 rounded-xl text-xs font-semibold">
            <MessageSquare className="h-3.5 w-3.5" />
            Support & Help
          </TabsTrigger>
          <TabsTrigger value="account" className="gap-2 rounded-xl text-xs font-semibold">
            <User className="h-3.5 w-3.5" />
            Account & Security
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Billing & Plans */}
        <TabsContent value="billing" className="space-y-6">
          <Card
            title={`Plan & Subscription: ${plan?.name}`}
            desc={
              subQuery.data?.hasSubscription
                ? `Active subscription • ₹${subQuery.data?.amountInr} / ${subQuery.data?.billingCycle}`
                : currentPlanId === "free"
                  ? "Free forever • Standard limits"
                  : `Active Plan • ₹${plan?.price}/mo`
            }
            action={
              <Badge
                variant={
                  currentPlanId === "business"
                    ? "default"
                    : currentPlanId === "pro"
                      ? "secondary"
                      : "outline"
                }
                className="text-xs uppercase"
              >
                {currentPlanId}
              </Badge>
            }
          >
            <div className="space-y-4">
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-sm">
                {plan?.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success flex-none" />
                    <span>{f}</span>
                  </li>
                ))}
                {currentPlanId === "business" && (
                  <li className="flex items-center gap-2 font-semibold text-violet-900">
                    <Check className="h-4 w-4 text-violet-600 flex-none" />
                    <span>Up to 3 Link-in-bio Profiles</span>
                  </li>
                )}
              </ul>

              <div className="rounded-xl border border-border bg-pale/40 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Billing Status:
                  </span>
                  <span className="font-semibold capitalize text-foreground">
                    {subQuery.data?.status || (currentPlanId !== "free" ? "active" : "free tier")}
                  </span>
                </div>
                {subQuery.data?.renewalDate && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <RefreshCw className="h-3.5 w-3.5" />
                      Renewal / Expiration Date:
                    </span>
                    <span className="font-semibold text-foreground">
                      {new Date(subQuery.data.renewalDate).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <CreditCard className="h-3.5 w-3.5" />
                    Billing Mode:
                  </span>
                  <span className="font-semibold text-foreground">
                    Direct Subscription (₹149/mo Pro · ₹299/mo Business)
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {currentPlanId !== "business" && (
                  <Button
                    onClick={() => {
                      setTargetPlan("business");
                      setCheckoutOpen(true);
                    }}
                  >
                    <Sparkles className="h-4 w-4 mr-1.5" />
                    Upgrade to Business (₹299/mo)
                  </Button>
                )}
                {currentPlanId === "free" && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setTargetPlan("pro");
                      setCheckoutOpen(true);
                    }}
                  >
                    Upgrade to Pro (₹149/mo)
                  </Button>
                )}
                {subQuery.data?.hasSubscription && (
                  <Button
                    variant="ghost"
                    className="text-destructive hover:bg-destructive/10"
                    disabled={cancelling}
                    onClick={async () => {
                      if (
                        typeof window !== "undefined" &&
                        !window.confirm(
                          "Are you sure you want to cancel your subscription? Your page will return to Free at the end of the billing period.",
                        )
                      ) {
                        return;
                      }
                      setCancelling(true);
                      try {
                        await cancelSubFn({
                          data: { subscriptionId: subQuery.data?.subscription?.id },
                        });
                        await qc.invalidateQueries({ queryKey: ["subscription-status"] });
                        await qc.invalidateQueries({ queryKey: ["my-profile"] });
                        toast.success("Subscription cancelled. Returned to Free tier.");
                      } catch {
                        toast.error("Could not cancel subscription. Please try again.");
                      } finally {
                        setCancelling(false);
                      }
                    }}
                  >
                    Cancel Subscription
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Invoices & Receipts Card */}
          <Card
            title="Invoices & Receipts"
            desc="Payment receipts and subscription transaction history."
            action={
              <Button
                size="sm"
                variant="outline"
                disabled={!receiptsQuery.data || receiptsQuery.data.length === 0}
                onClick={() => {
                  const rows = [
                    ["Receipt ID", "Plan", "Billing Cycle", "Amount INR", "Status", "Date"],
                    ...(receiptsQuery.data ?? []).map((r) => [
                      r.id,
                      r.plan,
                      r.billing_cycle,
                      r.amount_inr,
                      r.status,
                      r.created_at,
                    ]),
                  ];
                  downloadCsv(`qrslice-receipts-${profile.username}.csv`, rows);
                  toast.success("Invoices exported to CSV");
                }}
              >
                <Download className="h-3.5 w-3.5 mr-1" />
                Export Invoices CSV
              </Button>
            }
          >
            <div className="space-y-3">
              {receiptsQuery.isLoading ? (
                <Skeleton className="h-14" />
              ) : receiptsQuery.data && receiptsQuery.data.length > 0 ? (
                <div className="divide-y divide-border rounded-xl border border-border">
                  {receiptsQuery.data.map((rec) => (
                    <div key={rec.id} className="flex items-center justify-between p-3.5 text-xs">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Receipt className="h-3.5 w-3.5 text-violet-600" />
                          <span className="font-bold text-foreground capitalize">
                            {rec.plan} Plan ({rec.billing_cycle})
                          </span>
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {rec.status}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Ref: {rec.id.slice(0, 8)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-foreground">₹{rec.amount_inr}</span>
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(rec.created_at).toLocaleDateString("en-IN", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No previous invoices. Invoices and tax receipts appear here automatically when
                  billing transactions occur.
                </p>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Tab 2: Payments & UPI (Consolidated - R3) */}
        <TabsContent value="payments" className="space-y-6">
          <Card
            title="Direct UPI Payments & Tip Jar"
            desc="Configure your Virtual Payment Address (VPA) to receive direct payments and fan tips with 0% platform deductions. QRslice never stores or holds creator money."
            action={
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-600">
                0% Platform Fee
              </span>
            }
          >
            <div className="space-y-4 max-w-lg">
              <Field
                label="UPI ID / VPA Handle"
                htmlFor="settings-upi-id"
                error={upiError}
                help="Supporter funds transfer directly into the bank account linked to this UPI ID (e.g. yourname@okhdfcbank or 9876543210@paytm)."
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    id="settings-upi-id"
                    placeholder="name@okhdfcbank"
                    value={upiId}
                    onChange={(e) => {
                      setUpiId(e.target.value);
                      if (upiError) setUpiError(null);
                    }}
                  />
                  <Button
                    type="button"
                    disabled={savingUpi}
                    onClick={saveUpi}
                    className="font-bold"
                  >
                    {savingUpi ? "Saving..." : "Save UPI"}
                  </Button>
                </div>
              </Field>

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 flex-none" />
                  <span>Non-Custodial Direct Payments:</span>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  QRslice never stores, escrows, or holds your money. Clicking Pay initiates direct
                  UPI app intents (Google Pay, PhonePe, Paytm, BHIM) that transfer 100% of the funds
                  straight into the bank account linked to your UPI ID without any intermediary
                  delay or platform wallet.
                </p>
              </div>

              {profile.upi_id && (
                <div className="flex items-center justify-between p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 text-xs text-emerald-700">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-600" />
                    <span>
                      Active on your public profile: <strong>{profile.upi_id}</strong>
                    </span>
                  </div>
                  <a
                    href={`/${profile.username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold underline hover:text-emerald-900"
                  >
                    View on page
                  </a>
                </div>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Tab 3: Branding & Custom Domain (F7 & R3) */}
        <TabsContent value="branding" className="space-y-6">
          {/* De-duplicate notice directing to Leads tab (R3) */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-primary/20 bg-primary/5 text-xs">
            <div className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-primary" />
              <div>
                <p className="font-bold text-foreground">
                  Looking for your subscriber leads & email list?
                </p>
                <p className="text-muted-foreground">
                  Manage, search, and export all audience contacts directly in the Leads & CRM tab.
                </p>
              </div>
            </div>
            <Button size="sm" variant="outline" asChild className="text-xs font-bold">
              <Link to="/dashboard/leads">
                <span>Go to Leads</span>
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Link>
            </Button>
          </div>

          <Card title="Custom Page QR Code" action={!isPaid(profile.plan) && <ProBadge />}>
            <div className="space-y-4">
              <Field label="Custom QR Brand Color" htmlFor="settings-qr-color" error={qrColorError}>
                <div className="flex flex-wrap gap-2">
                  <Input
                    id="settings-qr-color"
                    type="color"
                    aria-label="QR colour"
                    className="w-16 h-10 cursor-pointer"
                    value={qrColor}
                    disabled={!isPaid(profile.plan)}
                    onChange={(e) => {
                      setQrColor(e.target.value);
                      if (qrColorError) setQrColorError(null);
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!isPaid(profile.plan)}
                    className={
                      !isPaid(profile.plan)
                        ? "opacity-50 cursor-not-allowed pointer-events-none"
                        : "font-semibold text-xs"
                    }
                    onClick={async () => {
                      if (!isPaid(profile.plan)) return;
                      if (!/^#[0-9a-f]{6}$/i.test(qrColor.trim())) {
                        const msg = "Select a valid hex colour (e.g. #2E1065).";
                        setQrColorError(msg);
                        toast.error(msg);
                        return;
                      }
                      setQrColorError(null);
                      const ok = await updateSettings({ qr_color: qrColor.trim() });
                      if (!ok) setQrColorError("Could not update QR colour. Please try again.");
                    }}
                  >
                    Save Color
                  </Button>
                </div>
              </Field>
              <p className="text-xs text-muted-foreground">
                {isPaid(profile.plan)
                  ? "High-resolution QR code rendered in your custom brand color."
                  : "High-resolution QR downloads and custom brand colors are available on Pro."}
              </p>
              <ProfileQr username={profile.username} plan={profile.plan} color={profile.qr_color} />
            </div>
          </Card>

          <Card title="QRslice Platform Branding">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">Remove "Powered by QRslice" Footer</p>
                <p className="text-xs text-muted-foreground">
                  Hide the attribution pill on your public creator page and standalone QR sheets.
                </p>
              </div>
              {isPaid(profile.plan) ? (
                <Switch
                  aria-label="Remove QRslice branding"
                  checked={profile.remove_branding}
                  onCheckedChange={(v) => updateSettings({ remove_branding: v })}
                />
              ) : (
                <ProBadge onClick={() => setCheckoutOpen(true)} />
              )}
            </div>
          </Card>

          {/* Feature F7: Custom Domain Wizard on Business with CNAME instructions */}
          <Card
            title="Custom Domain Configuration"
            desc="Connect your personal root domain or subdomain (e.g. links.yourdomain.com) to your QRslice profile."
          >
            {profile.plan === "business" ? (
              <div className="space-y-5">
                <div className="space-y-2 max-w-lg">
                  <Field
                    label="Your Domain / Subdomain"
                    htmlFor="settings-custom-domain"
                    error={domainError}
                  >
                    <div className="flex flex-wrap gap-2">
                      <Input
                        id="settings-custom-domain"
                        className="min-w-0 flex-1 font-mono text-xs"
                        placeholder="links.yourdomain.com"
                        value={domain}
                        onChange={(e) => {
                          setDomain(e.target.value);
                          if (domainError) setDomainError(null);
                        }}
                      />
                      <Button
                        type="button"
                        disabled={savingDomain}
                        onClick={async () => {
                          const cleaned = domain.trim().toLowerCase();
                          if (
                            cleaned &&
                            !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(cleaned)
                          ) {
                            const msg = "Enter a valid domain name (e.g. links.yourdomain.com).";
                            setDomainError(msg);
                            toast.error(msg);
                            return;
                          }
                          setDomainError(null);
                          setSavingDomain(true);
                          const ok = await updateSettings({ custom_domain: cleaned || null });
                          setSavingDomain(false);
                          if (!ok) {
                            setDomainError(
                              "Could not update custom domain. Check domain format or Business plan eligibility.",
                            );
                          }
                        }}
                        className="font-bold text-xs"
                      >
                        {savingDomain ? "Saving..." : "Save Domain"}
                      </Button>
                    </div>
                  </Field>
                </div>

                {/* DNS Configuration Wizard Guide (F7) */}
                <div className="rounded-2xl border border-border bg-pale/40 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-primary" />
                    <span className="text-xs font-bold text-foreground">
                      DNS Setup Instructions (CNAME Record)
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Log in to your DNS provider (Cloudflare, GoDaddy, Namecheap, Google Domains) and
                    add the following CNAME record:
                  </p>

                  <div className="overflow-x-auto rounded-xl border border-border bg-card">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/50 text-left text-muted-foreground font-semibold">
                          <th className="p-2.5">Record Type</th>
                          <th className="p-2.5">Host / Name</th>
                          <th className="p-2.5">Points To / Target</th>
                          <th className="p-2.5">TTL</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="font-mono">
                          <td className="p-2.5 font-bold text-primary">CNAME</td>
                          <td className="p-2.5">{domain ? domain.split(".")[0] : "links"}</td>
                          <td className="p-2.5">cname.qrslice.com</td>
                          <td className="p-2.5">Automatic (3600)</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Free automated SSL certificate provisioned automatically upon DNS resolution.
                    </span>
                    <span className="rounded bg-muted px-2 py-0.5 font-semibold text-foreground">
                      Propagation: 5–30 mins
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border bg-pale/30">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-foreground">
                    Brand your bio link with your personal domain
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Custom root and subdomains (e.g. links.yourbrand.com) with automated SSL are
                    included in Business.
                  </p>
                </div>
                <Button
                  onClick={() => {
                    setTargetPlan("business");
                    setCheckoutOpen(true);
                  }}
                  className="font-bold text-xs shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  Upgrade to Business (₹299/mo)
                </Button>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* Tab 4: Support & Help Tickets (F9) */}
        <TabsContent value="support" className="space-y-6">
          <Card
            title="Creator Support & Help Center"
            desc="Have an issue or question about your creator page? Send a direct message to our engineering and support team."
          >
            <form onSubmit={handleCreateTicket} className="space-y-4 max-w-lg">
              <Field label="Subject" htmlFor="ticket-subject" error={ticketErrors.subject}>
                <Input
                  id="ticket-subject"
                  maxLength={100}
                  placeholder="e.g. Question about custom QR frame / Page setup"
                  value={ticketSubject}
                  onChange={(e) => {
                    setTicketSubject(e.target.value);
                    if (ticketErrors.subject)
                      setTicketErrors((x) => ({ ...x, subject: undefined }));
                  }}
                />
              </Field>

              <Field label="Message" htmlFor="ticket-message" error={ticketErrors.message}>
                <Textarea
                  id="ticket-message"
                  rows={4}
                  maxLength={1000}
                  placeholder="Describe your issue or question in detail..."
                  value={ticketMessage}
                  onChange={(e) => {
                    setTicketMessage(e.target.value);
                    if (ticketErrors.message)
                      setTicketErrors((x) => ({ ...x, message: undefined }));
                  }}
                />
              </Field>

              <Button type="submit" disabled={submittingTicket} className="gap-2 font-bold text-xs">
                <Send className="h-3.5 w-3.5" />
                <span>{submittingTicket ? "Submitting..." : "Send Message to Support"}</span>
              </Button>
            </form>
          </Card>

          {/* Past Support Tickets List (F9) */}
          <Card
            title="Your Support Inquiries"
            desc="Track past messages and status responses from the QRslice team."
          >
            {myTicketsQuery.isLoading ? (
              <Skeleton className="h-24 rounded-xl" />
            ) : myTicketsQuery.data && myTicketsQuery.data.length > 0 ? (
              <div className="divide-y divide-border rounded-xl border border-border">
                {myTicketsQuery.data.map((ticket: any) => (
                  <div key={ticket.id} className="p-4 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="font-bold text-foreground text-sm">{ticket.subject}</span>
                        <Badge
                          variant={
                            ticket.status === "answered" || ticket.status === "closed"
                              ? "secondary"
                              : "outline"
                          }
                          className={`text-[10px] uppercase font-bold ${
                            ticket.status === "open"
                              ? "bg-amber-500/10 text-amber-700 border-amber-500/20"
                              : ticket.status === "closed"
                                ? "bg-muted text-muted-foreground border-border"
                                : "bg-emerald-500/10 text-emerald-700 border-emerald-500/20"
                          }`}
                        >
                          {ticket.status}
                        </Badge>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {new Date(ticket.createdAt).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>

                    <p className="text-muted-foreground leading-relaxed">{ticket.message}</p>

                    {ticket.replies && ticket.replies.length > 0 && (
                      <div className="mt-2 space-y-2 rounded-xl bg-pale p-3 border border-border">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">
                          Response from Staff:
                        </span>
                        {ticket.replies.map((reply: any, idx: number) => (
                          <div key={idx} className="space-y-1 text-xs">
                            <p className="text-foreground">{reply.message || reply.text}</p>
                            <span className="text-[10px] text-muted-foreground block">
                              {reply.sender || reply.author || "Support Engineer"} ·{" "}
                              {reply.createdAt
                                ? new Date(reply.createdAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : "Just now"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">
                You haven't opened any support tickets yet.
              </p>
            )}
          </Card>
        </TabsContent>

        {/* Tab 5: Account & Security */}
        <TabsContent value="account" className="space-y-6">
          <Card title="Account Profile">
            <div className="space-y-4 max-w-lg">
              <Field label="Full Name" htmlFor="account-full-name">
                <Input id="account-full-name" value={name || profile.display_name || ""} readOnly />
              </Field>
              <Field label="Email Address" htmlFor="account-email">
                <Input id="account-email" value={user.data?.email ?? ""} readOnly />
              </Field>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant="outline" size="sm" asChild className="text-xs font-semibold">
                  <Link to="/forgot-password">Change Password</Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={signOut}
                  className="text-xs font-semibold"
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </Card>

          {/* MFA / Two-Factor Authentication Section */}
          <MfaSettingsSection />

          <section className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 md:p-6">
            <h3 className="text-destructive font-bold text-base">Danger Zone</h3>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              Permanently deleting your account removes your page, blocks, products, and analytics.
              This action cannot be reversed.
            </p>
            <div className="mt-4 space-y-3">
              <Field label="Type DELETE to confirm" htmlFor="delete-account-confirm">
                <Input
                  id="delete-account-confirm"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="max-w-xs text-xs"
                />
              </Field>
              <Button
                variant="destructive"
                size="sm"
                disabled={confirm !== "DELETE" || busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await del({ data: { confirm } });
                    qc.clear();
                    await supabase.auth.signOut();
                    nav({ to: "/", replace: true });
                  } catch {
                    toast.error("Something went wrong, try again");
                    setBusy(false);
                  }
                }}
                className="font-bold text-xs"
              >
                Delete Account
              </Button>
            </div>
          </section>
        </TabsContent>
      </Tabs>

      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        initialPlan={targetPlan}
        profileId={profile.id}
      />
    </div>
  );
}

export default Settings;
