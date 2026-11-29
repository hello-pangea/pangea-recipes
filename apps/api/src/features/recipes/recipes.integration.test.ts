import { prisma } from '@repo/database';
import { afterAll, beforeEach, expect, test } from 'vitest';
import { createTestRecipe, createTestUser, resetTestDatabase } from '#/test/database.ts';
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

  expect(response.statusCode).toBe(200);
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
  await expect(prisma.recipe.count({ where: { id: recipe.id } })).resolves.toBe(1);
});

test('lets the owner delete their recipe', async () => {
  const owner = await createTestUser('owner');
  const recipe = await createTestRecipe(owner.id);
  const session = await signIn(app, owner.email);

  const response = await app.inject(
    session.withCookies({ method: 'DELETE', url: `/recipes/${recipe.id}` }),
  );

  expect(response.statusCode).toBe(200);
  await expect(prisma.recipe.count({ where: { id: recipe.id } })).resolves.toBe(0);
});
