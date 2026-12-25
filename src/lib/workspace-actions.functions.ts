/**
 * Server functions for:
 * - Item 5: Automated DNS TXT verification for custom_domain_verifications (DoH lookup via Cloudflare DNS JSON API)
 * - Item 6: Revoke team seat invite
 * - Item 7: Export owner leads as formula-injection-safe CSV
 *
 * All functions require requireSupabaseAuth and scope to caller's profile.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { escapeCsvCell, isSafeHttpUrl, type BulkQrRowInput } from "./qr-bulk-csv";
import { fetchWithTimeout } from "./safe-fetch";

const untyped = (c: unknown) => c as any;

export const verifyCustomDomainDns = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { id: string; profileId: string }) => ({
    id: String(raw?.id ?? "").trim(),
    profileId: String(raw?.profileId ?? "").trim(),
  }))
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { data: row, error } = await untyped(supabase)
      .from("custom_domain_verifications")
      .select("id, domain, txt_token, verified_at")
      .eq("id", data.id)
      .eq("profile_id", data.profileId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Domain record not found.");

    const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(row.domain)}&type=TXT`;
    const res = await fetchWithTimeout(url, {
      timeoutMs: 6000,
      headers: { Accept: "application/dns-json" },
    });
    if (!res.ok) {
      return { verified: false, status: "lookup_failed" as const, domain: row.domain as string };
    }
    const json = (await res.json()) as { Answer?: Array<{ data?: string }> };
    const answers = (json.Answer ?? []).map((a) => String(a.data ?? "").replace(/^"|"$/g, ""));
    const matched = answers.some((val) => val.includes(String(row.txt_token)));

    if (matched) {
      await untyped(supabase)
        .from("custom_domain_verifications")
        .update({ verified_at: new Date().toISOString() })
        .eq("id", row.id)
        .eq("profile_id", data.profileId);
      return { verified: true, status: "verified" as const, domain: row.domain as string };
    }
    return { verified: false, status: "pending" as const, domain: row.domain as string };
  });

export const revokeTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { id: string; profileId: string }) => ({
    id: String(raw?.id ?? "").trim(),
    profileId: String(raw?.profileId ?? "").trim(),
  }))
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { error } = await untyped(supabase)
      .from("team_members")
      .delete()
      .eq("id", data.id)
      .eq("profile_id", data.profileId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const exportMyLeadsCsv = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { profileId: string }) => ({
    profileId: String(raw?.profileId ?? "").trim(),
  }))
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    const { data: rows, error } = await untyped(supabase)
      .from("leads")
      .select("id, name, email, phone, message, created_at")
      .eq("profile_id", data.profileId)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    const list = (rows ?? []) as Array<{
      id: string;
      name?: string | null;
      email?: string | null;
      phone?: string | null;
      message?: string | null;
      created_at?: string | null;
    }>;
    const header = ["id", "name", "email", "phone", "message", "created_at"].join(",");
    const lines = list.map((r) =>
      [
        escapeCsvCell(r.id),
        escapeCsvCell(r.name ?? ""),
        escapeCsvCell(r.email ?? ""),
        escapeCsvCell(r.phone ?? ""),
        escapeCsvCell(r.message ?? ""),
        escapeCsvCell(r.created_at ?? ""),
      ].join(","),
    );
    return { count: list.length, csv: [header, ...lines].join("\n") };
  });

export const saveBulkQrCodes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: { profileId: string; rows: BulkQrRowInput[] }) => {
    const profileId = String(raw?.profileId ?? "").trim();
    if (!profileId) throw new Error("Profile is required.");
    const rows = Array.isArray(raw?.rows) ? raw.rows.slice(0, 100) : [];
    if (rows.length === 0) throw new Error("No valid rows to save.");
    return { profileId, rows };
  })
  .handler(async ({ context, data }) => {
    const { supabase } = context;
    let saved = 0;
    const failed: { code: string; message: string }[] = [];

    for (const row of data.rows) {
      const code = String(row.code ?? "")
        .trim()
        .toUpperCase();
      if (!code || !isSafeHttpUrl(row.destinationUrl)) {
        failed.push({ code: code || "(empty)", message: "Invalid code or URL." });
        continue;
      }
      const { error } = await untyped(supabase)
        .from("qr_assignments")
        .update({
          destination_url: row.destinationUrl.trim(),
          label: row.label?.trim() || null,
          folder: row.folder?.trim() || null,
          tags: row.tags ?? [],
        })
        .eq("code", code)
        .eq("owner_profile_id", data.profileId);
      if (error) {
        failed.push({ code, message: error.message });
      } else {
        saved += 1;
      }
    }

    return { saved, failed };
  });
