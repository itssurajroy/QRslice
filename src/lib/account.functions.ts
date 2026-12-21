import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { confirm: string }) => d)
  .handler(async ({ data, context }) => {
    if (data.confirm !== "DELETE") throw new Error("Type DELETE to confirm");
    const { hasSupabaseAdminConfig, supabaseAdmin } =
      await import("@/integrations/supabase/client.server");
    if (!hasSupabaseAdminConfig()) {
      throw new Error("Account deletion service is temporarily unavailable.");
    }
    const uid = context.userId;
    // Collect every storage path first (paginated; a single list call
    // silently truncates). Nothing is deleted yet, so a failure here
    // leaves the account fully intact and safe to retry.
    const storagePaths = new Map<string, string[]>();
    for (const bucket of ["avatars", "products", "product-files"]) {
      const paths: string[] = [];
      const pageSize = 100;
      for (let offset = 0; ; offset += pageSize) {
        const { data: files, error: listErr } = await supabaseAdmin.storage
          .from(bucket)
          .list(uid, { limit: pageSize, offset });
        if (listErr) {
          throw new Error("Couldn't delete account. Try again.");
        }
        if (!files?.length) break;
        paths.push(...files.map((f) => `${uid}/${f.name}`));
        if (files.length < pageSize) break;
      }
      storagePaths.set(bucket, paths);
    }
    // Delete the auth user before any profile/storage cleanup. If this
    // fails (including FK restrictions from rows that must be removed
    // first), nothing destructive has happened and the user can retry.
    const { error } = await supabaseAdmin.auth.admin.deleteUser(uid);
    if (error) throw new Error("Couldn't delete account. Try again.");
    // The account is gone from here on; cleanup failures cannot be
    // retried by the user, so surface them instead of hiding them.
    const cleanupWarnings: string[] = [];
    for (const [bucket, paths] of storagePaths) {
      for (let i = 0; i < paths.length; i += 100) {
        const { error: removeErr } = await supabaseAdmin.storage
          .from(bucket)
          .remove(paths.slice(i, i + 100));
        if (removeErr) {
          console.error(`[account.functions] storage cleanup failed for ${bucket}:`, removeErr);
          cleanupWarnings.push(`storage:${bucket}`);
          break;
        }
      }
    }
    const { error: profileErr } = await supabaseAdmin.from("profiles").delete().eq("user_id", uid);
    if (profileErr) {
      console.error("[account.functions] profile cleanup failed:", profileErr);
      cleanupWarnings.push("profiles");
    }
    return { ok: true, cleanupWarnings };
  });
