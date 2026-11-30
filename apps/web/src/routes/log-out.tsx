import { getSignedInUserQueryOptions } from '@repo/features/users/client';
import { createFileRoute, redirect } from '@tanstack/react-router';
import { authClient } from '#/features/auth/authClient';

export const Route = createFileRoute('/log-out')({
  preload: false,
  loader: async ({ context }) => {
    await authClient.signOut();
    await context.queryClient.resetQueries({
      queryKey: getSignedInUserQueryOptions().queryKey,
    });

    throw redirect({
      to: '/',
    });
  },
});
