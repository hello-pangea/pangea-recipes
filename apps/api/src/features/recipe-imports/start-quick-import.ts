import type { AppServices } from '#/server/app-services.ts';
import { isValidHttpUrl } from './is-valid-http-url.ts';

/** Records a pending import; `completeQuickImport` finishes it after the response is sent. */
export async function startQuickImport(
  { database }: Pick<AppServices, 'database'>,
  { url, userId }: { url: string; userId: string },
) {
  if (!isValidHttpUrl(url)) return { kind: 'invalid-url' } as const;

  const recipeImport = await database.recipeImport.create({
    data: { url, userId, status: 'parsing' },
    select: { id: true },
  });

  return { kind: 'started', recipeImportId: recipeImport.id } as const;
}
