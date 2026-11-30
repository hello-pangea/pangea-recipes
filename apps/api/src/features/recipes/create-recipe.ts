import type { CreateRecipeBody } from '@repo/features/recipes/contracts';
import type { AppServices } from '#/server/app-services.ts';
import { findCanonicalIngredientCandidates } from './find-canonical-ingredient-candidates.ts';
import { toIngredientRows } from './ingredient-rows.ts';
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

  return database.recipe.create({
    data: {
      user: { connect: { id: userId } },
      name: input.name,
      description: input.description ?? null,
      ...(input.prepTime !== undefined && { prepTime: input.prepTime }),
      ...(input.cookTime !== undefined && { cookTime: input.cookTime }),
      ...(input.servings !== undefined && { servings: input.servings }),
      tryLaterAt: input.tryLater ? now : null,
      favoritedAt: input.favorite ? now : null,
      ...(input.imageIds && {
        images: { create: input.imageIds.map((imageId) => ({ imageId })) },
      }),
      ingredientGroups: {
        create: input.ingredientGroups.map((group, order) => ({
          name: group.name ?? null,
          order,
          ingredients: { create: toIngredientRows(group.ingredients, candidates) },
        })),
      },
      instructionGroups: {
        create: input.instructionGroups.map((group, order) => ({
          name: group.name ?? null,
          order,
          instructions: {
            create: group.instructions.map((instruction, index) => ({
              text: instruction.text,
              order: index,
            })),
          },
        })),
      },
      // Pre-existing behavior: these are linked-recipe row ids, not recipe ids.
      ...(input.usesRecipes && {
        usesRecipes: { connect: input.usesRecipes.map((id) => ({ id })) },
      }),
      ...(input.tags && {
        tags: {
          create: input.tags.map((tag) =>
            'id' in tag
              ? { tag: { connect: { id: tag.id } } }
              : { tag: { create: { name: tag.name } } },
          ),
        },
      }),
      ...(input.websitePageId && {
        sourceWebsitePage: { connect: { id: input.websitePageId } },
      }),
      ...(input.nutrition && {
        nutrition: { create: input.nutrition },
      }),
    },
    select: recipeSelect,
  });
}
