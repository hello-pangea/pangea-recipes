import { defineProblems } from '../../contracts/api-problem.ts';

export const recipeBookProblems = defineProblems({
  /** The book does not exist, or it is private and the user is not a member. */
  recipeBookNotFound: {
    code: 'RECIPE_BOOK_NOT_FOUND',
    message: 'This recipe book does not exist or is private',
    statusCode: 404,
  },
  editorRequired: {
    code: 'RECIPE_BOOK_EDITOR_REQUIRED',
    message: 'You need editor access to change this recipe book',
    statusCode: 403,
  },
  ownerRequired: {
    code: 'RECIPE_BOOK_OWNER_REQUIRED',
    message: 'Only an owner of this recipe book can do that',
    statusCode: 403,
  },
  recipeNotFound: {
    code: 'RECIPE_BOOK_RECIPE_NOT_FOUND',
    message: 'That recipe no longer exists',
    statusCode: 404,
  },
  recipeAlreadyInBook: {
    code: 'RECIPE_ALREADY_IN_RECIPE_BOOK',
    message: 'This recipe is already in the recipe book',
    statusCode: 409,
  },
  memberNotFound: {
    code: 'RECIPE_BOOK_MEMBER_NOT_FOUND',
    message: 'That person is no longer a member of this recipe book',
    statusCode: 404,
  },
  inviteNotFound: {
    code: 'RECIPE_BOOK_INVITE_NOT_FOUND',
    message: 'That invitation no longer exists',
    statusCode: 404,
  },
  inviteeRequired: {
    code: 'RECIPE_BOOK_INVITEE_REQUIRED',
    message: 'Add at least one email address or person to invite',
    statusCode: 400,
  },
});
