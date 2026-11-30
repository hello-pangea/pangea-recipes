import { PageBlockedError } from '#/integrations/browser.ts';
import type { AppServices } from '#/server/app-services.ts';
import { isValidHttpUrl } from './is-valid-http-url.ts';
import { readRecipeFromUrl } from './read-recipe-from-url.ts';

/** Reads a recipe for the user to review; nothing is saved as a recipe. */
export async function importRecipe(
  services: Pick<AppServices, 'browser' | 'database' | 'openAi'>,
  { url }: { url: string },
) {
  if (!isValidHttpUrl(url)) return { kind: 'invalid-url' } as const;

  try {
    const { parsedRecipe, websitePage } = await readRecipeFromUrl(services, { url });
    return { kind: 'imported', recipe: parsedRecipe, websitePageId: websitePage.id } as const;
  } catch (error) {
    if (error instanceof PageBlockedError) return { kind: 'page-blocked' } as const;
    throw error;
  }
}
