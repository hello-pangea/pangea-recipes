import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { canonicalIngredientProblems } from './canonical-ingredient-problems.ts';
import { canonicalIngredientSchema } from './canonical-ingredient.ts';

export const canonicalIngredientInputSchema = z.object({
  name: z.string().min(1),
  iconId: z.uuidv4().optional(),
  aliases: z.array(z.string().min(1)).optional(),
});

/** Admin only. */
export const createCanonicalIngredientContract = defineContract('canonical-ingredients', {
  method: 'post',
  body: canonicalIngredientInputSchema,
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [canonicalIngredientProblems.iconNotFound, canonicalIngredientProblems.nameTaken],
    success: {
      201: z.object({
        canonicalIngredient: canonicalIngredientSchema,
      }),
    },
  }),
});

export type CreateCanonicalIngredientBody = z.infer<typeof createCanonicalIngredientContract.body>;
