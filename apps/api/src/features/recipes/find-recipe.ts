import type { AppServices } from '#/server/app-services.ts';
import { recipeSelect } from './recipe-projection.ts';

export function findRecipe(
  { database }: Pick<AppServices, 'database'>,
  { recipeId }: { recipeId: string },
) {
  return database.recipe.findUnique({ where: { id: recipeId }, select: recipeSelect });
}
