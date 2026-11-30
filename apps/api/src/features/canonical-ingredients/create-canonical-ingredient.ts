import type { CreateCanonicalIngredientBody } from '@repo/features/canonical-ingredients/contracts';
import { isUniqueConstraintViolation } from '#/lib/prisma-errors.ts';
import type { AppServices } from '#/server/app-services.ts';
import { canonicalIngredientSelect } from './canonical-ingredient-projection.ts';

export async function createCanonicalIngredient(
  { database }: Pick<AppServices, 'database'>,
  { input }: { input: CreateCanonicalIngredientBody },
) {
  if (input.iconId && !(await database.image.count({ where: { id: input.iconId } }))) {
    return { kind: 'icon-not-found' } as const;
  }

  try {
    const canonicalIngredient = await database.canonicalIngredient.create({
      data: {
        name: input.name,
        ...(input.iconId && { icon: { connect: { id: input.iconId } } }),
        ...(input.aliases?.length && {
          aliases: { createMany: { data: input.aliases.map((name) => ({ name })) } },
        }),
      },
      select: canonicalIngredientSelect,
    });

    return { kind: 'created', canonicalIngredient } as const;
  } catch (error) {
    // Names and aliases are unique across every canonical ingredient.
    if (isUniqueConstraintViolation(error)) return { kind: 'name-taken' } as const;
    throw error;
  }
}
