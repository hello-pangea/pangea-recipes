import { z } from 'zod';
import { nutritionSchema } from './nutrition.ts';
import { tagSchema } from './tag.ts';

export const recipeSchema = z
  .object({
    id: z.uuid().describe('unique id'),
    userId: z.uuid().describe('id of the user who created the recipe'),
    createdAt: z.coerce.date(), // Accepts string, coerces to Date
    name: z.string(),
    description: z.string().nullable(),
    prepTimeSeconds: z.number().int().nullable(),
    cookTimeSeconds: z.number().int().nullable(),
    servings: z.number().int().nullable(),
    tryLaterAt: z.coerce.date().nullable(),
    favoritedAt: z.coerce.date().nullable(),
    websiteSource: z
      .object({
        title: z.string().nullable(),
        url: z.url(),
      })
      .nullable(),
    /** In display order; the first image is the cover. */
    images: z.array(
      z.object({
        id: z.uuid(),
        url: z.url(),
      }),
    ),
    ingredientGroups: z.array(
      z.object({
        id: z.string(),
        name: z.string().nullable(),
        ingredients: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            quantity: z.number().nullable(),
            unit: z.string().nullable(),
            notes: z.string().nullable(),
            icon_url: z.string().nullable(),
          }),
        ),
      }),
    ),
    instructionGroups: z.array(
      z.object({
        id: z.string(),
        name: z.string().nullable(),
        instructions: z.array(
          z.object({
            id: z.string(),
            text: z.string(),
          }),
        ),
      }),
    ),
    tags: z.array(tagSchema),
    nutrition: nutritionSchema.optional(),
    /** Recipes this recipe uses, such as a sauce, in display order. */
    linkedRecipeIds: z.array(z.uuid()),
  })
  .meta({
    id: 'Recipe',
  });

export type Recipe = z.infer<typeof recipeSchema>;
