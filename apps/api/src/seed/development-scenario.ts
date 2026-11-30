import type { prisma } from '@repo/database';
import {
  developmentInviteeEmail,
  developmentPersonas,
  developmentSeedPassword,
} from '@repo/features/dev';
import { createRecipe } from '#/features/recipes/create-recipe.ts';
import { canonicalIngredients } from './canonical-ingredients.ts';
import { createSeedUser } from './seed-builders.ts';
import { seedRecipes, type SeedRecipe } from './seed-recipes.ts';

type Database = typeof prisma;

export const sharedBookName = 'Weeknight Dinners';
export const privateBookName = 'Weekend Baking';

async function createSeedRecipes(
  database: Database,
  userId: string,
  recipes: readonly SeedRecipe[],
) {
  const created = [];
  const clock = { now: () => new Date() };

  for (const input of recipes) {
    const result = await createRecipe({ clock, database }, { input, userId });
    if (result.kind !== 'created')
      throw new Error(`Seed recipe "${input.name}" failed: ${result.kind}`);
    created.push(result.recipe);
  }

  return created;
}

/**
 * Deterministic development data. Run it only against an empty database: the
 * development seed script truncates every table first.
 */
export async function seedDevelopmentScenario(database: Database) {
  await database.canonicalIngredient.createMany({ data: canonicalIngredients });

  const avery = await createSeedUser(database, {
    ...developmentPersonas.avery,
    password: developmentSeedPassword,
  });
  const blake = await createSeedUser(database, {
    ...developmentPersonas.blake,
    password: developmentSeedPassword,
  });
  const casey = await createSeedUser(database, {
    ...developmentPersonas.casey,
    password: developmentSeedPassword,
  });
  await createSeedUser(database, {
    ...developmentPersonas.dana,
    password: developmentSeedPassword,
  });

  const averyRecipes = await createSeedRecipes(database, avery.id, seedRecipes.avery);
  const blakeRecipes = await createSeedRecipes(database, blake.id, seedRecipes.blake);

  const [soup, stirFry, macAndCheese, bread, coffeeCake] = averyRecipes;

  const sharedBook = await database.recipeBook.create({
    data: {
      name: sharedBookName,
      description: 'Quick dinners the whole household cooks from.',
      visibility: 'public',
      members: {
        create: [
          { userId: avery.id, role: 'owner' },
          { userId: blake.id, role: 'editor' },
          { userId: casey.id, role: 'viewer' },
        ],
      },
      recipes: {
        create: [soup, stirFry, macAndCheese, ...blakeRecipes]
          .filter((recipe) => recipe !== undefined)
          .map((recipe) => ({ recipeId: recipe.id })),
      },
      invites: {
        create: {
          inviteeEmail: developmentInviteeEmail,
          invitedByUserId: avery.id,
          role: 'viewer',
        },
      },
    },
  });

  const privateBook = await database.recipeBook.create({
    data: {
      name: privateBookName,
      description: 'Breads and cakes for slow weekends.',
      visibility: 'private',
      members: { create: { userId: avery.id, role: 'owner' } },
      recipes: {
        create: [bread, coffeeCake]
          .filter((recipe) => recipe !== undefined)
          .map((recipe) => ({ recipeId: recipe.id })),
      },
      requests: { create: { userId: casey.id } },
    },
  });

  return {
    recipeCount: averyRecipes.length + blakeRecipes.length,
    bookIds: { shared: sharedBook.id, private: privateBook.id },
  };
}
