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
    where: { id: requestId, status: 'pending' },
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
    const { count } = await database.recipeBookRequest.updateMany({
      where: { id: requestId, status: 'pending' },
      data: { status: 'declined', resolvedAt: clock.now() },
    });
    return count > 0 ? ({ kind: 'resolved' } as const) : ({ kind: 'request-not-found' } as const);
  }

  if (!canGrantRecipeBookRole(authorization.role, decision.role)) {
    return { kind: 'owner-required' } as const;
  }

  return database.$transaction(async (tx) => {
    // Only the first of two concurrent resolutions finds the request still pending.
    const { count } = await tx.recipeBookRequest.updateMany({
      where: { id: requestId, status: 'pending' },
      data: { status: 'accepted', resolvedAt: clock.now() },
    });
    if (count === 0) return { kind: 'request-not-found' } as const;

    await tx.recipeBookMember.upsert({
      where: {
        userId_recipeBookId: { userId: request.userId, recipeBookId: request.recipeBookId },
      },
      create: { userId: request.userId, recipeBookId: request.recipeBookId, role: decision.role },
      update: {},
    });

    return { kind: 'resolved' } as const;
  });
}
