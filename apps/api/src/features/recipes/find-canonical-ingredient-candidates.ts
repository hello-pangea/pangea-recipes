import type { Prisma } from '@repo/database';
import { ingredientSearchTerms } from './canonical-ingredient-matching.ts';

/** Canonical ingredients whose name or alias contains any word of the given ingredient names. */
export async function findCanonicalIngredientCandidates(
  database: Prisma.TransactionClient,
  ingredientNames: readonly string[],
) {
  const terms = ingredientSearchTerms(ingredientNames);
  if (terms.length === 0) return [];

  return database.canonicalIngredient.findMany({
    where: {
      OR: terms.flatMap((term) => [
        { name: { contains: term, mode: 'insensitive' } },
        { aliases: { some: { name: { contains: term, mode: 'insensitive' } } } },
      ]),
    },
    select: { id: true, name: true, aliases: { select: { name: true } } },
  });
}
