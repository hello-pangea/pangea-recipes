import { InviteToRecipeBook } from '@repo/email';
import type { InviteMembersToRecipeBookBody } from '@repo/features/recipe-books/contracts';
import type { AppServices } from '#/server/app-services.ts';
import { authorizeRecipeBook } from './authorize-recipe-book.ts';
import { canGrantRecipeBookRole } from './recipe-book-roles.ts';

/**
 * Existing users join at once; other emails get an invite that sign-up claims.
 * Email delivery is a notification: the invite stands even if sending fails.
 */
export async function inviteMembersToRecipeBook(
  { appConfig, database, emailSender }: Pick<AppServices, 'appConfig' | 'database' | 'emailSender'>,
  {
    invitation,
    recipeBookId,
    userId,
  }: { invitation: InviteMembersToRecipeBookBody; recipeBookId: string; userId: string },
) {
  const { emails = [], userIds = [], role } = invitation;

  if (emails.length === 0 && userIds.length === 0) return { kind: 'invitee-required' } as const;

  const authorization = await authorizeRecipeBook(
    { database },
    { recipeBookId, userId, requires: 'editor' },
  );
  if (authorization.kind !== 'authorized') return authorization;
  if (!canGrantRecipeBookRole(authorization.role, role)) return { kind: 'owner-required' } as const;

  const normalizedEmails = [...new Set(emails.map((email) => email.toLowerCase()))];
  const existingUsers = await database.user.findMany({
    where: { OR: [{ id: { in: userIds } }, { email: { in: normalizedEmails } }] },
    select: { id: true, email: true },
  });
  const existingEmails = new Set(existingUsers.map((user) => user.email.toLowerCase()));
  const inviteeEmails = normalizedEmails.filter((email) => !existingEmails.has(email));

  const recipeBook = await database.$transaction(async (tx) => {
    await tx.recipeBookMember.createMany({
      data: existingUsers.map((user) => ({ userId: user.id, recipeBookId, role })),
      skipDuplicates: true,
    });
    await tx.recipeBookInvite.createMany({
      data: inviteeEmails.map((inviteeEmail) => ({
        recipeBookId,
        inviteeEmail,
        invitedByUserId: userId,
        role,
      })),
      skipDuplicates: true,
    });
    return tx.recipeBook.findUniqueOrThrow({ where: { id: recipeBookId }, select: { name: true } });
  });

  for (const inviteeEmail of inviteeEmails) {
    await emailSender.send({
      from: 'Pangea Recipes <invites@notify.pangearecipes.com>',
      to: inviteeEmail,
      subject: `You've been invited to join a recipe book on Pangea Recipes`,
      replyTo: 'hello@pangearecipes.com',
      react: InviteToRecipeBook({
        url: `${appConfig.WEB_APP_URL}/sign-up`,
        recipeBookName: recipeBook.name,
      }),
    });
  }

  return { kind: 'invited' } as const;
}
