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

export const recipeTagInputSchema = z.union([z.object({ id: z.uuidv4() }), createTagDtoSchema]);

export const createRecipeBodySchema = z.object({
  ...recipeSchema.pick({ name: true }).shape,
  ...recipeSchema
    .pick({
      description: true,
      prepTime: true,
      cookTime: true,
      servings: true,
      usesRecipes: true,
      nutrition: true,
    })
    .partial().shape,
  imageIds: z.array(z.uuidv4()).optional(),
  websitePageId: z.uuidv4().optional(),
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
      prepTime: true,
      cookTime: true,
      servings: true,
    }).shape,
    usesRecipes: createRecipeBodySchema.shape.usesRecipes,
    tags: createRecipeBodySchema.shape.tags,
    tryLater: z.boolean().optional(),
    favorite: z.boolean().optional(),
    imageIds: z.array(z.uuidv4()).nullable().optional(),
    ingredientGroups: z.array(
      z.object({
        id: z.uuidv4().optional(),
        name: z.string().min(1).nullable().optional(),
        ingredients: z.array(ingredientInputSchema.extend({ id: z.uuidv4().optional() })),
      }),
    ),
    instructionGroups: z.array(
      z.object({
        id: z.uuidv4().optional(),
        name: z.string().min(1).nullable().optional(),
        instructions: z.array(instructionInputSchema.extend({ id: z.uuidv4().optional() })),
      }),
    ),
    nutrition: nutritionSchema.partial().optional(),
  })
  .partial();

export type UpdateRecipeBody = z.infer<typeof updateRecipeBodySchema>;
