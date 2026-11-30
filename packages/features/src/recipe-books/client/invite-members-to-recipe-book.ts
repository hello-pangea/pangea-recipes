import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { inviteMembersToRecipeBookContract } from '../contracts/invite-members-to-recipe-book.ts';
import { invalidateRecipeBookMembership } from './cache.ts';
import { recipeBookKeys } from './query-keys.ts';

const inviteMembersToRecipeBook = makeRequest(inviteMembersToRecipeBookContract);

export function inviteMembersToRecipeBookMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof inviteMembersToRecipeBook>,
) {
  return mutationOptions({
    mutationKey: recipeBookKeys.mutations.inviteMembers,
    ...config,
    mutationFn: inviteMembersToRecipeBook,
    onSuccess: async (data, variables, ...rest) => {
      invalidateRecipeBookMembership(queryClient, variables.params.id);
      await config?.onSuccess?.(data, variables, ...rest);
    },
  });
}

export function useInviteMembersToRecipeBook(
  config?: MutationConfig<typeof inviteMembersToRecipeBook>,
) {
  return useMutation(inviteMembersToRecipeBookMutationOptions(useQueryClient(), config));
}
