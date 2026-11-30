import { defineProblems } from '../../contracts/api-problem.ts';

export const recipeBookRequestProblems = defineProblems({
  requestNotFound: {
    code: 'RECIPE_BOOK_REQUEST_NOT_FOUND',
    message: 'This request was already handled or no longer exists',
    statusCode: 404,
  },
  alreadyRequested: {
    code: 'RECIPE_BOOK_ALREADY_REQUESTED',
    message: 'You already asked to join this recipe book',
    statusCode: 409,
  },
  alreadyMember: {
    code: 'RECIPE_BOOK_ALREADY_MEMBER',
    message: 'You are already a member of this recipe book',
    statusCode: 409,
  },
});
