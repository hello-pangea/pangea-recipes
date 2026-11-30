import { defineProblems } from '../../contracts/api-problem.ts';

export const recipeProblems = defineProblems({
  recipeNotFound: {
    code: 'RECIPE_NOT_FOUND',
    message: 'This recipe does not exist',
    statusCode: 404,
  },
  recipeOwnerRequired: {
    code: 'RECIPE_OWNER_REQUIRED',
    message: 'Only the person who added this recipe can change it',
    statusCode: 403,
  },
});
