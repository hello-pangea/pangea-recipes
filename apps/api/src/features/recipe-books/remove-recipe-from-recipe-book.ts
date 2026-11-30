import type { AppServices } from '#/server/app-services.ts';
import { authorizeRecipeBook } from './authorize-recipe-book.ts';
import { recipeBookSelect } from './recipe-book-projection.ts';

export async function removeRecipeFromRecipeBook(
  { database }: Pick<AppServices, 'database'>,
  { recipeBookId, recipeId, userId }: { recipeBookId: string; recipeId: string; userId: string },
) {
  const authorization = await authorizeRecipeBook(
    { database },
    { recipeBookId, userId, requires: 'editor' },
  );
  if (authorization.kind !== 'authorized') return authorization;

  await database.recipesOnRecipeBooks.deleteMany({ where: { recipeBookId, recipeId } });

  const recipeBook = await database.recipeBook.findUniqueOrThrow({
    where: { id: recipeBookId },
    select: recipeBookSelect,
  });

  return { kind: 'removed', recipeBook, role: authorization.role } as const;
}
