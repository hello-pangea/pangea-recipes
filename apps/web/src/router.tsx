import { updateApiOptions } from '@repo/features/client';
import { ApiRequestCancelledError, getUserFacingErrorMessage } from '@repo/features/client';
import { MutationCache, QueryClient } from '@tanstack/react-query';
import { createRouter as createTanStackRouter } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';
import { toast } from 'sonner';
import { NotFoundPage } from './components/NotFoundPage';
import { config } from './config/config';
import { createQueryRetryOptions } from './lib/query-retry';
import { routeTree } from './routeTree.gen';
import { getServerHeaders } from './utils/getServerHeaders';

export function getRouter() {
  const isBrowser = typeof window !== 'undefined';

  const apiOptions = {
    prefix: config.VITE_API_URL,
    hooks: {
      beforeRequest: [
        async ({ request }) => {
          if (!isBrowser) {
            const headers = await getServerHeaders();

            for (const [key, value] of Object.entries(headers)) {
              if (value && typeof value === 'string') {
                request.headers.set(key, value);
              }
            }
          }
        },
      ],
    },
  } satisfies Parameters<typeof updateApiOptions>[0];

  updateApiOptions(apiOptions);

  const queryClient = new QueryClient({
    // Every failed mutation is visible: a typed feature problem shows its own copy,
    // anything else a generic message. A mutation that renders its own error sets
    // `meta: { handlesError: true }`.
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (mutation.meta?.['handlesError'] || error instanceof ApiRequestCancelledError) return;
        toast.error(getUserFacingErrorMessage(error));
      },
    }),
    defaultOptions: createQueryRetryOptions(isBrowser),
  });

  const router = createTanStackRouter({
    routeTree,
    context: { queryClient, userId: null },
    defaultPreload: 'intent',
    defaultNotFoundComponent: () => <NotFoundPage />,
    scrollRestoration: true,
  });

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
  });

  router.subscribe('onResolved', ({ fromLocation }) => {
    // https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications?implementation=event#custom_event_implementation
    if ('gtag' in window && config.VITE_GOOGLE_TAG_ID) {
      window.gtag('config', config.VITE_GOOGLE_TAG_ID, {
        page_title: document.title,
        page_location: location.href,
        page_referrer: fromLocation?.href ? location.origin + fromLocation.href : undefined,
        send_page_view: false,
        update: true,
      });

      window.gtag('event', 'page_view');
    }
  });

  return router;
}
