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
