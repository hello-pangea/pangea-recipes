import type { AppServices } from '#/server/app-services.ts';
import { authorizeRecipeBook } from './authorize-recipe-book.ts';

export async function deleteRecipeBook(
  { database }: Pick<AppServices, 'database'>,
  { recipeBookId, userId }: { recipeBookId: string; userId: string },
) {
  const authorization = await authorizeRecipeBook(
    { database },
    { recipeBookId, userId, requires: 'owner' },
  );
  if (authorization.kind !== 'authorized') return authorization;

  await database.recipeBook.delete({ where: { id: recipeBookId } });

  return { kind: 'deleted' } as const;
}
