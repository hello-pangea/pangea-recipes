import { prisma } from '@repo/database';
import { afterAll, beforeEach, expect, test } from 'vitest';
import {
  createTestAdmin,
  createTestRecipe,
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

const unknownId = '2f3b8f5e-8a71-4d5c-9c1e-3b9d7a6e2f10';

test('rejects listing without a session', async () => {
  const response = await app.inject({ method: 'GET', url: '/canonical-ingredients' });

  expect(response.statusCode).toBe(401);
});

test('forbids non-admins from creating', async () => {
  const user = await createTestUser('cook');
  const session = await signIn(app, user.email);

  const response = await app.inject(
    session.withCookies({
      method: 'POST',
      url: '/canonical-ingredients',
      payload: { name: 'carrot' },
    }),
  );

  expect(response.statusCode).toBe(403);
  await expect(prisma.canonicalIngredient.count()).resolves.toBe(0);
});

test('lets an admin create one with aliases', async () => {
  const admin = await createTestAdmin('admin');
  const session = await signIn(app, admin.email);

  const response = await app.inject(
    session.withCookies({
      method: 'POST',
      url: '/canonical-ingredients',
      payload: { name: 'scallion', aliases: ['green onion'] },
    }),
  );

  expect(response.statusCode).toBe(201);
  expect(response.json<{ canonicalIngredient: { aliases: string[] } }>()).toMatchObject({
    canonicalIngredient: { name: 'scallion', aliases: ['green onion'] },
  });
});

test('answers a duplicate name with its problem', async () => {
  const admin = await createTestAdmin('admin');
  await prisma.canonicalIngredient.create({ data: { name: 'carrot' } });
  const session = await signIn(app, admin.email);

  const response = await app.inject(
    session.withCookies({
      method: 'POST',
      url: '/canonical-ingredients',
      payload: { name: 'carrot' },
    }),
  );

  expect(response.statusCode).toBe(409);
  expect(response.json<{ code: string }>().code).toBe('CANONICAL_INGREDIENT_NAME_TAKEN');
});

test('deletes one with aliases and unlinks the ingredients that used it', async () => {
  const admin = await createTestAdmin('admin');
  const canonicalIngredient = await prisma.canonicalIngredient.create({
    data: { name: 'scallion', aliases: { create: { name: 'green onion' } } },
  });
  const recipe = await createTestRecipe(admin.id);
  const group = await prisma.ingredientGroup.create({ data: { recipeId: recipe.id, position: 0 } });
  const ingredient = await prisma.ingredient.create({
    data: {
      ingredientGroupId: group.id,
      name: 'scallions',
      position: 0,
      canonicalIngredientId: canonicalIngredient.id,
    },
  });
  const session = await signIn(app, admin.email);

  const response = await app.inject(
    session.withCookies({
      method: 'DELETE',
      url: `/canonical-ingredients/${canonicalIngredient.id}`,
    }),
  );

  expect(response.statusCode).toBe(204);
  await expect(
    prisma.ingredient.findUniqueOrThrow({
      where: { id: ingredient.id },
      select: { name: true, canonicalIngredientId: true },
    }),
  ).resolves.toStrictEqual({ name: 'scallions', canonicalIngredientId: null });
});

test.for(['GET', 'PATCH', 'DELETE'] as const)(
  'answers %s on an unknown id with its problem',
  async (method) => {
    const admin = await createTestAdmin('admin');
    const session = await signIn(app, admin.email);

    const response = await app.inject(
      session.withCookies({
        method,
        url: `/canonical-ingredients/${unknownId}`,
        ...(method === 'PATCH' && { payload: { name: 'parsnip' } }),
      }),
    );

    expect(response.statusCode).toBe(404);
    expect(response.json<{ code: string }>().code).toBe('CANONICAL_INGREDIENT_NOT_FOUND');
  },
);
