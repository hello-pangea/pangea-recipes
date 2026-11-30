import { z } from 'zod';
import { apiResponses, sessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeImportSchema } from './recipe-import.ts';

export const recipeImportStatusSchema = z.enum(['parsing', 'complete', 'failed']);

/** The signed-in user's imports. `userId` must be the signed-in user. */
export const listRecipeImportsContract = defineContract('recipe-imports', {
  method: 'get',
  querystring: z.object({
    userId: z.uuidv4(),
    status: recipeImportStatusSchema.optional(),
  }),
  response: apiResponses({
    base: sessionQueryErrorResponses,
    success: {
      200: z.object({
        recipeImports: recipeImportSchema.array(),
      }),
    },
  }),
});

export type ListRecipeImportsFilter = z.infer<typeof listRecipeImportsContract.querystring>;
