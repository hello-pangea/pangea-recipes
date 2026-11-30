import { defineProblems } from '../../contracts/api-problem.ts';

export const recipeImportProblems = defineProblems({
  invalidUrl: {
    code: 'RECIPE_IMPORT_INVALID_URL',
    message: 'Enter a web address that starts with http:// or https://',
    statusCode: 400,
  },
  pageBlocked: {
    code: 'RECIPE_IMPORT_PAGE_BLOCKED',
    message: 'This website blocked the import, so the recipe could not be loaded',
    statusCode: 502,
  },
});
