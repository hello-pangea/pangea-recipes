import type { Prisma } from '@repo/database';
import type { CreateRecipeBody } from '@repo/features/recipes/contracts';

type TagInput = NonNullable<CreateRecipeBody['tags']>[number];

/**
 * The user's tag ids for the submitted tags: `{ id }` must be one of the user's
 * tags, and `{ name }` reuses the user's tag with that name or creates it.
 * Returns null when an id is not one of the user's tags.
 */
export async function resolveTagIds(
  tx: Prisma.TransactionClient,
  { tags, userId }: { tags: readonly TagInput[]; userId: string },
) {
  const ids = [...new Set(tags.flatMap((tag) => ('id' in tag ? [tag.id] : [])))];
  const names = [...new Set(tags.flatMap((tag) => ('name' in tag ? [tag.name.trim()] : [])))];

  if (ids.length > 0) {
    const owned = await tx.tag.count({ where: { userId, id: { in: ids } } });
    if (owned !== ids.length) return null;
  }

  if (names.length === 0) return ids;

  await tx.tag.createMany({
    data: names.map((name) => ({ userId, name })),
    skipDuplicates: true,
  });
  const named = await tx.tag.findMany({
    where: { userId, name: { in: names } },
    select: { id: true },
  });

  return [...new Set([...ids, ...named.map((tag) => tag.id)])];
}

/**
 * The submitted linked recipe ids without duplicates, in their first-seen order.
 * Returns null when one does not exist or is the recipe itself.
 */
export async function validateLinkedRecipeIds(
  tx: Prisma.TransactionClient,
  { linkedRecipeIds, recipeId }: { linkedRecipeIds: readonly string[]; recipeId?: string },
) {
  const ids = [...new Set(linkedRecipeIds)];

  if (recipeId !== undefined && ids.includes(recipeId)) return null;
  if (ids.length > 0 && (await tx.recipe.count({ where: { id: { in: ids } } })) !== ids.length) {
    return null;
  }

  return ids;
}

/** Image rows in the submitted order; position 0 is the cover. */
export function recipeImageRows(imageIds: readonly string[]) {
  return [...new Set(imageIds)].map((imageId, position) => ({ imageId, position }));
}
