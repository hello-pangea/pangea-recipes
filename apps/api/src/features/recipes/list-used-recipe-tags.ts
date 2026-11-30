import type { AppServices } from '#/server/app-services.ts';

/** The user's tags that are on at least one of their recipes. */
export async function listUsedRecipeTags(
  { database }: Pick<AppServices, 'database'>,
  { userId }: { userId: string },
) {
  return database.tag.findMany({
    where: { userId, recipes: { some: {} } },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
}
