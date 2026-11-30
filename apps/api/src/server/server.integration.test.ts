import { prisma } from '@repo/database';
import { afterAll, expect, test } from 'vitest';
import { createTestApp } from '#/test/test-app.ts';

const app = await createTestApp();

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

const problemEnvelope = (code: string) => ({
  code,
  message: expect.any(String) as unknown,
  requestId: expect.any(String) as unknown,
});

test('answers a missing session with the unauthorized problem', async () => {
  const response = await app.inject({
    method: 'POST',
    url: '/recipes',
    payload: { name: 'Soup', ingredientGroups: [], instructionGroups: [] },
  });

  expect(response.statusCode).toBe(401);
  expect(response.json()).toStrictEqual(problemEnvelope('UNAUTHORIZED'));
});

test('answers schema validation failures with the invalid-request problem', async () => {
  const response = await app.inject({ method: 'GET', url: '/recipes/not-a-uuid' });

  expect(response.statusCode).toBe(400);
  expect(response.json()).toStrictEqual(problemEnvelope('INVALID_REQUEST'));
});

test('answers unknown routes with the not-found problem', async () => {
  const response = await app.inject({ method: 'GET', url: '/no-such-route' });

  expect(response.statusCode).toBe(404);
  expect(response.json()).toStrictEqual(problemEnvelope('NOT_FOUND'));
});

test('reports health', async () => {
  const response = await app.inject({ method: 'GET', url: '/health' });

  expect(response.json()).toStrictEqual({ status: 'ok' });
});
