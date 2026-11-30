import type { Prisma } from '@repo/database';
import type { Recipe, RecipeSummary } from '@repo/features/recipes/contracts';
import type { AppServices } from '#/server/app-services.ts';

export const recipeSummarySelect = {
  id: true,
  userId: true,
  createdAt: true,
  name: true,
  description: true,
  prepTimeSeconds: true,
  cookTimeSeconds: true,
  servings: true,
  tryLaterAt: true,
  favoritedAt: true,
  images: {
    orderBy: { position: 'asc' },
    select: { image: { select: { id: true, key: true, public: true } } },
  },
  tags: { select: { tag: { select: { id: true, name: true } } } },
  linkedRecipes: { orderBy: { position: 'asc' }, select: { linkedRecipeId: true } },
  sourceWebsitePage: { select: { path: true, website: { select: { host: true, title: true } } } },
} as const satisfies Prisma.RecipeSelect;

export const recipeSelect = {
  ...recipeSummarySelect,
  ingredientGroups: {
    orderBy: { position: 'asc' },
    select: {
      id: true,
      name: true,
      ingredients: {
        orderBy: { position: 'asc' },
        select: {
          id: true,
          name: true,
          quantity: true,
          unit: true,
          notes: true,
          canonicalIngredient: { select: { icon: { select: { key: true } } } },
        },
      },
    },
  },
  instructionGroups: {
    orderBy: { position: 'asc' },
    select: {
      id: true,
      name: true,
      instructions: { orderBy: { position: 'asc' }, select: { id: true, text: true } },
    },
  },
  nutrition: true,
} as const satisfies Prisma.RecipeSelect;

export type RecipeSummaryRow = Prisma.RecipeGetPayload<{ select: typeof recipeSummarySelect }>;
export type RecipeRow = Prisma.RecipeGetPayload<{ select: typeof recipeSelect }>;

type Storage = Pick<AppServices, 'storage'>;

export async function serializeRecipeSummary(
  { storage }: Storage,
  recipe: RecipeSummaryRow,
): Promise<RecipeSummary> {
  return {
    id: recipe.id,
    userId: recipe.userId,
    createdAt: recipe.createdAt,
    name: recipe.name,
    description: recipe.description,
    prepTimeSeconds: recipe.prepTimeSeconds,
    cookTimeSeconds: recipe.cookTimeSeconds,
    servings: recipe.servings,
    tryLaterAt: recipe.tryLaterAt,
    favoritedAt: recipe.favoritedAt,
    images: await Promise.all(
      recipe.images.map(async ({ image }) => ({
        id: image.id,
        url: await storage.getFileUrl({ key: image.key, public: image.public }),
      })),
    ),
    tags: recipe.tags.map(({ tag }) => ({ id: tag.id, name: tag.name })),
    linkedRecipeIds: recipe.linkedRecipes.map((link) => link.linkedRecipeId),
    websiteSource: recipe.sourceWebsitePage
      ? {
          title: recipe.sourceWebsitePage.website.title,
          url: `https://${recipe.sourceWebsitePage.website.host}${recipe.sourceWebsitePage.path}`,
        }
      : null,
  };
}

export async function serializeRecipe(services: Storage, recipe: RecipeRow): Promise<Recipe> {
  const { storage } = services;
  const { nutrition } = recipe;

  return {
    ...(await serializeRecipeSummary(services, recipe)),
    ingredientGroups: await Promise.all(
      recipe.ingredientGroups.map(async (group) => ({
        id: group.id,
        name: group.name,
        ingredients: await Promise.all(
          group.ingredients.map(async (ingredient) => {
            const iconKey = ingredient.canonicalIngredient?.icon?.key;

            return {
              id: ingredient.id,
              name: ingredient.name,
              quantity: ingredient.quantity,
              unit: ingredient.unit,
              notes: ingredient.notes,
              icon_url: iconKey ? await storage.getFileUrl({ key: iconKey, public: true }) : null,
            };
          }),
        ),
      })),
    ),
    instructionGroups: recipe.instructionGroups,
    ...(nutrition && {
      nutrition: {
        calories: nutrition.calories,
        totalFatG: nutrition.totalFatG,
        unsaturatedFatG: nutrition.unsaturatedFatG,
        saturatedFatG: nutrition.saturatedFatG,
        transFatG: nutrition.transFatG,
        carbsG: nutrition.carbsG,
        proteinG: nutrition.proteinG,
        fiberG: nutrition.fiberG,
        sugarG: nutrition.sugarG,
        sodiumMg: nutrition.sodiumMg,
        ironMg: nutrition.ironMg,
        calciumMg: nutrition.calciumMg,
        potassiumMg: nutrition.potassiumMg,
        cholesterolMg: nutrition.cholesterolMg,
      },
    }),
  };
}
