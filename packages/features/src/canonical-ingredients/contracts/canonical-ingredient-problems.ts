import { defineProblems } from '../../contracts/api-problem.ts';

export const canonicalIngredientProblems = defineProblems({
  canonicalIngredientNotFound: {
    code: 'CANONICAL_INGREDIENT_NOT_FOUND',
    message: 'This ingredient does not exist',
    statusCode: 404,
  },
  nameTaken: {
    code: 'CANONICAL_INGREDIENT_NAME_TAKEN',
    message: 'Another ingredient already uses that name or alias',
    statusCode: 409,
  },
  iconNotFound: {
    code: 'CANONICAL_INGREDIENT_ICON_NOT_FOUND',
    message: 'The selected icon no longer exists. Upload it again.',
    statusCode: 400,
  },
});
