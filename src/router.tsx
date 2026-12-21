import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { ErrorView, NotFoundView, PagePending } from "./components/states/StateViews";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    // Branded state surfaces for every route that does not define its
    // own. Routes with a specific surface (dashboard, public profile,
    // printed QR) still override these with their shaped skeletons.
    defaultPendingComponent: PagePending,
    defaultPendingMs: 0,
    defaultPendingMinMs: 0,
    defaultNotFoundComponent: () => <NotFoundView variant="route" />,
    defaultErrorComponent: (props) => <ErrorView {...props} />,
  });

  return router;
};
