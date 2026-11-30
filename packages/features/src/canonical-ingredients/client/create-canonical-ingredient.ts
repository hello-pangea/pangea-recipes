import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { createCanonicalIngredientContract } from '../contracts/create-canonical-ingredient.ts';
import { canonicalIngredientKeys } from './query-keys.ts';

const createCanonicalIngredient = makeRequest(createCanonicalIngredientContract, {
  select: (res) => res.canonicalIngredient,
});

export function createCanonicalIngredientMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof createCanonicalIngredient>,
) {
  return mutationOptions({
    mutationKey: canonicalIngredientKeys.mutations.create,
    ...config,
    mutationFn: createCanonicalIngredient,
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

export function useCreateCanonicalIngredient(
  config?: MutationConfig<typeof createCanonicalIngredient>,
) {
  return useMutation(createCanonicalIngredientMutationOptions(useQueryClient(), config));
}
