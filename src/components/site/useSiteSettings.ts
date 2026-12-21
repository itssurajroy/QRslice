import { queryOptions, useQuery } from "@tanstack/react-query";
import { getPublicSiteSettings, type PublicSiteSettings } from "@/lib/site-settings.functions";
import { DEFAULT_SETTINGS } from "@/lib/site-settings";

export const publicSiteSettingsQuery = queryOptions({
  queryKey: ["public-site-settings"],
  queryFn: (): Promise<PublicSiteSettings> => getPublicSiteSettings(),
  staleTime: 60_000,
  retry: 1,
});

/**
 * Public site settings with hardcoded defaults while loading or offline,
 * so first paint matches the pre-settings site exactly.
 */
export function useSiteSettings(): PublicSiteSettings {
  const { data } = useQuery(publicSiteSettingsQuery);
  return (
    data ?? {
      integrations: DEFAULT_SETTINGS.integrations,
      site: DEFAULT_SETTINGS.site,
      plans: DEFAULT_SETTINGS.plans,
    }
  );
}
