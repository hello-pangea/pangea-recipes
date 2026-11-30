import type { RecipeBookRole, RecipeBookVisibility } from '@repo/features/recipe-books/contracts';

const roleRank = { viewer: 0, editor: 1, owner: 2 } as const satisfies Record<
  RecipeBookRole,
  number
>;

export interface RecipeBookAccess {
  visibility: RecipeBookVisibility;
  /** The user's role, or null when they are not a member. */
  role: RecipeBookRole | null;
}

/** Public books are readable by any signed-in user; private books only by members. */
export function canReadRecipeBook({ visibility, role }: RecipeBookAccess) {
  return visibility === 'public' || role !== null;
}

export function hasRecipeBookRole(role: RecipeBookRole | null, minimum: RecipeBookRole) {
  return role !== null && roleRank[role] >= roleRank[minimum];
}

/** Granting a role at or above `owner` takes an owner; editors may grant editor or viewer. */
export function canGrantRecipeBookRole(granter: RecipeBookRole | null, granted: RecipeBookRole) {
  return hasRecipeBookRole(granter, granted === 'owner' ? 'owner' : 'editor');
}

/**
 * Anyone may remove themselves. Removing someone else takes an editor, and
 * removing an owner takes an owner.
 */
export function canRemoveRecipeBookMember({
  actorRole,
  isSelf,
  targetRole,
}: {
  actorRole: RecipeBookRole | null;
  isSelf: boolean;
  targetRole: RecipeBookRole;
}) {
  if (isSelf) return true;
  return hasRecipeBookRole(actorRole, targetRole === 'owner' ? 'owner' : 'editor');
}
