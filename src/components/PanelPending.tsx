import { PagePending } from "@/components/states/StateViews";

/**
 * Kept for existing route imports. The skeleton itself lives in
 * components/states/StateViews so every generic pending surface
 * (router default, tools directory, panels) looks identical.
 * Dashboard and public-profile routes keep their shaped skeletons.
 */
export function PanelPending() {
  return <PagePending />;
}
