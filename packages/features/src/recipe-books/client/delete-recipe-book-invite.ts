import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { deleteRecipeBookInviteContract } from '../contracts/delete-recipe-book-invite.ts';
import { invalidateRecipeBookMembership } from './cache.ts';
import { recipeBookKeys } from './query-keys.ts';

const deleteRecipeBookInvite = makeRequest(deleteRecipeBookInviteContract);

export function deleteRecipeBookInviteMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof deleteRecipeBookInvite>,
) {
  return mutationOptions({
    mutationKey: recipeBookKeys.mutations.deleteInvite,
    ...config,
    mutationFn: deleteRecipeBookInvite,
    onSuccess: async (data, variables, ...rest) => {
      invalidateRecipeBookMembership(queryClient, variables.params.id);
      await config?.onSuccess?.(data, variables, ...rest);
    },
  });
}

export function useDeleteRecipeBookInvite(config?: MutationConfig<typeof deleteRecipeBookInvite>) {
  return useMutation(deleteRecipeBookInviteMutationOptions(useQueryClient(), config));
}
