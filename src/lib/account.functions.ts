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
    for (const bucket of ["avatars", "products", "product-files"]) {
      const { data: files } = await supabaseAdmin.storage.from(bucket).list(uid, { limit: 1000 });
      if (files?.length) {
        await supabaseAdmin.storage.from(bucket).remove(files.map((f) => `${uid}/${f.name}`));
      }
    }
    const { error: profileErr } = await supabaseAdmin.from("profiles").delete().eq("user_id", uid);
    if (profileErr) {
      throw new Error("Couldn't delete account profiles. Try again.");
    }
    const { error } = await supabaseAdmin.auth.admin.deleteUser(uid);
    if (error) throw new Error("Couldn't delete account. Try again.");
    return { ok: true };
  });
