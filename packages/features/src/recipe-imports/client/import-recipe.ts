import { mutationOptions, useMutation } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { importRecipeContract } from '../contracts/import-recipe.ts';
import { recipeImportKeys } from './query-keys.ts';

// Rendering the page and reading it with a model can take most of a minute.
const importRecipe = makeRequest(importRecipeContract, { ky: { timeout: 60_000 } });

export function importRecipeMutationOptions(config?: MutationConfig<typeof importRecipe>) {
  return mutationOptions({
    mutationKey: recipeImportKeys.mutations.import,
    ...config,
    mutationFn: importRecipe,
  });
}

export function useImportRecipe(config?: MutationConfig<typeof importRecipe>) {
  return useMutation(importRecipeMutationOptions(config));
}
