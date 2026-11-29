import type { AppServices } from '#/server/app-services.ts';

/** Turns every unclaimed invite for the user's email into a book membership. */
export async function claimRecipeBookInvites(
  { clock, database }: Pick<AppServices, 'clock' | 'database'>,
  { email, userId }: { email: string; userId: string },
) {
  await database.$transaction(async (tx) => {
    const invites = await tx.recipeBookInvite.findMany({
      where: { inviteeEmail: email, claimedAt: null },
      select: { recipeBookId: true, role: true },
    });

    await tx.recipeBookInvite.updateMany({
      where: { inviteeEmail: email, claimedAt: null },
      data: { claimedAt: clock.now() },
    });

    await tx.recipeBookMember.createMany({
      data: invites.map((invite) => ({
        recipeBookId: invite.recipeBookId,
        userId,
        role: invite.role,
      })),
      skipDuplicates: true,
    });
  });
}
