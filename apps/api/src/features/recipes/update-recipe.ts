import type { UpdateRecipeBody } from '@repo/features/recipes/contracts';
import type { AppServices } from '#/server/app-services.ts';
import { nextFlagTimestamp } from './recipe-flags.ts';
import { recipeImageRows, resolveTagIds, validateLinkedRecipeIds } from './recipe-links.ts';
import { recipeSelect } from './recipe-projection.ts';
import { syncIngredientGroups, syncInstructionGroups } from './sync-recipe-groups.ts';

/** Only the recipe's creator may change it. */
export async function updateRecipe(
  { clock, database }: Pick<AppServices, 'clock' | 'database'>,
  { recipeId, updates, userId }: { recipeId: string; updates: UpdateRecipeBody; userId: string },
) {
  return database.$transaction(async (tx) => {
    const current = await tx.recipe.findUnique({
      where: { id: recipeId },
      select: {
        userId: true,
        tryLaterAt: true,
        favoritedAt: true,
      },
    });

    if (!current) return { kind: 'not-found' } as const;
    if (current.userId !== userId) return { kind: 'owner-required' } as const;

    const linkedRecipeIds =
      updates.linkedRecipeIds &&
      (await validateLinkedRecipeIds(tx, { linkedRecipeIds: updates.linkedRecipeIds, recipeId }));
    if (linkedRecipeIds === null) return { kind: 'linked-recipe-invalid' } as const;

    const tagIds = updates.tags && (await resolveTagIds(tx, { tags: updates.tags, userId }));
    if (tagIds === null) return { kind: 'tag-not-found' } as const;

    if (updates.ingredientGroups) {
      await syncIngredientGroups(tx, { groups: updates.ingredientGroups, recipeId });
    }
    if (updates.instructionGroups) {
      await syncInstructionGroups(tx, { groups: updates.instructionGroups, recipeId });
    }

    const now = clock.now();
    const { nutrition, imageIds } = updates;

    const recipe = await tx.recipe.update({
      where: { id: recipeId },
      data: {
        ...(updates.name !== undefined && { name: updates.name }),
        ...(updates.description !== undefined && { description: updates.description }),
        ...(updates.prepTimeSeconds !== undefined && { prepTimeSeconds: updates.prepTimeSeconds }),
        ...(updates.cookTimeSeconds !== undefined && { cookTimeSeconds: updates.cookTimeSeconds }),
        ...(updates.servings !== undefined && { servings: updates.servings }),
        tryLaterAt: nextFlagTimestamp(updates.tryLater, current.tryLaterAt, now),
        favoritedAt: nextFlagTimestamp(updates.favorite, current.favoritedAt, now),
        ...(linkedRecipeIds && {
          linkedRecipes: {
            deleteMany: {},
            create: linkedRecipeIds.map((linkedRecipeId, position) => ({
              linkedRecipeId,
              position,
            })),
          },
        }),
        ...(tagIds && {
          tags: { deleteMany: {}, create: tagIds.map((tagId) => ({ tagId })) },
        }),
        ...(imageIds !== undefined && {
          images: { deleteMany: {}, create: recipeImageRows(imageIds ?? []) },
        }),
        ...(nutrition && {
          nutrition: {
            upsert: {
              create: Object.fromEntries(
                Object.entries(nutrition).filter(([, value]) => value !== undefined),
              ),
              update: Object.fromEntries(
                Object.entries(nutrition).filter(([, value]) => value !== undefined),
              ),
            },
          },
        }),
      },
      select: recipeSelect,
    });

    return { kind: 'updated', recipe } as const;
  });
}
