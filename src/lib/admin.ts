import { queryOptions } from "@tanstack/react-query";
import { getAdminData } from "./admin.functions";
import { supabase } from "@/integrations/supabase/client";

export type AccountAccess = {
  admin: boolean;
  moderator: boolean;
  suspended: boolean;
};

export async function checkAccess(): Promise<AccountAccess> {
  try {
    const { getAccess } = await import("./admin.functions");
    return await getAccess();
  } catch {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { admin: false, moderator: false, suspended: false };
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role, suspended")
      .eq("user_id", user.id)
      .maybeSingle();
    const suspended = Boolean(roleRow?.suspended);
    const role = roleRow?.role ?? "user";
    const admin = !suspended && role === "admin";
    const moderator = !suspended && (role === "admin" || role === "moderator");
    return {
      admin,
      moderator,
      suspended,
    };
  }
}

export async function fetchAdminData() {
  return await getAdminData();
}

export const adminQuery = queryOptions({
  queryKey: ["admin-data"],
  queryFn: () => fetchAdminData(),
  // Cache admin overview data briefly so switching admin tabs does not block
  // on a full refetch every click. Mutations explicitly invalidate ["admin-data"].
  staleTime: 30_000,
  gcTime: 5 * 60_000,
  refetchOnWindowFocus: false,
  retry: 1,
});
export type AdminData = Awaited<ReturnType<typeof fetchAdminData>>;
export const userPlan = (data: AdminData, userId: string) =>
  data.profiles.find((p) => p.user_id === userId)?.plan ?? "free";
export const planCounts = (data: AdminData) =>
  ["free", "pro", "business"].map((plan) => ({
    plan,
    count: data.users.filter((u) => userPlan(data, u.id) === plan).length,
  }));
