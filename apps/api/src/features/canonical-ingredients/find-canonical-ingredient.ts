import type { AppServices } from '#/server/app-services.ts';
import { canonicalIngredientSelect } from './canonical-ingredient-projection.ts';

export function findCanonicalIngredient(
  { database }: Pick<AppServices, 'database'>,
  { canonicalIngredientId }: { canonicalIngredientId: string },
) {
  return database.canonicalIngredient.findUnique({
    where: { id: canonicalIngredientId },
    select: canonicalIngredientSelect,
  });
}
