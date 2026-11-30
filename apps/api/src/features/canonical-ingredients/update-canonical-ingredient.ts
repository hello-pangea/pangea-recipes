import type { UpdateCanonicalIngredientBody } from '@repo/features/canonical-ingredients/contracts';
import { isUniqueConstraintViolation } from '#/lib/prisma-errors.ts';
import type { AppServices } from '#/server/app-services.ts';
import { canonicalIngredientSelect } from './canonical-ingredient-projection.ts';

export async function updateCanonicalIngredient(
  { database }: Pick<AppServices, 'database'>,
  {
    canonicalIngredientId,
    updates,
  }: { canonicalIngredientId: string; updates: UpdateCanonicalIngredientBody },
) {
  if (updates.iconId && !(await database.image.count({ where: { id: updates.iconId } }))) {
    return { kind: 'icon-not-found' } as const;
  }

  try {
    return await database.$transaction(async (tx) => {
      const existing = await tx.canonicalIngredient.findUnique({
        where: { id: canonicalIngredientId },
        select: { id: true },
      });

      if (!existing) return { kind: 'not-found' } as const;

      if (updates.aliases) {
        await tx.canonicalIngredientAlias.deleteMany({ where: { canonicalIngredientId } });
      }

      const canonicalIngredient = await tx.canonicalIngredient.update({
        where: { id: canonicalIngredientId },
        data: {
          ...(updates.name !== undefined && { name: updates.name }),
          ...(updates.iconId && { icon: { connect: { id: updates.iconId } } }),
          ...(updates.aliases && {
            aliases: { createMany: { data: updates.aliases.map((name) => ({ name })) } },
          }),
        },
        select: canonicalIngredientSelect,
      });

      return { kind: 'updated', canonicalIngredient } as const;
    });
  } catch (error) {
    if (isUniqueConstraintViolation(error)) return { kind: 'name-taken' } as const;
    throw error;
  }
}
