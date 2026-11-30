import { createRecipe } from '#/features/recipes/create-recipe.ts';
import { PageBlockedError } from '#/integrations/browser.ts';
import { ApiProblemError } from '#/lib/api-error.ts';
import type { AppServices } from '#/server/app-services.ts';
import { readRecipeFromUrl } from './read-recipe-from-url.ts';

const blockedMessage = 'This website blocked the import, so the recipe could not be loaded';
const genericFailureMessage = 'We could not find a recipe on that page';

/**
 * Reads the page and saves the recipe, then marks the import complete or failed.
 * Failures are recorded on the import with user-facing copy; the cause goes to
 * error monitoring by the caller.
 */
export async function completeQuickImport(
  services: Pick<AppServices, 'browser' | 'clock' | 'database' | 'openAi'>,
  { recipeImportId, url, userId }: { recipeImportId: string; url: string; userId: string },
) {
  const { database } = services;

  try {
    const { parsedRecipe, websitePage } = await readRecipeFromUrl(services, { url });

    const result = await createRecipe(services, {
      userId,
      input: {
        name: parsedRecipe.name,
        description: parsedRecipe.description,
        cookTimeSeconds: parsedRecipe.cookTimeSeconds,
        prepTimeSeconds: parsedRecipe.prepTimeSeconds,
        servings: parsedRecipe.servings,
        ingredientGroups: parsedRecipe.ingredientGroups,
        instructionGroups: parsedRecipe.instructionGroups.map((group) => ({
          name: group.name,
          instructions: group.instructions.map((text) => ({ text })),
        })),
        ...(parsedRecipe.nutrition && { nutrition: parsedRecipe.nutrition }),
        websitePageId: websitePage.id,
      },
    });

    // An import never sends tags or linked recipes, so creation cannot be rejected.
    if (result.kind !== 'created')
      throw new Error(`Unexpected recipe creation result: ${result.kind}`);

    await database.recipeImport.update({
      where: { id: recipeImportId },
      data: { status: 'complete', recipeId: result.recipe.id },
    });

    return { kind: 'complete' } as const;
  } catch (error) {
    const message =
      error instanceof PageBlockedError
        ? blockedMessage
        : error instanceof ApiProblemError
          ? error.message
          : genericFailureMessage;

    await database.recipeImport.update({
      where: { id: recipeImportId },
      data: { status: 'failed', error: message },
    });

    return { kind: 'failed', error } as const;
  }
}
