import { recipeBookProblems } from '@repo/features/recipe-books/contracts';
import { apiProblem } from '#/lib/api-error.ts';
import type { RecipeBookAuthorization } from './authorize-recipe-book.ts';

/** The problem a route throws when the user may not act on the book. */
export function recipeBookAccessProblem(
  result: Exclude<RecipeBookAuthorization, { kind: 'authorized' }>,
) {
  switch (result.kind) {
    case 'not-found': {
      return apiProblem(recipeBookProblems.recipeBookNotFound);
    }
    case 'editor-required': {
      return apiProblem(recipeBookProblems.editorRequired);
    }
    case 'owner-required': {
      return apiProblem(recipeBookProblems.ownerRequired);
    }
  }
}
