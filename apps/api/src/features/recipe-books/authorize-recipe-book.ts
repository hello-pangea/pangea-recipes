import type { RecipeBookRole } from '@repo/features/recipe-books/contracts';
import type { AppServices } from '#/server/app-services.ts';
import { canReadRecipeBook, hasRecipeBookRole } from './recipe-book-roles.ts';

export type RecipeBookAuthorization =
  | { kind: 'authorized'; role: RecipeBookRole | null }
  | { kind: 'not-found' }
  | { kind: 'editor-required' }
  | { kind: 'owner-required' };

/**
 * Resolves what the user may do with a book. A private book the user cannot read
 * reports `not-found`, so its existence does not leak.
 */
export async function authorizeRecipeBook(
  { database }: Pick<AppServices, 'database'>,
  {
    recipeBookId,
    userId,
    requires,
  }: { recipeBookId: string; userId: string; requires: 'read' | 'editor' | 'owner' },
): Promise<RecipeBookAuthorization> {
  const book = await database.recipeBook.findUnique({
    where: { id: recipeBookId },
    select: { visibility: true, members: { where: { userId }, select: { role: true } } },
  });

  if (!book) return { kind: 'not-found' };

  const role = book.members[0]?.role ?? null;

  if (!canReadRecipeBook({ visibility: book.visibility, role })) return { kind: 'not-found' };
  if (requires === 'editor' && !hasRecipeBookRole(role, 'editor')) {
    return { kind: 'editor-required' };
  }
  if (requires === 'owner' && !hasRecipeBookRole(role, 'owner')) {
    return { kind: 'owner-required' };
  }

  return { kind: 'authorized', role };
}
