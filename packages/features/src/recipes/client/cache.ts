import type { QueryClient } from '@tanstack/react-query';
import { recipeBookKeys } from '../../recipe-books/client/query-keys.ts';
import type { Recipe } from '../contracts/recipe.ts';
import { recipeKeys } from './query-keys.ts';

/** Write a confirmed recipe, then refresh every list and book that may show it. */
export function cacheRecipe(queryClient: QueryClient, recipe: Recipe) {
  queryClient.setQueryData(recipeKeys.detail(recipe.id), recipe);
  void invalidateRecipeLists(queryClient);
}

/** Lists, used tags, and books all summarize recipes. */
export function invalidateRecipeLists(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: recipeKeys.lists() }),
    queryClient.invalidateQueries({ queryKey: [...recipeKeys.all, 'used-tags'] }),
    queryClient.invalidateQueries({ queryKey: recipeBookKeys.all }),
  ]);
}

export function removeRecipeFromCache(queryClient: QueryClient, recipeId: string) {
  queryClient.removeQueries({ queryKey: recipeKeys.detail(recipeId) });
  void invalidateRecipeLists(queryClient);
}
