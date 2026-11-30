import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeImportProblems } from './recipe-import-problems.ts';

/** Starts an import that saves the recipe when it finishes; poll the imports list for status. */
export const importRecipeQuickContract = defineContract('recipe-imports/quick', {
  method: 'post',
  body: z.object({
    url: z.url(),
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [recipeImportProblems.invalidUrl],
    success: {
      202: z.object({
        recipeImportId: z.uuidv4(),
      }),
    },
  }),
});
