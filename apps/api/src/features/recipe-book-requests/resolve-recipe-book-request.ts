import type { RecipeBookRole } from '@repo/features/recipe-books/contracts';
import { authorizeRecipeBook } from '#/features/recipe-books/authorize-recipe-book.ts';
import { canGrantRecipeBookRole } from '#/features/recipe-books/recipe-book-roles.ts';
import type { AppServices } from '#/server/app-services.ts';

/**
 * Accepts (with a role) or declines an open request. Only editors and owners of
 * the requested book may resolve it, and only owners may grant `owner`.
 */
export async function resolveRecipeBookRequest(
  { clock, database }: Pick<AppServices, 'clock' | 'database'>,
  {
    decision,
    requestId,
    userId,
  }: {
    decision: { kind: 'accept'; role: RecipeBookRole } | { kind: 'decline' };
    requestId: string;
    userId: string;
  },
) {
  const request = await database.recipeBookRequest.findFirst({
    where: { id: requestId, acceptedAt: null, declinedAt: null },
    select: { recipeBookId: true, userId: true },
  });
  if (!request) return { kind: 'request-not-found' } as const;

  const authorization = await authorizeRecipeBook(
    { database },
    { recipeBookId: request.recipeBookId, userId, requires: 'editor' },
  );
  // A request for a book the user cannot manage is indistinguishable from a missing one.
  if (authorization.kind === 'not-found') return { kind: 'request-not-found' } as const;
  if (authorization.kind !== 'authorized') return authorization;

  if (decision.kind === 'decline') {
    await database.recipeBookRequest.update({
      where: { id: requestId },
      data: { declinedAt: clock.now() },
    });
    return { kind: 'resolved' } as const;
  }

  if (!canGrantRecipeBookRole(authorization.role, decision.role)) {
    return { kind: 'owner-required' } as const;
  }

  await database.$transaction(async (tx) => {
    await tx.recipeBookRequest.update({
      where: { id: requestId },
      data: { acceptedAt: clock.now() },
    });
    await tx.recipeBookMember.upsert({
      where: {
        userId_recipeBookId: { userId: request.userId, recipeBookId: request.recipeBookId },
      },
      create: { userId: request.userId, recipeBookId: request.recipeBookId, role: decision.role },
      update: {},
    });
  });

  return { kind: 'resolved' } as const;
}
