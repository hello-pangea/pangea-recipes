import type { AppServices } from '#/server/app-services.ts';
import { recipeBookSelect } from './recipe-book-projection.ts';

/** Books the user belongs to, with their role in each. */
export async function listRecipeBooks(
  { database }: Pick<AppServices, 'database'>,
  { userId }: { userId: string },
) {
  const memberships = await database.recipeBookMember.findMany({
    where: { userId },
    select: { role: true, recipeBook: { select: recipeBookSelect } },
    orderBy: { recipeBook: { createdAt: 'asc' } },
  });

  return memberships.map(({ role, recipeBook }) => ({ role, recipeBook }));
}
