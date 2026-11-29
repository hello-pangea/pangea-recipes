import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePendingMutationVariables } from '../../client/pending-mutations.ts';
import type { User } from '../contracts/user.ts';
import { getSignedInUserQueryOptions } from './get-signed-in-user.ts';
import { updateUserMutationOptions } from './update-user.ts';

type PendingUpdate = Parameters<
  NonNullable<ReturnType<typeof updateUserMutationOptions>['mutationFn']>
>[0];

/** Applies in-flight preference updates over the confirmed user, oldest first. */
export function applyPendingUserUpdates(user: User, pending: readonly PendingUpdate[]): User {
  return pending.reduce<User>((current, { body }) => {
    const changes = Object.fromEntries(
      Object.entries(body).filter(([, value]) => value !== undefined),
    ) as Partial<User>;

    return { ...current, ...changes };
  }, user);
}

/**
 * The signed-in user, with pending preference updates already applied. A failed
 * update simply stops being pending, so nothing needs rolling back.
 */
export function useSignedInUser() {
  const query = useQuery(getSignedInUserQueryOptions());
  const pending = usePendingMutationVariables(updateUserMutationOptions(useQueryClient()));
  const data = query.data ? applyPendingUserUpdates(query.data, pending) : query.data;

  return { ...query, data };
}
