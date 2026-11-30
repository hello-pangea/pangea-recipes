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
  linkedRecipeInvalid: {
    code: 'RECIPE_LINKED_RECIPE_INVALID',
    message: 'A linked recipe no longer exists, or is this recipe',
    statusCode: 400,
  },
  tagNotFound: {
    code: 'RECIPE_TAG_NOT_FOUND',
    message: 'One of the selected tags no longer exists',
    statusCode: 400,
  },
});
