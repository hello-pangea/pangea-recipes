import { zodTextFormat } from 'openai/helpers/zod';
import { type BrowserContext, type Page } from 'playwright-chromium';
import TurndownService from 'turndown';
import { z } from 'zod';
import type { AppServices } from '#/server/app-services.ts';

type ReadRecipeServices = Pick<AppServices, 'browser' | 'database' | 'openAi'>;

const turndownService = new TurndownService();
turndownService.remove('script');
turndownService.remove('style');

async function processWebsite(
  { browser, database }: Pick<ReadRecipeServices, 'browser' | 'database'>,
  data: { urlString: string; browserContext: BrowserContext },
) {
  const { urlString, browserContext } = data;

  const url = new URL(urlString);

  const urlHost = url.host;

  const existingWebsite = await database.website.findUnique({
    where: {
      host: urlHost,
    },
  });

  if (existingWebsite) {
    return existingWebsite;
  }

  const urlOrigin = url.origin;

  const websitePage = await browserContext.newPage();

  try {
    await browser.gotoPage(websitePage, urlOrigin, {
      waitUntil: 'domcontentloaded',
    });

    const title = await websitePage.title().catch(() => null);
    const openGraphSiteName = await websitePage
      .locator('meta[property="og:site_name"]')
      .getAttribute('content')
      .catch(() => null);
    const openGraphTitle = await websitePage
      .locator('meta[property="og:title"]')
      .getAttribute('content')
      .catch(() => null);
    const description = await websitePage
      .locator('meta[name="description"]')
      .getAttribute('content')
      .catch(() => null);

    await websitePage.close();

    return await database.website.create({
      data: {
        host: urlHost,
        title: openGraphSiteName ?? openGraphTitle ?? title,
        description: description,
      },
    });
  } catch (error) {
    await websitePage.close();

    throw error;
  }
}

async function getRecipeHtml(page: Page) {
  const tastyRecipesLocator = page.locator('.tasty-recipes');
  const isTastyRecipes = await tastyRecipesLocator.isVisible();

  if (isTastyRecipes) {
    return await tastyRecipesLocator.innerHTML();
  }

  const wprmLocator = page.locator('.wprm-recipe-container').first();
  const isWprm = await wprmLocator.isVisible();

  if (isWprm) {
    return await wprmLocator.innerHTML();
  }

  const wpDeliciousLocator = page.locator('.dr-summary-holder').first();
  const isWpDelicious = await wpDeliciousLocator.isVisible();

  if (isWpDelicious) {
    return await wpDeliciousLocator.innerHTML();
  }

  // By default we send the whole page
  return page.innerHTML('body');
}

async function getRecipeMarkdown(page: Page) {
  const recipeHtml = await getRecipeHtml(page);

  const recipeMarkdown = turndownService.turndown(recipeHtml);

  return recipeMarkdown;
}

/**
 * Renders the page, records its website, and asks the model for the recipe it
 * contains. Throws `PageBlockedError` when the site refuses the browser.
 */
export async function readRecipeFromUrl(
  services: ReadRecipeServices,
  { url: urlString }: { url: string },
) {
  const { browser, database, openAi } = services;
  // Read the client first: without OpenAI credentials this fails before a page is rendered.
  const { responses } = openAi;
  const browserContext = await browser.getBrowserContext();

  const website = await processWebsite(services, { urlString, browserContext });

  const url = new URL(urlString);

  const websitePage = await database.websitePage.upsert({
    where: {
      websiteId_path: {
        websiteId: website.id,
        path: url.pathname,
      },
    },
    update: {},
    create: {
      path: url.pathname,
      website: {
        connect: {
          id: website.id,
        },
      },
    },
  });

  const recipePage = await browserContext.newPage();

  let recipeMarkdown: string;

  try {
    await browser.gotoPage(recipePage, urlString);

    recipeMarkdown = await getRecipeMarkdown(recipePage);
  } finally {
    await recipePage.close();
  }

  const openAiRes = await responses.parse({
    instructions:
      'Parse the given recipe into a structured recipe object. Estimate nutrition info if not provided.',
    input: recipeMarkdown,
    model: 'gpt-6-luna',
    text: {
      format: zodTextFormat(llmRecipeSchema, 'recipe'),
    },
  });

  const { prepTime, cookTime, totalTime, ...llmRecipe } = llmRecipeSchema.parse(
    openAiRes.output_parsed,
  );

  llmRecipe.ingredientGroups.forEach((ig) => {
    ig.ingredients.forEach((i) => {
      if (i.unit === '' || i.unit === 'null') {
        i.unit = null;
      } else if (typeof i.unit === 'string') {
        i.unit = i.unit.toLowerCase();
      }

      if (i.notes === '' || i.notes === 'null') {
        i.notes = null;
      }
    });
  });

  const parsedRecipe = {
    ...llmRecipe,
    prepTimeSeconds: minutesToSeconds(prepTime),
    cookTimeSeconds: minutesToSeconds(cookTime),
    totalTimeSeconds: minutesToSeconds(totalTime),
    servings: llmRecipe.servings === null ? null : Math.round(llmRecipe.servings),
  };

  return { parsedRecipe, websitePage };
}

/** Recipe durations are whole seconds. */
function minutesToSeconds(minutes: number | null) {
  return minutes === null ? null : Math.round(minutes * 60);
}

const llmRecipeSchema = z
  .object({
    name: z.string(),
    description: z.string().nullable().describe('Short, friendly description of the recipe'),
    prepTime: z.number().nullable().describe('Prep time in minutes'),
    cookTime: z.number().nullable().describe('Cook time in minutes'),
    totalTime: z.number().nullable().describe('Total time in minutes'),
    servings: z.number().nullable(),
    ingredientGroups: z.array(
      z
        .object({
          name: z.string(),
          ingredients: z.array(
            z
              .object({
                name: z.string(),
                unit: z.string().nullable(),
                quantity: z.number().nullable(),
                notes: z
                  .string()
                  .nullable()
                  .describe(
                    'Optional notes about the ingredient. Don\'t prefix with "Note: " or similar.',
                  ),
              })
              .strict(),
          ),
        })
        .strict(),
    ),
    instructionGroups: z.array(
      z
        .object({
          name: z.string(),
          instructions: z.array(z.string()),
        })
        .strict(),
    ),
    nutrition: z
      .object({
        calories: z.number().nullable(),
        totalFatG: z.number().nullable(),
        unsaturatedFatG: z.number().nullable(),
        saturatedFatG: z.number().nullable(),
        transFatG: z.number().nullable(),
        carbsG: z.number().nullable(),
        proteinG: z.number().nullable(),
        fiberG: z.number().nullable(),
        sugarG: z.number().nullable(),
        sodiumMg: z.number().nullable(),
        ironMg: z.number().nullable(),
        calciumMg: z.number().nullable(),
        potassiumMg: z.number().nullable(),
        cholesterolMg: z.number().nullable(),
      })
      .strict()
      .nullable(),
  })
  .strict();
