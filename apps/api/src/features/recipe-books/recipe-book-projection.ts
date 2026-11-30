import type { Prisma } from '@repo/database';
import type { RecipeBook, RecipeBookRole } from '@repo/features/recipe-books/contracts';
import { hasRecipeBookRole } from './recipe-book-roles.ts';

export const recipeBookSelect = {
  id: true,
  createdAt: true,
  name: true,
  description: true,
  access: true,
  members: { select: { userId: true, role: true, user: { select: { name: true } } } },
  requests: {
    where: { declinedAt: null, acceptedAt: null },
    select: { id: true, createdAt: true, userId: true, user: { select: { name: true } } },
  },
  recipes: { select: { recipeId: true } },
  invites: { where: { claimedAt: null }, select: { inviteeEmail: true, role: true } },
} as const satisfies Prisma.RecipeBookSelect;

export type RecipeBookRow = Prisma.RecipeBookGetPayload<{ select: typeof recipeBookSelect }>;

/**
 * Invite emails and join requests are only for the people who manage them:
 * viewers and non-members see neither.
 */
export function serializeRecipeBook(
  book: RecipeBookRow,
  viewerRole: RecipeBookRole | null,
): RecipeBook {
  const managesMembers = hasRecipeBookRole(viewerRole, 'editor');

  return {
    id: book.id,
    createdAt: book.createdAt,
    name: book.name,
    description: book.description,
    access: book.access,
    recipeIds: book.recipes.map((recipe) => recipe.recipeId),
    members: book.members.map((member) => ({
      userId: member.userId,
      role: member.role,
      name: member.user.name,
    })),
    invites: managesMembers ? book.invites : [],
    requests: managesMembers
      ? book.requests.map((request) => ({
          id: request.id,
          createdAt: request.createdAt,
          userId: request.userId,
          name: request.user.name || 'Guest',
        }))
      : [],
  };
}
