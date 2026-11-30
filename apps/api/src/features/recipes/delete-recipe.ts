import type { AppServices } from '#/server/app-services.ts';

/** Only the recipe's creator may delete it; it leaves every book it was in. */
export async function deleteRecipe(
  { database }: Pick<AppServices, 'database'>,
  { recipeId, userId }: { recipeId: string; userId: string },
) {
  const recipe = await database.recipe.findUnique({
    where: { id: recipeId },
    select: { userId: true },
  });

  if (!recipe) return { kind: 'not-found' } as const;
  if (recipe.userId !== userId) return { kind: 'owner-required' } as const;

  await database.recipe.delete({ where: { id: recipeId } });

  return { kind: 'deleted' } as const;
}
