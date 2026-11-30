import type { CreateRecipeBody } from '@repo/features/recipes/contracts';
import {
  matchCanonicalIngredient,
  type CanonicalIngredientCandidate,
} from './canonical-ingredient-matching.ts';

type IngredientInput = CreateRecipeBody['ingredientGroups'][number]['ingredients'][number];

/** Ingredient rows for one group, in order and linked to their canonical ingredient. */
export function toIngredientRows(
  ingredients: readonly IngredientInput[],
  candidates: readonly CanonicalIngredientCandidate[],
) {
  return ingredients.map((ingredient, position) => ({
    name: ingredient.name,
    unit: ingredient.unit ?? null,
    quantity: ingredient.quantity ?? null,
    notes: ingredient.notes ?? null,
    position,
    canonicalIngredientId: matchCanonicalIngredient(ingredient.name, candidates)?.id ?? null,
  }));
}
