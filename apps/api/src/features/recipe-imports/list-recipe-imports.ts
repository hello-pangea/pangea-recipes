import type { AppServices } from '#/server/app-services.ts';

export function listRecipeImports(
  { database }: Pick<AppServices, 'database'>,
  { status, userId }: { status?: 'parsing' | 'complete' | 'failed' | undefined; userId: string },
) {
  return database.recipeImport.findMany({
    where: { userId, ...(status && { status }) },
    select: {
      id: true,
      createdAt: true,
      userId: true,
      url: true,
      error: true,
      status: true,
      recipeId: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}
