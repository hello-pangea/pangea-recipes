import type { Prisma } from '@repo/database';
import type { Recipe, RecipeSummary } from '@repo/features/recipes/contracts';
import type { AppServices } from '#/server/app-services.ts';

export const recipeSummarySelect = {
  id: true,
  userId: true,
  createdAt: true,
  name: true,
  description: true,
  prepTime: true,
  cookTime: true,
  servings: true,
  tryLaterAt: true,
  favoritedAt: true,
  images: { select: { favorite: true, image: { select: { id: true, key: true, public: true } } } },
  tags: { select: { tag: { select: { id: true, name: true } } } },
  usesRecipes: { select: { usesRecipeId: true } },
  sourceWebsitePage: { select: { path: true, website: { select: { host: true, title: true } } } },
} as const satisfies Prisma.RecipeSelect;

export const recipeSelect = {
  ...recipeSummarySelect,
  ingredientGroups: {
    orderBy: { order: 'asc' },
    select: {
      id: true,
      name: true,
      ingredients: {
        orderBy: { order: 'asc' },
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
    orderBy: { order: 'asc' },
    select: {
      id: true,
      name: true,
      instructions: { orderBy: { order: 'asc' }, select: { id: true, text: true } },
    },
  },
  nutrition: true,
} as const satisfies Prisma.RecipeSelect;

export type RecipeSummaryRow = Prisma.RecipeGetPayload<{ select: typeof recipeSummarySelect }>;
export type RecipeRow = Prisma.RecipeGetPayload<{ select: typeof recipeSelect }>;

type Storage = Pick<AppServices, 'storage'>;

function decimalToNumber(value: Prisma.Decimal | null) {
  return value?.toNumber() ?? null;
}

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
    prepTime: recipe.prepTime,
    cookTime: recipe.cookTime,
    servings: recipe.servings,
    tryLaterAt: recipe.tryLaterAt,
    favoritedAt: recipe.favoritedAt,
    images: await Promise.all(
      recipe.images.map(async ({ favorite, image }) => ({
        id: image.id,
        url: await storage.getFileUrl({ key: image.key, public: image.public }),
        favorite: favorite ?? false,
      })),
    ),
    tags: recipe.tags.map(({ tag }) => ({ id: tag.id, name: tag.name })),
    usesRecipes: recipe.usesRecipes.map((link) => link.usesRecipeId),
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
              quantity: decimalToNumber(ingredient.quantity),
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
        totalFatG: decimalToNumber(nutrition.totalFatG),
        unsaturatedFatG: decimalToNumber(nutrition.unsaturatedFatG),
        saturatedFatG: decimalToNumber(nutrition.saturatedFatG),
        transFatG: decimalToNumber(nutrition.transFatG),
        carbsG: decimalToNumber(nutrition.carbsG),
        proteinG: decimalToNumber(nutrition.proteinG),
        fiberG: decimalToNumber(nutrition.fiberG),
        sugarG: decimalToNumber(nutrition.sugarG),
        sodiumMg: decimalToNumber(nutrition.sodiumMg),
        ironMg: decimalToNumber(nutrition.ironMg),
        calciumMg: decimalToNumber(nutrition.calciumMg),
        potassiumMg: decimalToNumber(nutrition.potassiumMg),
        cholesterolMg: decimalToNumber(nutrition.cholesterolMg),
      },
    }),
  };
}
