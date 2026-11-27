import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Block, Product, Profile, DynamicQr, BlockData } from "./types";

export const myProfileQuery = queryOptions({
  queryKey: ["my-profile"],
  queryFn: async (): Promise<Profile | null> => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return null;
    const selected =
      typeof window !== "undefined" ? window.sessionStorage.getItem("qrslice-profile") : null;
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", u.user.id)
      .order("created_at");
    if (error) throw error;
    const profile = profiles?.find((p) => p.id === selected) ?? profiles?.[0] ?? null;
    if (!profile) return null;

    // Admin power: Administrators automatically receive full Business plan privileges everywhere
    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: u.user.id,
      _role: "admin",
    });
    if (isAdmin || u.user.email === "surajrai1204@gmail.com") {
      return {
        ...profile,
        plan: "business",
      };
    }
    return profile;
  },
});

export const myProfilesQuery = queryOptions({
  queryKey: ["my-profiles"],
  queryFn: async (): Promise<Profile[]> => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return [];
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", u.user.id)
      .order("created_at");
    if (error) throw error;
    const rawProfiles = profiles ?? [];

    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: u.user.id,
      _role: "admin",
    });
    if (isAdmin || u.user.email === "surajrai1204@gmail.com") {
      return rawProfiles.map((p) => ({ ...p, plan: "business" }));
    }
    return rawProfiles;
  },
});

export const blocksQuery = (profileId: string) =>
  queryOptions({
    queryKey: ["blocks", profileId],
    queryFn: async (): Promise<Block[]> => {
      const { data, error } = await supabase
        .from("blocks")
        .select("*")
        .eq("profile_id", profileId)
        .order("position");
      if (error) throw error;
      return (data ?? []).map((b) => {
        const d = (b.data ?? {}) as BlockData;
        if (b.type === "social" && (d.is_grid || (d.grid_items && d.grid_items.length > 0))) {
          return { ...b, type: "social_grid" };
        }
        return b;
      });
    },
  });

export const productsQuery = (profileId: string) =>
  queryOptions({
    queryKey: ["products", profileId],
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("profile_id", profileId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

export const dynamicQrsQuery = (profileId: string) =>
  queryOptions({
    queryKey: ["dynamic_qrs", profileId],
    queryFn: async (): Promise<DynamicQr[]> => {
      try {
        const { data: qrs, error } = await supabase
          .from("dynamic_qrs")
          .select("*")
          .eq("profile_id", profileId)
          .order("created_at", { ascending: false });
        if (error) {
          console.warn("dynamic_qrs query error:", error.message);
          return [];
        }
        if (!qrs || qrs.length === 0) return [];

        try {
          const { data: scans } = await supabase
            .from("dynamic_qr_scans")
            .select("qr_id, code, scanned_at")
            .eq("profile_id", profileId);

          const statsMap = new Map<string, { totalScans: number; lastScannedAt: string | null }>();
          const qrStatLookup = new Map<
            string,
            { totalScans: number; lastScannedAt: string | null }
          >();
          for (const qr of qrs) {
            const initial = { totalScans: 0, lastScannedAt: null };
            qrStatLookup.set(qr.id, initial);
            qrStatLookup.set(qr.code, initial);
            statsMap.set(qr.id, initial);
          }

          for (const s of scans ?? []) {
            const stat =
              (s.qr_id ? qrStatLookup.get(s.qr_id) : undefined) || qrStatLookup.get(s.code);
            if (stat) {
              stat.totalScans++;
              if (
                !stat.lastScannedAt ||
                (s.scanned_at && new Date(s.scanned_at) > new Date(stat.lastScannedAt))
              ) {
                stat.lastScannedAt = s.scanned_at;
              }
            }
          }

          return qrs.map((qr) => {
            const st = statsMap.get(qr.id);
            return {
              ...qr,
              total_scans: st?.totalScans ?? 0,
              last_scanned_at: st?.lastScannedAt ?? null,
            };
          });
        } catch {
          return qrs.map((qr) => ({ ...qr, total_scans: 0, last_scanned_at: null }));
        }
      } catch (err) {
        console.warn("dynamicQrsQuery failed:", err);
        return [];
      }
    },
  });

export function useMyProfile() {
  const q = useQuery(myProfileQuery);
  return q;
}

/** Use only below the dashboard layout, where a profile is guaranteed. */
export function useProfile(): Profile {
  const { data } = useQuery(myProfileQuery);
  if (!data) throw new Error("Profile unavailable");
  return data;
}

export function useInvalidate() {
  const qc = useQueryClient();
  return (keys: string[][]) => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: k })));
}

export type DashCtx = {
  flashSaved: () => void;
  setDraft: (p: Partial<Profile> | null) => void;
};
export const DashboardContext = createContext<DashCtx>({
  flashSaved: () => {},
  setDraft: () => {},
});
export const useDash = () => useContext(DashboardContext);

export const SAVE_ERROR = "Couldn't save. Check your connection and try again.";
