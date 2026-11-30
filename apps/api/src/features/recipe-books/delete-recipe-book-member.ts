import type { AppServices } from '#/server/app-services.ts';
import { authorizeRecipeBook } from './authorize-recipe-book.ts';
import { canRemoveRecipeBookMember } from './recipe-book-roles.ts';

export async function deleteRecipeBookMember(
  { database }: Pick<AppServices, 'database'>,
  {
    memberUserId,
    recipeBookId,
    userId,
  }: { memberUserId: string; recipeBookId: string; userId: string },
) {
  const authorization = await authorizeRecipeBook(
    { database },
    { recipeBookId, userId, requires: 'read' },
  );
  if (authorization.kind !== 'authorized') return authorization;

  const member = await database.recipeBookMember.findUnique({
    where: { userId_recipeBookId: { userId: memberUserId, recipeBookId } },
    select: { role: true },
  });
  if (!member) return { kind: 'member-not-found' } as const;

  const isSelf = memberUserId === userId;
  if (
    !canRemoveRecipeBookMember({ actorRole: authorization.role, isSelf, targetRole: member.role })
  ) {
    return member.role === 'owner'
      ? ({ kind: 'owner-required' } as const)
      : ({ kind: 'editor-required' } as const);
  }

  await database.recipeBookMember.delete({
    where: { userId_recipeBookId: { userId: memberUserId, recipeBookId } },
  });

  return { kind: 'deleted' } as const;
}
