import type { Prisma } from '@repo/database';
import type { UpdateRecipeBody } from '@repo/features/recipes/contracts';
import type { AppServices } from '#/server/app-services.ts';
import { nextFlagTimestamp } from './recipe-flags.ts';
import { recipeSelect } from './recipe-projection.ts';
import { syncIngredientGroups, syncInstructionGroups } from './sync-recipe-groups.ts';

function tagChanges(
  tags: NonNullable<UpdateRecipeBody['tags']>,
  existingTagIds: readonly string[],
): Prisma.RecipeTagUpdateManyWithoutRecipeNestedInput {
  const keptIds = new Set(tags.flatMap((tag) => ('id' in tag ? [tag.id] : [])));
  const added = tags.filter((tag) => !('id' in tag) || !existingTagIds.includes(tag.id));

  return {
    deleteMany: { tagId: { in: existingTagIds.filter((tagId) => !keptIds.has(tagId)) } },
    create: added.map((tag) =>
      'id' in tag ? { tag: { connect: { id: tag.id } } } : { tag: { create: { name: tag.name } } },
    ),
  };
}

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
        tags: { select: { tagId: true } },
      },
    });

    if (!current) return { kind: 'not-found' } as const;
    if (current.userId !== userId) return { kind: 'owner-required' } as const;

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
        ...(updates.prepTime !== undefined && { prepTime: updates.prepTime }),
        ...(updates.cookTime !== undefined && { cookTime: updates.cookTime }),
        ...(updates.servings !== undefined && { servings: updates.servings }),
        tryLaterAt: nextFlagTimestamp(updates.tryLater, current.tryLaterAt, now),
        favoritedAt: nextFlagTimestamp(updates.favorite, current.favoritedAt, now),
        // Pre-existing behavior: these are linked-recipe row ids, not recipe ids.
        ...(updates.usesRecipes && {
          usesRecipes: { connect: updates.usesRecipes.map((id) => ({ id })) },
        }),
        ...(updates.tags && {
          tags: tagChanges(
            updates.tags,
            current.tags.map((tag) => tag.tagId),
          ),
        }),
        ...(imageIds !== undefined && {
          images: {
            deleteMany: {},
            ...(imageIds && { create: imageIds.map((imageId) => ({ imageId })) }),
          },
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
