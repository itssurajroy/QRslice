import { panelHead } from "@/lib/metadata";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { Users, Download, Mail, Search, Clock, Sparkles, TrendingUp, Lock } from "lucide-react";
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

export const Route = createFileRoute("/_authenticated/dashboard/leads")({
  head: () => panelHead("Leads & CRM", "Manage your captured leads and audience contacts."),
  pendingComponent: () => (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <Skeleton className="h-64 rounded-2xl" />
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

  const filteredLeads = useMemo(() => {
    if (!search.trim()) return allLeads;
    const q = search.trim().toLowerCase();
    return allLeads.filter((l) => l.email.toLowerCase().includes(q));
  }, [allLeads, search]);

  const visibleLeads = useMemo(() => {
    return !paid ? filteredLeads.slice(0, 10) : filteredLeads;
  }, [filteredLeads, paid]);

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
      ["Email Address", "Captured At"],
      ...allLeads.map((l) => [l.email, new Date(l.created_at).toISOString()]),
    ];
    downloadCsv(`qrslice-leads-${profile.username}.csv`, rows);
    toast.success(`Exported ${allLeads.length} leads to CSV.`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-foreground">Leads &amp; CRM</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Track subscribers and audience contacts captured from your creator page.
        </p>
      </div>

      {/* Analytics Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Total Leads</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-foreground">
            {!paid ? Math.min(totalCount, 10) : totalCount}
            {!paid && totalCount > 10 && (
              <span className="ml-1 text-sm font-normal text-muted-foreground">
                ({totalCount} collected)
              </span>
            )}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {!paid
              ? "Free plan displays up to 10 contacts"
              : "Subscribers collected from your creator page"}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Last 7 Days</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-foreground">{last7DaysCount}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            New contact submissions this week
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Past 24 Hours</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-foreground">{last24hCount}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Recent subscribers joined today</p>
        </div>
      </div>

      {/* Pro Limit Warning Banner */}
      {!paid && allLeads.length >= 10 && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-[#7C3AED]/20 bg-[#F6F3FF] p-4">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-[#171714]">You've collected 10/10 free leads.</p>
            <p className="text-xs text-muted-foreground">
              Upgrade to Pro for unlimited leads, advanced CRM attribution, and CSV export.
            </p>
          </div>
          <Button
            size="sm"
            className="bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold text-xs gap-1.5 shrink-0"
            onClick={() => setUpgradeOpen(true)}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Upgrade to Pro
          </Button>
        </div>
      )}

      {/* Leads CRM Table Card */}
      <Card
        title="Audience Leads & CRM"
        desc="Fan signups, client inquiries, and subscriber emails captured via your page blocks."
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
                  <ProBadge />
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
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search leads by email"
                placeholder="Search leads by email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 text-xs rounded-xl"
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
              <p className="font-bold text-foreground">No leads captured yet</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Add an Email Capture block to your page to collect newsletter subscribers, fan
                updates, or business inquiries.
              </p>
            </div>
          ) : !filteredLeads.length ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              No leads match "{search}".
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-bold uppercase text-muted-foreground border-b border-border">
                    <th className="py-2.5">Email Address</th>
                    <th>Date Captured</th>
                    <th>Source Block</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleLeads.map((l) => (
                    <tr key={l.id} className="border-b border-border/50 text-foreground">
                      <td className="py-3 font-medium">
                        <div className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{l.email}</span>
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
                          <Sparkles className="h-3 w-3" />
                          Email Capture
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
