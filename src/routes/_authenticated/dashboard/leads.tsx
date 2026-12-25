import { panelHead } from "@/lib/metadata";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { Users, Download, Mail, Search, Clock, TrendingUp, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/lib/dashboard";
import { Card, ProBadge } from "@/components/dashboard/ProBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { downloadCsv } from "@/lib/csv";
import type { Lead } from "@/lib/types";
import { isPaid } from "@/lib/plans";
import { checkAccess } from "@/lib/admin";
import { CheckoutModal } from "@/components/dashboard/CheckoutModal";
import { SubscribersCsvButton } from "@/components/dashboard/SubscribersCsvButton";

export const Route = createFileRoute("/_authenticated/dashboard/leads")({
  head: () => panelHead("Leads", "Contacts collected from your page."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48 rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Skeleton className="h-28 rounded-2xl border-2 border-[#DDD3FF]" />
        <Skeleton className="h-28 rounded-2xl border-2 border-[#DDD3FF]" />
        <Skeleton className="h-28 rounded-2xl border-2 border-[#DDD3FF]" />
        <Skeleton className="h-28 rounded-2xl border-2 border-[#DDD3FF]" />
      </div>
      <Skeleton className="h-64 rounded-2xl border-2 border-[#DDD3FF]" />
    </div>
  ),
  component: LeadsPage,
});

function LeadsPage() {
  const profile = useProfile();
  const access = useQuery({ queryKey: ["account-access"], queryFn: () => checkAccess() });
  const paid = isPaid(profile.plan) || Boolean(access.data?.admin);
  const [search, setSearch] = useState("");
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const leads = useQuery({
    queryKey: ["leads", profile.id],
    queryFn: async (): Promise<Lead[]> => {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .eq("profile_id", profile.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as Lead[]) ?? [];
    },
  });

  const allLeads = useMemo(() => leads.data ?? [], [leads.data]);

  // Analytics calculation
  const totalCount = allLeads.length;
  const now = Date.now();
  const last7DaysCount = useMemo(() => {
    const cutoff = now - 7 * 864e5;
    return allLeads.filter((l) => new Date(l.created_at).getTime() >= cutoff).length;
  }, [allLeads, now]);

  const last24hCount = useMemo(() => {
    const cutoff = now - 864e5;
    return allLeads.filter((l) => new Date(l.created_at).getTime() >= cutoff).length;
  }, [allLeads, now]);

  // Free plan: only the first 10 contacts are visible or searchable.
  const accessibleLeads = useMemo(
    () => (paid ? allLeads : allLeads.slice(0, 10)),
    [allLeads, paid],
  );
  const filteredLeads = useMemo(() => {
    if (!search.trim()) return accessibleLeads;
    const q = search.trim().toLowerCase();
    return accessibleLeads.filter((l) => l.email.toLowerCase().includes(q));
  }, [accessibleLeads, search]);

  const visibleLeads = filteredLeads;

  function exportCsv() {
    if (!paid) {
      toast.info("CSV export is a Pro feature.");
      setUpgradeOpen(true);
      return;
    }
    if (!allLeads.length) {
      toast.error("No leads to export.");
      return;
    }
    const rows = [
      ["Email", "Captured At"],
      ...allLeads.map((l) => [l.email, new Date(l.created_at).toISOString()]),
    ];
    downloadCsv(`qrslice-leads-${profile.username}.csv`, rows);
    toast.success(`Exported ${allLeads.length} leads to CSV.`);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b-2 border-[#DDD3FF] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-[-0.03em] text-[#17142B] sm:text-4xl">
            Leads
          </h1>
          <p className="mt-1 text-sm font-medium text-[#4B4763]">
            Subscribers captured from your page. Free shows the first 10 contacts; CSV export is
            Pro.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SubscribersCsvButton />
          <Button
            type="button"
            onClick={exportCsv}
            className="h-11 shrink-0 rounded-xl border-2 border-[#17142B] bg-[#5738F5] px-5 text-sm font-bold text-white shadow-[2px_2px_0_#17142B] transition hover:bg-[#4328D9]"
          >
            {paid ? <Download className="mr-2 h-4 w-4" /> : <Lock className="mr-2 h-4 w-4" />}
            <span>Export CSV</span>
          </Button>
        </div>
      </header>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-[3px_3px_0_#E4DEFF]">
          <div className="flex items-center justify-between text-[#4B4763]">
            <span className="text-xs font-extrabold uppercase tracking-wider">Total Leads</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-black tracking-tight text-[#17142B]">
            {leads.isLoading ? "…" : leads.isError ? "—" : totalCount.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-[11px] text-[#4B4763]">
            {!paid && totalCount > 10
              ? "Free plan shows the first 10 contacts below"
              : "Contacts from your page"}
          </p>
        </div>

        <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-[3px_3px_0_#E4DEFF]">
          <div className="flex items-center justify-between text-[#4B4763]">
            <span className="text-xs font-extrabold uppercase tracking-wider">Last 7 Days</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-black tracking-tight text-[#17142B]">
            {leads.isLoading ? "…" : leads.isError ? "—" : last7DaysCount.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-[11px] text-[#4B4763]">New contacts in the last 7 days</p>
        </div>

        <div className="qs-card rounded-2xl border-2 border-[#DDD3FF] bg-white p-5 shadow-[3px_3px_0_#E4DEFF]">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Past 24 Hours</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#5738F5]">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {leads.isLoading ? "…" : leads.isError ? "—" : last24hCount.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            New contacts in the last 24 hours
          </p>
        </div>

        <div className="rounded-2xl border border-white bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Latest Lead</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#5738F5]">
              <Mail className="h-4 w-4" />
            </div>
          </div>
          <p
            className="mt-2 truncate text-base font-bold text-foreground"
            title={allLeads[0]?.email}
          >
            {leads.isLoading ? "…" : leads.isError ? "—" : (allLeads[0]?.email ?? "No leads yet")}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {leads.isLoading || leads.isError || !allLeads[0]
              ? "Most recent contact from your page"
              : `Captured ${new Date(allLeads[0].created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`}
          </p>
        </div>
      </div>

      {/* Free plan limit */}
      {!paid && allLeads.length > 10 && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#DDD6FE] bg-[#EEEAFE]/60 p-5 sm:flex-row sm:items-center">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-[#17142B]">
              You&rsquo;ve collected {totalCount} leads — Free shows the first 10.
            </p>
            <p className="text-xs font-medium text-[#6B6584]">
              Upgrade to Pro to view every lead and export them to CSV.
            </p>
          </div>
          <Button
            size="sm"
            className="h-10 shrink-0 gap-1.5 rounded-full bg-[#5738F5] px-5 text-xs font-bold text-white hover:bg-[#4328D9]"
            onClick={() => setUpgradeOpen(true)}
          >
            Upgrade to Pro — ₹149/mo
          </Button>
        </div>
      )}

      {/* Contacts */}
      <Card
        title="Contacts"
        desc="Email addresses submitted through your page."
        action={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={exportCsv}
              className="gap-1.5 text-xs font-bold"
            >
              {!paid ? (
                <>
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Export to CSV</span>
                  <ProBadge asSpan />
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>Export to CSV</span>
                </>
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6584]" />
              <Input
                aria-label="Search leads by email"
                placeholder="Search leads by email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-11 rounded-full border-[#DDD6FE] pl-10 text-sm font-medium focus-visible:border-[#5738F5] focus-visible:ring-4 focus-visible:ring-[#5738F5]/15"
              />
            </div>
          </div>

          {leads.isError ? (
            <p role="alert" className="text-sm text-destructive py-4">
              Couldn't load leads.{" "}
              <Button size="sm" variant="outline" onClick={() => leads.refetch()}>
                Try again
              </Button>
            </p>
          ) : leads.isLoading ? (
            <Skeleton className="h-40" />
          ) : !allLeads.length ? (
            <div className="py-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Mail className="h-6 w-6" />
              </div>
              <p className="font-bold text-foreground">No contacts yet</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Add an email capture block to your page to collect contacts.
              </p>
              <Button
                asChild
                className="mt-4 h-11 rounded-full bg-[#5738F5] px-5 font-bold text-white hover:bg-[#4328D9]"
              >
                <a href="/dashboard/blocks">Add an Email Capture block</a>
              </Button>
            </div>
          ) : !filteredLeads.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No leads match "{search}".
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="text-left text-xs font-bold uppercase text-muted-foreground border-b border-border">
                    <th scope="col" className="py-2.5 pr-3">
                      Email
                    </th>
                    <th scope="col" className="pr-3">
                      Date
                    </th>
                    <th scope="col">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleLeads.map((l) => (
                    <tr key={l.id} className="border-b border-border/50 text-foreground">
                      <td className="py-3 font-medium">
                        <div className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="break-all">{l.email}</span>
                        </div>
                      </td>
                      <td className="text-xs text-muted-foreground">
                        {new Date(l.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td>
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                          Page signup
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      <CheckoutModal
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        initialPlan="pro"
        profileId={profile.id}
      />
    </div>
  );
}
