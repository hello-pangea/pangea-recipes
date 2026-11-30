import type { CreateRecipeBody } from '@repo/features/recipes/contracts';
import type { AppServices } from '#/server/app-services.ts';
import { findCanonicalIngredientCandidates } from './find-canonical-ingredient-candidates.ts';
import { toIngredientRows } from './ingredient-rows.ts';
import { recipeImageRows, resolveTagIds, validateLinkedRecipeIds } from './recipe-links.ts';
import { recipeSelect } from './recipe-projection.ts';

export async function createRecipe(
  { clock, database }: Pick<AppServices, 'clock' | 'database'>,
  { input, userId }: { input: CreateRecipeBody; userId: string },
) {
  const candidates = await findCanonicalIngredientCandidates(
    database,
    input.ingredientGroups.flatMap((group) =>
      group.ingredients.map((ingredient) => ingredient.name),
    ),
  );
  const now = clock.now();

  return database.$transaction(async (tx) => {
    const linkedRecipeIds = await validateLinkedRecipeIds(tx, {
      linkedRecipeIds: input.linkedRecipeIds ?? [],
    });
    if (!linkedRecipeIds) return { kind: 'linked-recipe-invalid' } as const;

    const tagIds = await resolveTagIds(tx, { tags: input.tags ?? [], userId });
    if (!tagIds) return { kind: 'tag-not-found' } as const;

    const recipe = await tx.recipe.create({
      data: {
        user: { connect: { id: userId } },
        name: input.name,
        description: input.description ?? null,
        ...(input.prepTimeSeconds !== undefined && { prepTimeSeconds: input.prepTimeSeconds }),
        ...(input.cookTimeSeconds !== undefined && { cookTimeSeconds: input.cookTimeSeconds }),
        ...(input.servings !== undefined && { servings: input.servings }),
        tryLaterAt: input.tryLater ? now : null,
        favoritedAt: input.favorite ? now : null,
        images: { create: recipeImageRows(input.imageIds ?? []) },
        ingredientGroups: {
          create: input.ingredientGroups.map((group, position) => ({
            name: group.name ?? null,
            position,
            ingredients: { create: toIngredientRows(group.ingredients, candidates) },
          })),
        },
        instructionGroups: {
          create: input.instructionGroups.map((group, position) => ({
            name: group.name ?? null,
            position,
            instructions: {
              create: group.instructions.map((instruction, index) => ({
                text: instruction.text,
                position: index,
              })),
            },
          })),
        },
        linkedRecipes: {
          create: linkedRecipeIds.map((linkedRecipeId, position) => ({ linkedRecipeId, position })),
        },
        tags: { create: tagIds.map((tagId) => ({ tagId })) },
        ...(input.websitePageId && {
          sourceWebsitePage: { connect: { id: input.websitePageId } },
        }),
        ...(input.nutrition && {
          nutrition: { create: input.nutrition },
        }),
      },
      select: recipeSelect,
    });

    return { kind: 'created', recipe } as const;
  });
}
