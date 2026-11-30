import { prisma } from '@repo/database';
import { afterAll, beforeEach, expect, test } from 'vitest';
import {
  createTestRecipe,
  createTestRecipeBook,
  createTestUser,
  resetTestDatabase,
} from '#/test/database.ts';
import { createTestApp, signIn } from '#/test/test-app.ts';

const app = await createTestApp();

beforeEach(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

test('rejects creating a recipe without a session', async () => {
  const response = await app.inject({
    method: 'POST',
    url: '/recipes',
    payload: { name: 'Soup', ingredientGroups: [], instructionGroups: [] },
  });

  expect(response.statusCode).toBe(401);
});

test('creates a recipe owned by the signed-in user', async () => {
  const user = await createTestUser('owner');
  const session = await signIn(app, user.email);

  const response = await app.inject(
    session.withCookies({
      method: 'POST',
      url: '/recipes',
      payload: {
        name: 'Soup',
        ingredientGroups: [{ ingredients: [{ name: 'carrot', quantity: 2 }] }],
        instructionGroups: [{ instructions: [{ text: 'Simmer.' }] }],
      },
    }),
  );

  expect(response.statusCode).toBe(201);
  const recipe = await prisma.recipe.findFirstOrThrow({ select: { userId: true, name: true } });
  expect(recipe).toStrictEqual({ userId: user.id, name: 'Soup' });
});

test('does not let another user delete a recipe', async () => {
  const owner = await createTestUser('owner');
  const intruder = await createTestUser('intruder');
  const recipe = await createTestRecipe(owner.id);
  const session = await signIn(app, intruder.email);

  const response = await app.inject(
    session.withCookies({ method: 'DELETE', url: `/recipes/${recipe.id}` }),
  );

  expect(response.statusCode).toBe(403);
  expect(response.json<{ code: string }>().code).toBe('RECIPE_OWNER_REQUIRED');
  await expect(prisma.recipe.count({ where: { id: recipe.id } })).resolves.toBe(1);
});

test("lists only the signed-in user's recipes without filters", async () => {
  const owner = await createTestUser('owner');
  const other = await createTestUser('other');
  const mine = await createTestRecipe(owner.id, 'Mine');
  await createTestRecipe(other.id, 'Theirs');
  const session = await signIn(app, owner.email);

  const response = await app.inject(session.withCookies({ method: 'GET', url: '/recipes' }));

  expect(response.json<{ recipes: { id: string }[] }>().recipes.map((r) => r.id)).toStrictEqual([
    mine.id,
  ]);
});

test('hides the recipes of a private book from non-members', async () => {
  const owner = await createTestUser('owner');
  const outsider = await createTestUser('outsider');
  const book = await createTestRecipeBook(owner.id, { access: 'private' });
  const recipe = await createTestRecipe(owner.id);
  await prisma.recipesOnRecipeBooks.create({
    data: { recipeBookId: book.id, recipeId: recipe.id },
  });
  const session = await signIn(app, outsider.email);

  const response = await app.inject(
    session.withCookies({ method: 'GET', url: `/recipes?recipeBookId=${book.id}` }),
  );

  expect(response.statusCode).toBe(404);
  expect(response.json<{ code: string }>().code).toBe('RECIPE_BOOK_NOT_FOUND');
});

test('keeps favorite and try-later flags when an edit does not mention them', async () => {
  const owner = await createTestUser('owner');
  const recipe = await createTestRecipe(owner.id);
  const favoritedAt = new Date('2026-01-01T00:00:00.000Z');
  await prisma.recipe.update({ where: { id: recipe.id }, data: { favoritedAt } });
  const session = await signIn(app, owner.email);

  const response = await app.inject(
    session.withCookies({
      method: 'PATCH',
      url: `/recipes/${recipe.id}`,
      payload: { name: 'New' },
    }),
  );

  expect(response.statusCode).toBe(200);
  await expect(
    prisma.recipe.findUniqueOrThrow({
      where: { id: recipe.id },
      select: { name: true, favoritedAt: true },
    }),
  ).resolves.toStrictEqual({ name: 'New', favoritedAt });
});

test('answers an unknown recipe with its problem', async () => {
  const response = await app.inject({
    method: 'GET',
    url: '/recipes/2f3b8f5e-8a71-4d5c-9c1e-3b9d7a6e2f10',
  });

  expect(response.statusCode).toBe(404);
  expect(response.json<{ code: string }>().code).toBe('RECIPE_NOT_FOUND');
});

test('lets the owner delete their recipe', async () => {
  const owner = await createTestUser('owner');
  const recipe = await createTestRecipe(owner.id);
  const session = await signIn(app, owner.email);

  const response = await app.inject(
    session.withCookies({ method: 'DELETE', url: `/recipes/${recipe.id}` }),
  );

  expect(response.statusCode).toBe(204);
  await expect(prisma.recipe.count({ where: { id: recipe.id } })).resolves.toBe(0);
});
