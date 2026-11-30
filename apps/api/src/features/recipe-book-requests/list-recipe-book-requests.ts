import type { AppServices } from '#/server/app-services.ts';

/** The user's own open request to join the book, if any. */
export async function listRecipeBookRequests(
  { database }: Pick<AppServices, 'database'>,
  { recipeBookId, userId }: { recipeBookId: string; userId: string },
) {
  const requests = await database.recipeBookRequest.findMany({
    where: { recipeBookId, userId, acceptedAt: null, declinedAt: null },
    select: { id: true, createdAt: true, userId: true, user: { select: { name: true } } },
  });

  return requests.map((request) => ({
    id: request.id,
    createdAt: request.createdAt,
    userId: request.userId,
    name: request.user.name,
  }));
}
