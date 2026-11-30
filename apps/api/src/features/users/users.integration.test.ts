import { prisma } from '@repo/database';
import { afterAll, beforeEach, expect, test } from 'vitest';
import { createTestRecipeBook, createTestUser, resetTestDatabase } from '#/test/database.ts';
import { createTestApp, signIn } from '#/test/test-app.ts';

const app = await createTestApp();

beforeEach(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

test('reports no signed-in user without a session', async () => {
  const response = await app.inject({ method: 'GET', url: '/users/signed-in-user' });

  expect(response.statusCode).toBe(200);
  expect(response.json()).toStrictEqual({ user: null });
});

test('returns the signed-in user', async () => {
  const user = await createTestUser('avery');
  const session = await signIn(app, user.email);

  const response = await app.inject(
    session.withCookies({ method: 'GET', url: '/users/signed-in-user' }),
  );

  expect(response.json<{ user: { id: string } }>().user.id).toBe(user.id);
});

test('rejects updating a user without a session', async () => {
  const user = await createTestUser('avery');

  const response = await app.inject({
    method: 'PATCH',
    url: `/users/${user.id}`,
    payload: { name: 'Mallory' },
  });

  expect(response.statusCode).toBe(401);
});

test.for(['GET', 'PATCH'] as const)('forbids %s on another user', async (method) => {
  const avery = await createTestUser('avery');
  const intruder = await createTestUser('intruder');
  const session = await signIn(app, intruder.email);

  const response = await app.inject(
    session.withCookies({
      method,
      url: `/users/${avery.id}`,
      ...(method === 'PATCH' && { payload: { name: 'Mallory' } }),
    }),
  );

  expect(response.statusCode).toBe(403);
  expect(response.json<{ code: string }>().code).toBe('FORBIDDEN');
  await expect(
    prisma.user.findUniqueOrThrow({ where: { id: avery.id }, select: { name: true } }),
  ).resolves.toStrictEqual({ name: avery.name });
});

test('updates only the fields the caller sends', async () => {
  const user = await createTestUser('avery');
  const session = await signIn(app, user.email);

  const response = await app.inject(
    session.withCookies({
      method: 'PATCH',
      url: `/users/${user.id}`,
      payload: { accentColor: 'rose' },
    }),
  );

  expect(response.statusCode).toBe(200);
  await expect(
    prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { name: true, accentColor: true },
    }),
  ).resolves.toStrictEqual({ name: user.name, accentColor: 'rose' });
});

test('deleting a user removes what they own and keeps what they shared', async () => {
  const user = await createTestUser('leaving');
  const other = await createTestUser('staying');
  const book = await createTestRecipeBook(other.id, {
    members: [{ userId: user.id, role: 'editor' }],
  });
  const recipe = await prisma.recipe.create({
    data: {
      userId: user.id,
      name: 'Soup',
      tags: { create: { tag: { create: { userId: user.id, name: 'soup' } } } },
    },
  });
  await prisma.recipeImport.create({
    data: { userId: user.id, url: 'https://example.com', recipeId: recipe.id },
  });
  const image = await prisma.image.create({
    data: { key: 'images/transformed/x', userId: user.id },
  });
  await prisma.recipeBookInvite.create({
    data: {
      inviteeEmail: 'new@example.com',
      recipeBookId: book.id,
      invitedByUserId: user.id,
      role: 'viewer',
    },
  });

  await prisma.user.delete({ where: { id: user.id } });

  await expect(prisma.recipe.count()).resolves.toBe(0);
  await expect(prisma.tag.count()).resolves.toBe(0);
  await expect(prisma.recipeImport.count()).resolves.toBe(0);
  await expect(prisma.recipeBookMember.count({ where: { recipeBookId: book.id } })).resolves.toBe(
    1,
  );
  await expect(
    prisma.image.findUniqueOrThrow({ where: { id: image.id }, select: { userId: true } }),
  ).resolves.toStrictEqual({ userId: null });
  await expect(
    prisma.recipeBookInvite.findFirstOrThrow({ select: { invitedByUserId: true } }),
  ).resolves.toStrictEqual({ invitedByUserId: null });
});
