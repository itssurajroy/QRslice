import type { ErrorComponentProps } from "@tanstack/react-router";
import { ErrorView, NotFoundView } from "@/components/states/StateViews";

/**
 * Compatibility wrappers kept for existing route imports
 * ($username and every hosted page route). The actual surfaces live
 * in components/states/StateViews so route, profile and hosted
 * not-found/error states can never drift apart again.
 */
export function ProfileNotFound() {
  return <NotFoundView variant="profile" />;
}

export function HostedNotFound() {
  return <NotFoundView variant="hosted" />;
}

export function FriendlyError(props: Partial<ErrorComponentProps> = {}) {
  return <ErrorView {...props} />;
}
