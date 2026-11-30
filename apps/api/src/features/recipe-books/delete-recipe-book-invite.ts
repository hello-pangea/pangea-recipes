import type { AppServices } from '#/server/app-services.ts';
import { authorizeRecipeBook } from './authorize-recipe-book.ts';

export async function deleteRecipeBookInvite(
  { database }: Pick<AppServices, 'database'>,
  {
    inviteeEmail,
    recipeBookId,
    userId,
  }: { inviteeEmail: string; recipeBookId: string; userId: string },
) {
  const authorization = await authorizeRecipeBook(
    { database },
    { recipeBookId, userId, requires: 'editor' },
  );
  if (authorization.kind !== 'authorized') return authorization;

  const { count } = await database.recipeBookInvite.deleteMany({
    where: { recipeBookId, inviteeEmail: { equals: inviteeEmail, mode: 'insensitive' } },
  });

  return count > 0 ? ({ kind: 'deleted' } as const) : ({ kind: 'invite-not-found' } as const);
}
