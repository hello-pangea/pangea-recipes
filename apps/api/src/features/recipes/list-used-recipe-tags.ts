import type { AppServices } from '#/server/app-services.ts';

/** Distinct tags on the user's recipes. */
export async function listUsedRecipeTags(
  { database }: Pick<AppServices, 'database'>,
  { userId }: { userId: string },
) {
  const recipeTags = await database.recipeTag.findMany({
    where: { recipe: { userId } },
    select: { tag: { select: { id: true, name: true } } },
  });

  return [...new Map(recipeTags.map(({ tag }) => [tag.id, tag])).values()];
}
