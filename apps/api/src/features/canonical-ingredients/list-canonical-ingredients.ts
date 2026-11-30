import type { AppServices } from '#/server/app-services.ts';
import { canonicalIngredientSelect } from './canonical-ingredient-projection.ts';

export function listCanonicalIngredients({ database }: Pick<AppServices, 'database'>) {
  return database.canonicalIngredient.findMany({
    select: canonicalIngredientSelect,
    orderBy: { name: 'asc' },
  });
}
