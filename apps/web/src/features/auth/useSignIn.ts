import { getSignedInUserQueryOptions } from '@repo/features/users/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { authClient } from './authClient';

export function useSignIn() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    // Better Auth errors are shown where the mutation is used.
    meta: { handlesError: true },
    onSuccess: async () => {
      await queryClient.resetQueries({
        queryKey: getSignedInUserQueryOptions().queryKey,
      });
      await router.invalidate();

      if ('gtag' in window) {
        window.gtag('event', 'login');
      }
    },
    mutationFn: (data: Parameters<typeof authClient.signIn.email>[0]) => {
      return authClient.signIn.email(data, {
        onError: (ctx) => {
          throw ctx.error;
        },
      });
    },
  });
}
