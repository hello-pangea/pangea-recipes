import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { updateUserContract } from '../contracts/update-user.ts';
import { userKeys } from './query-keys.ts';

const updateUser = makeRequest(updateUserContract, { select: (result) => result.user });

export function updateUserMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof updateUser>,
) {
  return mutationOptions({
    mutationKey: userKeys.mutations.updateUser,
    ...config,
    mutationFn: updateUser,
    // Preference changes apply in order, so a later toggle always wins.
    scope: { id: 'user-preferences' },
    onSuccess: async (user, ...args) => {
      queryClient.setQueryData(userKeys.current, user);
      await config?.onSuccess?.(user, ...args);
    },
  });
}

export function useUpdateUser(config?: MutationConfig<typeof updateUser>) {
  return useMutation(updateUserMutationOptions(useQueryClient(), config));
}
