import { isUniqueConstraintViolation } from '#/lib/prisma-errors.ts';
import type { AppServices } from '#/server/app-services.ts';
import { authorizeRecipeBook } from './authorize-recipe-book.ts';
import { recipeBookSelect } from './recipe-book-projection.ts';

export async function addRecipeToRecipeBook(
  { database }: Pick<AppServices, 'database'>,
  { recipeBookId, recipeId, userId }: { recipeBookId: string; recipeId: string; userId: string },
) {
  const authorization = await authorizeRecipeBook(
    { database },
    { recipeBookId, userId, requires: 'editor' },
  );
  if (authorization.kind !== 'authorized') return authorization;

  if (!(await database.recipe.count({ where: { id: recipeId } }))) {
    return { kind: 'recipe-not-found' } as const;
  }

  try {
    await database.recipesOnRecipeBooks.create({ data: { recipeBookId, recipeId } });
  } catch (error) {
    if (isUniqueConstraintViolation(error)) return { kind: 'already-in-book' } as const;
    throw error;
  }

  const recipeBook = await database.recipeBook.findUniqueOrThrow({
    where: { id: recipeBookId },
    select: recipeBookSelect,
  });

  return { kind: 'added', recipeBook, role: authorization.role } as const;
}
