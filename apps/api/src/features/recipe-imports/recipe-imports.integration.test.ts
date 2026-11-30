import { prisma } from '@repo/database';
import { afterAll, beforeEach, expect, test } from 'vitest';
import { createTestUser, resetTestDatabase } from '#/test/database.ts';
import { createTestApp, signIn } from '#/test/test-app.ts';

const app = await createTestApp();

beforeEach(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

test("lists only the signed-in user's imports", async () => {
  const user = await createTestUser('cook');
  const other = await createTestUser('other');
  await prisma.recipeImport.createMany({
    data: [
      { userId: user.id, url: 'https://example.com/mine', status: 'complete' },
      { userId: other.id, url: 'https://example.com/theirs', status: 'complete' },
    ],
  });
  const session = await signIn(app, user.email);

  const response = await app.inject(
    session.withCookies({ method: 'GET', url: `/recipe-imports?userId=${user.id}` }),
  );

  expect(
    response.json<{ recipeImports: { url: string }[] }>().recipeImports.map((item) => item.url),
  ).toStrictEqual(['https://example.com/mine']);
});

test("forbids listing another user's imports", async () => {
  const user = await createTestUser('cook');
  const other = await createTestUser('other');
  const session = await signIn(app, user.email);

  const response = await app.inject(
    session.withCookies({ method: 'GET', url: `/recipe-imports?userId=${other.id}` }),
  );

  expect(response.statusCode).toBe(403);
});

test('lists the recipe an import created, and keeps the import once that recipe is deleted', async () => {
  const user = await createTestUser('cook');
  const recipe = await prisma.recipe.create({ data: { userId: user.id, name: 'Soup' } });
  await prisma.recipeImport.create({
    data: {
      userId: user.id,
      url: 'https://example.com/soup',
      status: 'complete',
      recipeId: recipe.id,
    },
  });
  const session = await signIn(app, user.email);
  const list = () =>
    app.inject(session.withCookies({ method: 'GET', url: `/recipe-imports?userId=${user.id}` }));

  expect(
    (await list()).json<{ recipeImports: { recipeId: string | null }[] }>().recipeImports,
  ).toMatchObject([{ recipeId: recipe.id }]);

  await prisma.recipe.delete({ where: { id: recipe.id } });

  expect(
    (await list()).json<{ recipeImports: { recipeId: string | null }[] }>().recipeImports,
  ).toMatchObject([{ recipeId: null }]);
});
