import type { AppServices } from '#/server/app-services.ts';

/**
 * Returns whether a canonical ingredient was deleted. Its aliases go with it;
 * ingredients that referenced it keep their text and lose the link.
 */
export async function deleteCanonicalIngredient(
  { database }: Pick<AppServices, 'database'>,
  { canonicalIngredientId }: { canonicalIngredientId: string },
) {
  return database.$transaction(async (tx) => {
    await tx.canonicalIngredientAlias.deleteMany({ where: { canonicalIngredientId } });
    const { count } = await tx.canonicalIngredient.deleteMany({
      where: { id: canonicalIngredientId },
    });

    return count > 0;
  });
}
