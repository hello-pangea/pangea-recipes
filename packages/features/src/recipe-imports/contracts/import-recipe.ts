import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { importedRecipeSchema } from './imported-recipe.ts';
import { recipeImportProblems } from './recipe-import-problems.ts';

/** Reads a recipe from a web page and returns it for review; nothing is saved yet. */
export const importRecipeContract = defineContract('recipe-imports', {
  method: 'post',
  body: z.object({
    url: z.url(),
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [recipeImportProblems.invalidUrl, recipeImportProblems.pageBlocked],
    success: {
      200: z.object({
        websitePageId: z.uuidv4(),
        recipe: importedRecipeSchema,
      }),
    },
  }),
});
