import type { prisma } from '@repo/database';
import {
  developmentInviteeEmail,
  developmentPersonas,
  developmentSeedPassword,
  type DevelopmentPersona,
} from '@repo/features/dev';
import { hashPassword } from 'better-auth/crypto';
import { createRecipe } from '#/features/recipes/recipeRepo.ts';
import { canonicalIngredients } from './canonical-ingredients.ts';
import { seedRecipes, type SeedRecipe } from './seed-recipes.ts';

type Database = typeof prisma;

export const sharedBookName = 'Weeknight Dinners';
export const privateBookName = 'Weekend Baking';

/**
 * Creates a verified user with a password credential, matching what email sign-up
 * leaves behind, so the persona can sign in at once.
 */
async function createSeedUser(database: Database, persona: DevelopmentPersona) {
  const user = await database.user.create({
    data: { name: persona.name, email: persona.email, emailVerified: true },
  });

  await database.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: 'credential',
      password: await hashPassword(developmentSeedPassword),
    },
  });

  return user;
}

async function createSeedRecipes(userId: string, recipes: readonly SeedRecipe[]) {
  const created = [];

  for (const recipe of recipes) {
    created.push(await createRecipe({ ...recipe, userId }));
  }

  return created;
}

/**
 * Deterministic development data. Run it only against an empty database: the
 * development seed script truncates every table first.
 */
export async function seedDevelopmentScenario(database: Database) {
  await database.canonicalIngredient.createMany({ data: canonicalIngredients });

  const avery = await createSeedUser(database, developmentPersonas.avery);
  const blake = await createSeedUser(database, developmentPersonas.blake);
  const casey = await createSeedUser(database, developmentPersonas.casey);
  await createSeedUser(database, developmentPersonas.dana);

  const averyRecipes = await createSeedRecipes(avery.id, seedRecipes.avery);
  const blakeRecipes = await createSeedRecipes(blake.id, seedRecipes.blake);

  const [soup, stirFry, macAndCheese, bread, coffeeCake] = averyRecipes;

  const sharedBook = await database.recipeBook.create({
    data: {
      name: sharedBookName,
      description: 'Quick dinners the whole household cooks from.',
      access: 'public',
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
      access: 'private',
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
