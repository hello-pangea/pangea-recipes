import type { QueryClient } from '@tanstack/react-query';
import { recipeKeys } from '../../recipes/client/query-keys.ts';
import type { RecipeBook } from '../contracts/recipe-book.ts';
import { recipeBookKeys } from './query-keys.ts';

/** Write a confirmed book, then refresh the lists that summarize it. */
export function cacheRecipeBook(queryClient: QueryClient, recipeBook: RecipeBook) {
  queryClient.setQueryData(recipeBookKeys.detail(recipeBook.id), recipeBook);
  void queryClient.invalidateQueries({ queryKey: recipeBookKeys.lists() });
}

/** A book's recipe list changed: its recipe lists and the recipes it links to are stale. */
export function invalidateRecipeBookContents(queryClient: QueryClient, recipeId: string) {
  void queryClient.invalidateQueries({ queryKey: recipeKeys.lists() });
  void queryClient.invalidateQueries({ queryKey: recipeKeys.detail(recipeId) });
}

/** Membership changed: refresh the book and every list of books. */
export function invalidateRecipeBookMembership(queryClient: QueryClient, recipeBookId: string) {
  void queryClient.invalidateQueries({ queryKey: recipeBookKeys.detail(recipeBookId) });
  void queryClient.invalidateQueries({ queryKey: recipeBookKeys.lists() });
}
