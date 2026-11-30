import { authorizeRecipeBook } from '#/features/recipe-books/authorize-recipe-book.ts';
import type { AppServices } from '#/server/app-services.ts';
import { recipeSummarySelect } from './recipe-projection.ts';

/** A book's recipes when the user may read the book, otherwise the user's own recipes. */
export async function listRecipes(
  { database }: Pick<AppServices, 'database'>,
  { recipeBookId, userId }: { recipeBookId?: string | undefined; userId: string },
) {
  if (recipeBookId) {
    const authorization = await authorizeRecipeBook(
      { database },
      { recipeBookId, userId, requires: 'read' },
    );
    if (authorization.kind !== 'authorized') return { kind: 'book-not-found' } as const;
  }

  const recipes = await database.recipe.findMany({
    where: recipeBookId ? { recipeBooks: { some: { recipeBookId } } } : { userId },
    select: recipeSummarySelect,
    orderBy: { createdAt: 'desc' },
  });

  return { kind: 'listed', recipes } as const;
}
