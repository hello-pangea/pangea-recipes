import { RequestToJoinRecipeBookEmail } from '@repo/email';
import { isUniqueConstraintViolation } from '#/lib/prisma-errors.ts';
import type { AppServices } from '#/server/app-services.ts';

/**
 * Records the user's request to join a book and emails its owners. Email is a
 * notification: the request stands even if sending fails.
 */
export async function requestAccessToRecipeBook(
  { appConfig, database, emailSender }: Pick<AppServices, 'appConfig' | 'database' | 'emailSender'>,
  { recipeBookId, userId }: { recipeBookId: string; userId: string },
) {
  const book = await database.recipeBook.findUnique({
    where: { id: recipeBookId },
    select: {
      name: true,
      members: {
        select: { userId: true, role: true, user: { select: { email: true, name: true } } },
      },
      requests: { where: { userId, status: 'pending' }, select: { id: true } },
    },
  });

  if (!book) return { kind: 'not-found' } as const;
  if (book.members.some((member) => member.userId === userId)) {
    return { kind: 'already-member' } as const;
  }
  if (book.requests.length > 0) return { kind: 'already-requested' } as const;

  const requester = await database.user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true },
  });
  try {
    await database.recipeBookRequest.create({ data: { recipeBookId, userId } });
  } catch (error) {
    // A concurrent request won the one-pending-request-per-user unique index.
    if (isUniqueConstraintViolation(error)) return { kind: 'already-requested' } as const;
    throw error;
  }

  for (const owner of book.members.filter((member) => member.role === 'owner')) {
    await emailSender.send({
      from: 'Pangea Recipes <invites@notify.pangearecipes.com>',
      to: owner.user.email,
      subject: `Share request for recipe book`,
      replyTo: 'hello@pangearecipes.com',
      react: RequestToJoinRecipeBookEmail({
        ...(owner.user.name && { ownerName: owner.user.name }),
        requesterName: requester.name || 'Guest',
        managerLink: `${appConfig.WEB_APP_URL}/app/recipe-books/${recipeBookId}`,
        recipeBookName: book.name,
      }),
    });
  }

  return { kind: 'requested' } as const;
}
