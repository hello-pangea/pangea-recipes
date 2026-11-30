import type { Prisma } from '@repo/database';
import type { UpdateRecipeBody } from '@repo/features/recipes/contracts';
import { findCanonicalIngredientCandidates } from './find-canonical-ingredient-candidates.ts';
import { toIngredientRows } from './ingredient-rows.ts';

type IngredientGroupsInput = NonNullable<UpdateRecipeBody['ingredientGroups']>;
type InstructionGroupsInput = NonNullable<UpdateRecipeBody['instructionGroups']>;

/**
 * Replaces a recipe's groups with the submitted list: groups whose id belongs to
 * the recipe are updated in place (keeping their id), groups without an id are
 * created, and the rest are deleted. Writes run in order inside the caller's
 * transaction.
 */
export async function syncIngredientGroups(
  tx: Prisma.TransactionClient,
  { groups, recipeId }: { groups: IngredientGroupsInput; recipeId: string },
) {
  const existingIds = new Set(
    (await tx.ingredientGroup.findMany({ where: { recipeId }, select: { id: true } })).map(
      (group) => group.id,
    ),
  );
  const keptIds = new Set(groups.flatMap((group) => (group.id ? [group.id] : [])));
  const candidates = await findCanonicalIngredientCandidates(
    tx,
    groups.flatMap((group) => group.ingredients.map((ingredient) => ingredient.name)),
  );

  await tx.ingredientGroup.deleteMany({
    where: { recipeId, id: { notIn: [...keptIds].filter((id) => existingIds.has(id)) } },
  });

  for (const [position, group] of groups.entries()) {
    const rows = toIngredientRows(group.ingredients, candidates);

    if (group.id && existingIds.has(group.id)) {
      await tx.ingredientGroup.update({
        where: { id: group.id },
        data: {
          name: group.name ?? null,
          position,
          ingredients: { deleteMany: {}, create: rows },
        },
      });
    } else if (!group.id) {
      await tx.ingredientGroup.create({
        data: { recipeId, name: group.name ?? null, position, ingredients: { create: rows } },
      });
    }
  }
}

export async function syncInstructionGroups(
  tx: Prisma.TransactionClient,
  { groups, recipeId }: { groups: InstructionGroupsInput; recipeId: string },
) {
  const existingIds = new Set(
    (await tx.instructionGroup.findMany({ where: { recipeId }, select: { id: true } })).map(
      (group) => group.id,
    ),
  );
  const keptIds = new Set(groups.flatMap((group) => (group.id ? [group.id] : [])));

  await tx.instructionGroup.deleteMany({
    where: { recipeId, id: { notIn: [...keptIds].filter((id) => existingIds.has(id)) } },
  });

  for (const [position, group] of groups.entries()) {
    const instructions = group.instructions.map((instruction, index) => ({
      text: instruction.text,
      position: index,
    }));

    if (group.id && existingIds.has(group.id)) {
      await tx.instructionGroup.update({
        where: { id: group.id },
        data: {
          name: group.name ?? null,
          position,
          instructions: { deleteMany: {}, create: instructions },
        },
      });
    } else if (!group.id) {
      await tx.instructionGroup.create({
        data: {
          recipeId,
          name: group.name ?? null,
          position,
          instructions: { create: instructions },
        },
      });
    }
  }
}
