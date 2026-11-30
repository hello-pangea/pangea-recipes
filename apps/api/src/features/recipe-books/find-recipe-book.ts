import type { AppServices } from '#/server/app-services.ts';
import { recipeBookSelect } from './recipe-book-projection.ts';

export function findRecipeBook(
  { database }: Pick<AppServices, 'database'>,
  { recipeBookId }: { recipeBookId: string },
) {
  return database.recipeBook.findUniqueOrThrow({
    where: { id: recipeBookId },
    select: recipeBookSelect,
  });
}
