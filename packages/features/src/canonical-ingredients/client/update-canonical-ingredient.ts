import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { updateCanonicalIngredientContract } from '../contracts/update-canonical-ingredient.ts';
import { canonicalIngredientKeys } from './query-keys.ts';

const updateCanonicalIngredient = makeRequest(updateCanonicalIngredientContract, {
  select: (res) => res.canonicalIngredient,
});

export function updateCanonicalIngredientMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof updateCanonicalIngredient>,
) {
  return mutationOptions({
    mutationKey: canonicalIngredientKeys.mutations.update,
    ...config,
    mutationFn: updateCanonicalIngredient,
    onSuccess: async (canonicalIngredient, ...args) => {
      queryClient.setQueryData(
        canonicalIngredientKeys.detail(canonicalIngredient.id),
        canonicalIngredient,
      );
      void queryClient.invalidateQueries({ queryKey: canonicalIngredientKeys.list() });
      await config?.onSuccess?.(canonicalIngredient, ...args);
    },
  });
}

export function useUpdateCanonicalIngredient(
  config?: MutationConfig<typeof updateCanonicalIngredient>,
) {
  return useMutation(updateCanonicalIngredientMutationOptions(useQueryClient(), config));
}
