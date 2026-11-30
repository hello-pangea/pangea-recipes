import { prisma } from '@repo/database';
import { afterAll, beforeEach, expect, test } from 'vitest';
import { createTestUser, resetTestDatabase } from '#/test/database.ts';
import { createTestApp } from '#/test/test-app.ts';

const app = await createTestApp();

beforeEach(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

test('serves only public profile fields without a session', async () => {
  const user = await createTestUser('avery');

  const response = await app.inject({ method: 'GET', url: `/profiles/${user.id}` });

  expect(response.statusCode).toBe(200);
  expect(response.json()).toStrictEqual({
    profile: { id: user.id, name: user.name, image: null },
  });
});

test('answers an unknown profile with its problem', async () => {
  const response = await app.inject({
    method: 'GET',
    url: '/profiles/2f3b8f5e-8a71-4d5c-9c1e-3b9d7a6e2f10',
  });

  expect(response.statusCode).toBe(404);
  expect(response.json<{ code: string }>().code).toBe('PROFILE_NOT_FOUND');
});
