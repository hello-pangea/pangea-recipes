import type { z } from 'zod';
import { recipeSchema } from './recipe.ts';

/** A recipe without its groups or nutrition, as lists return it. */
export const recipeSummarySchema = recipeSchema.omit({
  ingredientGroups: true,
  instructionGroups: true,
  nutrition: true,
});

export type RecipeSummary = z.infer<typeof recipeSummarySchema>;
