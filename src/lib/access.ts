import { isPaid, THEMES } from "./plans";

export type Feature =
  | "store"
  | "media-kit"
  | "lead-capture"
  | "full-analytics"
  | "custom-background"
  | "remove-branding"
  | "high-res-qr"
  | "custom-domain"
  | "priority-support";
export function canUse(plan: string, feature: Feature, isAdmin?: boolean) {
  if (isAdmin) return true;
  if (feature === "custom-domain" || feature === "priority-support") return plan === "business";
  return isPaid(plan);
}
export const pageLimit = (plan: string, isAdmin?: boolean) => (isAdmin ? 10 : plan === "business" ? 3 : 1);
export const qrSize = (plan: string, isAdmin?: boolean) => (isAdmin || isPaid(plan) ? 2048 : 512);
export function allowedTheme(plan: string, theme: string | null | undefined, isAdmin?: boolean) {
  const selected = THEMES.find((t) => t.id === theme);
  return selected && (!selected.pro || isAdmin || isPaid(plan)) ? selected.id : "violet";
}
export const adminDestination = (signedIn: boolean, admin: boolean) =>
  !signedIn ? "/sign-in" : admin ? "/admin" : "/dashboard";
