import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Database, Globe, KeyRound, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BLOG_POSTS } from "@/lib/blog-posts";
import { panelHead } from "@/lib/metadata";
import { adminRevokeApiKey, getAdminWorkspaceOverview } from "@/lib/admin-workspace.functions";

export const Route = createFileRoute("/_authenticated/admin/workspace")({
  head: () =>
    panelHead(
      "Workspace & CMS",
      "Admin oversight for API keys, custom domains, team seats, blog posts, and migrations.",
    ),
  component: AdminWorkspacePage,
});

function AdminWorkspacePage() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["admin-workspace"],
    queryFn: () => getAdminWorkspaceOverview(),
  });

  const revokeMut = useMutation({
    mutationFn: (id: string) => adminRevokeApiKey({ data: { id } }),
    onSuccess: () => {
      toast.success("API key revoked.");
      void qc.invalidateQueries({ queryKey: ["admin-workspace"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not revoke API key."),
  });

  const data = query.data;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header>
        <h1 className="text-2xl font-black tracking-tight text-[#17142B]">
          Workspace, Content &amp; System
        </h1>
        <p className="mt-1 text-sm font-medium text-[#4B4566]">
          Live oversight for API keys, custom domains, team seats, blog content, and migrations.
        </p>
      </header>

      {query.isError && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700"
        >
          {query.error instanceof Error ? query.error.message : "Could not load workspace data."}
        </div>
      )}

      {/* 1. API Keys */}
      <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#5738F5]" aria-hidden />
          <h2 className="text-lg font-black text-[#17142B]">
            API Keys ({data?.apiKeys.length ?? 0})
          </h2>
        </div>
        <div className="mt-3 space-y-2">
          {(data?.apiKeys ?? []).length === 0 ? (
            <p className="text-xs text-[#6B6584]">No data yet.</p>
          ) : (
            (data?.apiKeys ?? []).map((k) => (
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
                    onClick={() => revokeMut.mutate(k.id)}
                    disabled={revokeMut.isPending}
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

      {/* 2. Custom Domains */}
      <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-[#5738F5]" aria-hidden />
          <h2 className="text-lg font-black text-[#17142B]">
            Custom Domains ({data?.domains.length ?? 0})
          </h2>
        </div>
        <div className="mt-3 space-y-2">
          {(data?.domains ?? []).length === 0 ? (
            <p className="text-xs text-[#6B6584]">No data yet.</p>
          ) : (
            (data?.domains ?? []).map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#DDD3FF] bg-[#FBFAFF] p-3 text-xs"
              >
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
              </div>
            ))
          )}
        </div>
      </section>

      {/* 3. Team Seats */}
      <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#5738F5]" aria-hidden />
          <h2 className="text-lg font-black text-[#17142B]">
            Team Seats ({data?.teamMembers.length ?? 0})
          </h2>
        </div>
        <div className="mt-3 space-y-2">
          {(data?.teamMembers ?? []).length === 0 ? (
            <p className="text-xs text-[#6B6584]">No data yet.</p>
          ) : (
            (data?.teamMembers ?? []).map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#DDD3FF] bg-[#FBFAFF] p-3 text-xs"
              >
                <span className="font-bold text-[#17142B]">{m.invited_email}</span>
                <span className="rounded-full bg-[#EEEAFE] px-2.5 py-0.5 font-bold text-[#4328D9] uppercase">
                  {m.role}
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 4. Blog & Migrations Summary */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#5738F5]" aria-hidden />
            <h2 className="text-base font-black text-[#17142B]">
              Blog Posts ({BLOG_POSTS.length})
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#4B4566]">
            Published with WebP images, OG tags, and AdSense-ready editorial links.
          </p>
          <Link
            to="/blog"
            className="mt-3 inline-flex text-xs font-bold text-[#4328D9] hover:underline"
          >
            View live blog →
          </Link>
        </section>

        <section className="rounded-2xl border-2 border-[#E4DEFF] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[#5738F5]" aria-hidden />
            <h2 className="text-base font-black text-[#17142B]">Migrations &amp; Backups</h2>
          </div>
          <p className="mt-1 text-xs text-[#4B4566]">
            Schema migrations <code>0000</code>–<code>0030</code> applied on Supabase{" "}
            <code>ecbfazjufxsjibmgbdhw</code>. Platform backups managed by Supabase.
          </p>
        </section>
      </div>
    </div>
  );
}
