import { z } from 'zod';
import { nutritionSchema } from './nutrition.ts';
import { recipeSchema } from './recipe.ts';
import { createTagDtoSchema } from './tag.ts';

const ingredientInputSchema = z.object({
  name: z.string().min(1),
  unit: z.string().min(1).nullable().optional(),
  quantity: z.number().nullable().optional(),
  notes: z.string().min(1).nullable().optional(),
});

const instructionInputSchema = z.object({
  text: z.string().min(1),
});

export const recipeTagInputSchema = z.union([z.object({ id: z.uuid() }), createTagDtoSchema]);

export const createRecipeBodySchema = z.object({
  ...recipeSchema.pick({ name: true }).shape,
  ...recipeSchema
    .pick({
      description: true,
      prepTimeSeconds: true,
      cookTimeSeconds: true,
      servings: true,
      linkedRecipeIds: true,
      nutrition: true,
    })
    .partial().shape,
  imageIds: z.array(z.uuid()).optional(),
  websitePageId: z.uuid().optional(),
  tryLater: z.boolean().optional(),
  favorite: z.boolean().optional(),
  ingredientGroups: z.array(
    z.object({
      name: z.string().min(1).nullable().optional(),
      ingredients: z.array(ingredientInputSchema),
    }),
  ),
  instructionGroups: z.array(
    z.object({
      name: z.string().min(1).nullable().optional(),
      instructions: z.array(instructionInputSchema),
    }),
  ),
  tags: z.array(recipeTagInputSchema).optional(),
});

export type CreateRecipeBody = z.infer<typeof createRecipeBodySchema>;

/** Groups and their items keep `id` when they already exist, so edits update in place. */
export const updateRecipeBodySchema = z
  .object({
    ...recipeSchema.pick({
      name: true,
      description: true,
      prepTimeSeconds: true,
      cookTimeSeconds: true,
      servings: true,
    }).shape,
    linkedRecipeIds: createRecipeBodySchema.shape.linkedRecipeIds,
    tags: createRecipeBodySchema.shape.tags,
    tryLater: z.boolean().optional(),
    favorite: z.boolean().optional(),
    imageIds: z.array(z.uuid()).nullable().optional(),
    ingredientGroups: z.array(
      z.object({
        id: z.uuid().optional(),
        name: z.string().min(1).nullable().optional(),
        ingredients: z.array(ingredientInputSchema.extend({ id: z.uuid().optional() })),
      }),
    ),
    instructionGroups: z.array(
      z.object({
        id: z.uuid().optional(),
        name: z.string().min(1).nullable().optional(),
        instructions: z.array(instructionInputSchema.extend({ id: z.uuid().optional() })),
      }),
    ),
    nutrition: nutritionSchema.partial().optional(),
  })
  .partial();

export type UpdateRecipeBody = z.infer<typeof updateRecipeBodySchema>;
