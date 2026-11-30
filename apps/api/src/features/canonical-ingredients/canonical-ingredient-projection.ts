import type { Prisma } from '@repo/database';
import type { CanonicalIngredient } from '@repo/features/canonical-ingredients/contracts';
import type { AppServices } from '#/server/app-services.ts';

export const canonicalIngredientSelect = {
  id: true,
  createdAt: true,
  name: true,
  icon: { select: { id: true, key: true } },
  aliases: { select: { name: true } },
} as const satisfies Prisma.CanonicalIngredientSelect;

export type CanonicalIngredientRow = Prisma.CanonicalIngredientGetPayload<{
  select: typeof canonicalIngredientSelect;
}>;

export async function serializeCanonicalIngredient(
  { storage }: Pick<AppServices, 'storage'>,
  row: CanonicalIngredientRow,
): Promise<CanonicalIngredient> {
  return {
    id: row.id,
    createdAt: row.createdAt,
    name: row.name,
    ...(row.icon && {
      icon: {
        id: row.icon.id,
        url: await storage.getFileUrl({ key: row.icon.key, public: true }),
      },
    }),
    aliases: row.aliases.map((alias) => alias.name),
  };
}
