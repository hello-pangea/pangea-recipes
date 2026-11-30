import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { deleteRecipeBookMemberContract } from '../contracts/delete-recipe-book-member.ts';
import { invalidateRecipeBookMembership } from './cache.ts';
import { recipeBookKeys } from './query-keys.ts';

const deleteRecipeBookMember = makeRequest(deleteRecipeBookMemberContract);

export function deleteRecipeBookMemberMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof deleteRecipeBookMember>,
) {
  return mutationOptions({
    mutationKey: recipeBookKeys.mutations.deleteMember,
    ...config,
    mutationFn: deleteRecipeBookMember,
    onSuccess: async (data, variables, ...rest) => {
      invalidateRecipeBookMembership(queryClient, variables.params.id);
      await config?.onSuccess?.(data, variables, ...rest);
    },
  });
}

export function useDeleteRecipeBookMember(config?: MutationConfig<typeof deleteRecipeBookMember>) {
  return useMutation(deleteRecipeBookMemberMutationOptions(useQueryClient(), config));
}
