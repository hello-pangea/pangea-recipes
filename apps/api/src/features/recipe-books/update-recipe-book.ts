import type { UpdateRecipeBookBody } from '@repo/features/recipe-books/contracts';
import type { AppServices } from '#/server/app-services.ts';
import { authorizeRecipeBook } from './authorize-recipe-book.ts';
import { recipeBookSelect } from './recipe-book-projection.ts';

export async function updateRecipeBook(
  { database }: Pick<AppServices, 'database'>,
  {
    recipeBookId,
    updates,
    userId,
  }: { recipeBookId: string; updates: UpdateRecipeBookBody; userId: string },
) {
  const authorization = await authorizeRecipeBook(
    { database },
    { recipeBookId, userId, requires: 'editor' },
  );
  if (authorization.kind !== 'authorized') return authorization;

  const recipeBook = await database.recipeBook.update({
    where: { id: recipeBookId },
    data: {
      ...(updates.name !== undefined && { name: updates.name }),
      ...(updates.description !== undefined && { description: updates.description }),
      ...(updates.visibility !== undefined && { visibility: updates.visibility }),
    },
    select: recipeBookSelect,
  });

  return { kind: 'updated', recipeBook, role: authorization.role } as const;
}
