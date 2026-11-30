import type { CreateRecipeBookBody } from '@repo/features/recipe-books/contracts';
import type { AppServices } from '#/server/app-services.ts';
import { recipeBookSelect } from './recipe-book-projection.ts';

export function createRecipeBook(
  { database }: Pick<AppServices, 'database'>,
  { input, userId }: { input: CreateRecipeBookBody; userId: string },
) {
  return database.recipeBook.create({
    data: {
      name: input.name,
      description: input.description ?? null,
      access: input.access ?? 'public',
      members: { create: { userId, role: 'owner' } },
    },
    select: recipeBookSelect,
  });
}
