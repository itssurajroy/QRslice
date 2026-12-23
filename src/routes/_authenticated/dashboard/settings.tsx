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
  Palette,
  Receipt,
  Calendar,
  RefreshCw,
  User,
  Globe,
  IndianRupee,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
  Send,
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
import { PLANS, isPaid, planDisplayName } from "@/lib/plans";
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

export const Route = createFileRoute("/_authenticated/dashboard/settings")({
  head: () => panelHead("Settings", "Manage your QRslice settings."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-12 w-full max-w-96 rounded-xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  ),
  component: Settings,
});

// Plain-English labels for the cleanup warning codes returned by
// deleteMyAccount (see src/lib/account.functions.ts). Unknown codes
// fall back to a generic label; the raw code is still shown in the
// dialog so support can identify what was left behind.
function cleanupWarningLabel(warning: string): string {
  switch (warning) {
    case "storage:avatars":
      return "Your avatar image";
    case "storage:products":
      return "Your product images";
    case "storage:product-files":
      return "Your uploaded product files";
    case "profiles":
      return "Your profile record";
    default:
      return "Some of your account data";
  }
}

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
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  // Non-null when the account was deleted but some data could not be
  // removed; the warning dialog must be acknowledged before sign-out.
  const [cleanupWarnings, setCleanupWarnings] = useState<string[] | null>(null);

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
      if (error) throw error;
      return data ?? [];
    },
  });

  const currentPlanId = subQuery.data?.plan || profile.plan || "free";
  const plan = PLANS.find((p) => p.id === currentPlanId) ?? PLANS[0];
  const [domain, setDomain] = useState(profile.custom_domain ?? "");
  const [domainError, setDomainError] = useState<string | null>(null);
  const [savingDomain, setSavingDomain] = useState(false);
  const [qrColor, setQrColor] = useState(profile.qr_color ?? "#4328D9");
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
      toast.success("Support ticket submitted.");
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

  // Runs after deleteMyAccount succeeds: the auth user is already gone,
  // so a sign-out error must not block leaving the dashboard.
  async function finishAccountDeletion() {
    qc.clear();
    try {
      await supabase.auth.signOut();
    } catch {
      // Session is already invalid because the account was deleted.
    } finally {
      nav({ to: "/", replace: true });
    }
  }

  return (
    <div className="space-y-6">
      <header className="border-b-2 border-[#DDD3FF] pb-6">
        <span className="text-xs font-bold tracking-wide text-[#4328D9] uppercase">
          {planDisplayName(profile.plan)} plan · @{profile.username}
        </span>
        <h1 className="mt-2 text-3xl font-black tracking-[-0.03em] text-[#17142B] sm:text-4xl">
          Settings
        </h1>
        <p className="mt-1 text-sm font-medium text-[#4B4763]">
          Plan, billing, payments, branding, support and account security.
        </p>
      </header>

      <Tabs defaultValue="billing" className="space-y-6">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1.5 rounded-xl border-2 border-[#DDD3FF] bg-[#FBFAFF] p-1.5">
          <TabsTrigger
            value="billing"
            className="min-h-11 gap-2 rounded-lg px-4 text-xs font-bold data-[state=active]:border data-[state=active]:border-[#17142B] data-[state=active]:bg-[#5738F5] data-[state=active]:text-white data-[state=active]:shadow-[2px_2px_0_#17142B]"
          >
            <CreditCard className="h-3.5 w-3.5" />
            Plan & Billing
          </TabsTrigger>
          <TabsTrigger
            value="payments"
            className="gap-2 rounded-full px-4 py-2 text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#4328D9] data-[state=active]:shadow-sm"
          >
            <IndianRupee className="h-3.5 w-3.5" />
            Payments & UPI
          </TabsTrigger>
          <TabsTrigger
            value="branding"
            className="gap-2 rounded-full px-4 py-2 text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#4328D9] data-[state=active]:shadow-sm"
          >
            <Palette className="h-3.5 w-3.5" />
            Branding & Domain
          </TabsTrigger>
          <TabsTrigger
            value="support"
            className="gap-2 rounded-full px-4 py-2 text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#4328D9] data-[state=active]:shadow-sm"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Support & Help
          </TabsTrigger>
          <TabsTrigger
            value="account"
            className="gap-2 rounded-full px-4 py-2 text-xs font-bold data-[state=active]:bg-white data-[state=active]:text-[#4328D9] data-[state=active]:shadow-sm"
          >
            <User className="h-3.5 w-3.5" />
            Account & Security
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Billing & Plans */}
        <TabsContent value="billing" className="space-y-6">
          <Card
            title={`Plan & subscription: ${planDisplayName(currentPlanId)}`}
            desc={
              subQuery.data?.hasSubscription
                ? `Active subscription • ₹${subQuery.data?.amountInr} / ${subQuery.data?.billingCycle}`
                : currentPlanId === "free"
                  ? "Free forever • Standard limits"
                  : `Active plan • ${plan?.price}`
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
                className="min-h-11 rounded-full px-3.5 py-2 text-xs font-bold"
              >
                {planDisplayName(currentPlanId)}
              </Badge>
            }
          >
            <div className="space-y-4">
              {subQuery.isLoading ? (
                <div className="space-y-2 rounded-2xl border-2 border-[#DDD3FF] bg-[#FBFAFF] p-4">
                  <div className="h-4 w-48 animate-pulse rounded bg-[#EEEAFE]" />
                  <div className="h-4 w-64 animate-pulse rounded bg-[#EEEAFE]" />
                </div>
              ) : subQuery.isError ? (
                <p className="rounded-2xl bg-lavender px-4 py-3 text-xs font-semibold text-[#4328D9]">
                  Couldn&apos;t load live subscription status — showing the plan saved on your
                  profile.{" "}
                  <button
                    type="button"
                    className="font-bold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/40"
                    onClick={() => subQuery.refetch()}
                  >
                    Try again
                  </button>
                </p>
              ) : null}
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 text-sm">
                {plan?.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 flex-none text-primary" />
                    <span>{f}</span>
                  </li>
                ))}
                {currentPlanId === "business" && (
                  <li className="flex items-center gap-2 font-semibold text-[#17142B]">
                    <Check className="h-4 w-4 flex-none text-primary" />
                    <span>Up to 3 Link-in-bio Profiles</span>
                  </li>
                )}
              </ul>

              <div className="space-y-2.5 rounded-2xl border-2 border-[#DDD3FF] bg-[#FBFAFF] p-4 text-xs shadow-[2px_2px_0_#E4DEFF]">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Billing Status:
                  </span>
                  <span className="font-semibold capitalize text-foreground">
                    {subQuery.data?.status === "cancelled" && subQuery.data?.accessUntil
                      ? "cancelled — access until period end"
                      : subQuery.data?.status === "past_due"
                        ? "past due — payment needed"
                        : subQuery.data?.status ||
                          (currentPlanId !== "free" ? "active" : "free tier")}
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
                    className="h-11 rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-5 font-bold text-white shadow-[3px_3px_0_#17142B] transition hover:-translate-y-0.5 hover:bg-[#4328D9]"
                    onClick={() => {
                      setTargetPlan("business");
                      setCheckoutOpen(true);
                    }}
                  >
                    Upgrade to Business (₹299/mo)
                  </Button>
                )}
                {currentPlanId === "free" && (
                  <Button
                    variant="outline"
                    className="h-11 rounded-xl border-2 border-[#DDD3FF] px-5 font-bold text-[#17142B] hover:border-[#5738F5]/60 hover:bg-[#F4F1FF]"
                    onClick={() => {
                      setTargetPlan("pro");
                      setCheckoutOpen(true);
                    }}
                  >
                    Upgrade to Pro (₹149/mo)
                  </Button>
                )}
                {subQuery.data?.hasSubscription && (
                  <>
                    <Button
                      variant="ghost"
                      className="h-11 text-destructive hover:bg-destructive/10"
                      disabled={cancelling}
                      onClick={() => setCancelConfirmOpen(true)}
                    >
                      {cancelling ? "Cancelling…" : "Cancel subscription"}
                    </Button>
                    <AlertDialog open={cancelConfirmOpen} onOpenChange={setCancelConfirmOpen}>
                      <AlertDialogContent className="rounded-2xl">
                        <AlertDialogHeader>
                          <AlertDialogTitle>Cancel your subscription?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Your page will return to Free at the end of the billing period. Paid
                            features stay active until then.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={cancelling}>Keep my plan</AlertDialogCancel>
                          <AlertDialogAction
                            disabled={cancelling}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={async (e) => {
                              e.preventDefault();
                              setCancelling(true);
                              try {
                                await cancelSubFn({
                                  data: { subscriptionId: subQuery.data?.subscription?.id },
                                });
                                await qc.invalidateQueries({ queryKey: ["subscription-status"] });
                                await qc.invalidateQueries({ queryKey: ["my-profile"] });
                                toast.success(
                                  "Subscription cancelled. Paid access continues until the end of your billing period.",
                                );
                              } catch {
                                toast.error("Could not cancel subscription. Please try again.");
                              } finally {
                                setCancelling(false);
                                setCancelConfirmOpen(false);
                              }
                            }}
                          >
                            {cancelling ? "Cancelling…" : "Yes, cancel subscription"}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </>
                )}
              </div>
            </div>
          </Card>

          {/* Plan Comparison Grid */}
          <section aria-label="Compare plans" className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                id: "free" as const,
                name: "Free",
                monthly: "₹0",
                annual: "Free forever",
                desc: "1 creator page, up to 100 links, direct UPI tips (0% platform fee).",
                featured: false,
              },
              {
                id: "pro" as const,
                name: "Pro",
                monthly: "₹149",
                annual: "₹1,430 / year",
                desc: "Custom styling, high-res QR exports, CSV leads export, and extended analytics.",
                featured: true,
              },
              {
                id: "business" as const,
                name: "Business",
                monthly: "₹299",
                annual: "₹2,870 / year",
                desc: "Up to 3 link-in-bio profiles, dynamic QR routing, and priority business features.",
                featured: false,
              },
            ].map((tier) => {
              const isCurrent = currentPlanId === tier.id;
              return (
                <article
                  key={tier.id}
                  className={`qs-card flex min-w-0 flex-col justify-between rounded-2xl border-2 bg-white p-5 ${
                    isCurrent || tier.featured
                      ? "border-[#17142B] shadow-[4px_4px_0_#5738F5]"
                      : "border-[#DDD3FF] shadow-[3px_3px_0_#E4DEFF]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-black tracking-tight text-[#17142B]">
                        {tier.name}
                      </h3>
                      {isCurrent && (
                        <Badge className="bg-[#EEEAFE] text-[#4328D9] text-[11px] font-bold">
                          Current
                        </Badge>
                      )}
                    </div>
                    <p className="mt-3 text-3xl font-black tracking-tight text-[#17142B]">
                      {tier.monthly}
                      <span className="ml-1 text-xs font-semibold text-[#4B4763]">/ mo</span>
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#4328D9]">{tier.annual}</p>
                    <p className="mt-3 text-xs leading-relaxed text-[#4B4763]">{tier.desc}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#F0ECFF]">
                    {tier.id === "free" ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled
                        className="h-11 w-full rounded-xl border-2 border-[#DDD3FF] text-xs font-bold"
                      >
                        {isCurrent ? "Current plan" : "Available on cancel"}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        disabled={isCurrent}
                        onClick={() => {
                          setTargetPlan(tier.id);
                          setCheckoutOpen(true);
                        }}
                        className="h-11 w-full rounded-xl border-2 border-[#17142B] bg-[#5738F5] text-xs font-bold text-white shadow-[2px_2px_0_#17142B] transition hover:bg-[#4328D9] disabled:opacity-60"
                      >
                        {isCurrent ? "Current plan" : `Switch to ${tier.name}`}
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>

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
                      planDisplayName(r.plan),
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
                <Skeleton className="h-14 rounded-2xl" />
              ) : receiptsQuery.isError ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Couldn&apos;t load your invoices right now.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full px-4 font-bold"
                    onClick={() => receiptsQuery.refetch()}
                  >
                    Try again
                  </Button>
                </div>
              ) : receiptsQuery.data && receiptsQuery.data.length > 0 ? (
                <div className="divide-y divide-primary/10 overflow-hidden rounded-2xl border border-primary/10">
                  {receiptsQuery.data.map((rec) => (
                    <div key={rec.id} className="flex items-center justify-between p-3.5 text-xs">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Receipt className="h-3.5 w-3.5 text-primary" />
                          <span className="font-bold text-foreground">
                            {planDisplayName(rec.plan)} plan ({rec.billing_cycle})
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
                        <span className="font-bold text-foreground">₹{rec.amount_inr}</span>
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
            desc="Payments go directly to this UPI ID. QRslice does not hold the money."
            action={
              <span className="rounded-full bg-lavender px-3 py-1 text-xs font-bold text-[#4328D9]">
                0% Platform Fee
              </span>
            }
          >
            <div className="space-y-4 max-w-2xl">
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

              <div className="space-y-2 rounded-2xl border border-primary/15 bg-lavender/50 p-4 text-xs">
                <div className="flex items-center gap-2 font-bold text-[#4328D9]">
                  <ShieldCheck className="h-4 w-4 flex-none text-primary" />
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
                <div className="flex items-center justify-between rounded-2xl border border-primary/15 bg-lavender/50 p-3.5 text-xs font-semibold text-[#17142B]">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    <span>
                      Active on your public profile: <strong>{profile.upi_id}</strong>
                    </span>
                  </div>
                  <a
                    href={`/${profile.username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#4328D9] underline"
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-lavender/50 p-4 text-xs">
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
                        const msg = "Select a valid hex colour (e.g. #4328D9).";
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
                  Hide the QRslice attribution on your page and QR downloads.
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
                <div className="space-y-2 max-w-2xl">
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
                <div className="space-y-3 rounded-2xl border border-primary/10 bg-lavender/40 p-4">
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

                  <div className="overflow-x-auto rounded-2xl border border-primary/10 bg-white">
                    <table className="w-full min-w-[520px] text-sm">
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
                      <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      After adding the record, contact support to verify the domain and enable SSL —
                      saving the domain here does not switch it live by itself.
                    </span>
                    <span className="rounded bg-muted px-2 py-0.5 font-semibold text-foreground">
                      Propagation: 5–30 mins
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/10 bg-lavender/40 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-foreground">
                    Brand your bio link with your personal domain
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Custom root and subdomains (e.g. links.yourbrand.com) are included in Business,
                    with DNS verification and SSL enabled after setup.
                  </p>
                </div>
                <Button
                  onClick={() => {
                    setTargetPlan("business");
                    setCheckoutOpen(true);
                  }}
                  className="shrink-0 rounded-full px-5 text-xs font-bold text-white bg-[#5738F5] hover:bg-[#4328D9]"
                >
                  Upgrade to Business (₹299/mo)
                </Button>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* Tab 4: Support & Help Tickets (F9) */}
        <TabsContent value="support" className="space-y-6">
          <Card title="Support" desc="Send a message to support.">
            <form onSubmit={handleCreateTicket} className="space-y-4 max-w-2xl">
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

              <Button
                type="submit"
                disabled={submittingTicket}
                className="gap-2 rounded-full px-5 text-xs font-bold text-white bg-[#5738F5] hover:bg-[#4328D9]"
              >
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
              <Skeleton className="h-24 rounded-2xl" />
            ) : myTicketsQuery.isError ? (
              <div className="space-y-3 py-2 text-center">
                <p className="text-sm text-muted-foreground">
                  Couldn&apos;t load your support tickets right now.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full px-4 font-bold"
                  onClick={() => myTicketsQuery.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : myTicketsQuery.data && myTicketsQuery.data.length > 0 ? (
              <div className="divide-y divide-primary/10 overflow-hidden rounded-2xl border border-primary/10">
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
                              ? "border-primary/25 bg-lavender text-[#4328D9]"
                              : ticket.status === "closed"
                                ? "border-border bg-muted text-muted-foreground"
                                : "border-success/25 bg-success/10 text-success"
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
                      <div className="mt-2 space-y-2 rounded-2xl border border-primary/10 bg-lavender/40 p-3.5">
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
            <div className="space-y-4 max-w-2xl">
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
            <h2 className="text-base font-bold text-destructive">Delete account</h2>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              Permanently deleting your account removes your page, blocks, leads, and analytics.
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
                    const result = await del({ data: { confirm } });
                    const warnings = result.cleanupWarnings ?? [];
                    if (warnings.length > 0) {
                      // Account is deleted but cleanup is incomplete.
                      // Show the warning dialog first; signing out
                      // happens when the user acknowledges it. Busy
                      // stays true so deletion cannot be re-triggered.
                      setCleanupWarnings(warnings);
                      return;
                    }
                    toast.success("Your account has been deleted.");
                    await finishAccountDeletion();
                  } catch {
                    toast.error("Something went wrong, try again");
                    setBusy(false);
                  }
                }}
                className="font-bold text-xs"
              >
                {busy ? "Deleting…" : "Delete Account"}
              </Button>
            </div>
          </section>

          {/* Shown only when deletion succeeded but cleanup did not.
              It cannot be dismissed without acknowledging, because
              sign-out (and leaving this page) happens on that click. */}
          <AlertDialog open={cleanupWarnings !== null} onOpenChange={() => {}}>
            <AlertDialogContent className="rounded-2xl">
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Your account is deleted, but cleanup is incomplete
                </AlertDialogTitle>
                <AlertDialogDescription>
                  You can no longer sign in with this account. However, we could not remove
                  everything listed below, so some of your data may still be stored. Contact QRslice
                  support and quote the reference codes so the remaining data can be removed.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <ul className="space-y-1.5 text-sm">
                {(cleanupWarnings ?? []).map((warning) => (
                  <li key={warning} className="flex flex-wrap items-baseline gap-x-2">
                    <span>{cleanupWarningLabel(warning)}</span>
                    <span className="text-xs text-muted-foreground">({warning})</span>
                  </li>
                ))}
              </ul>
              <AlertDialogFooter>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={async (e) => {
                    e.preventDefault();
                    await finishAccountDeletion();
                  }}
                >
                  I understand — sign me out
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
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
