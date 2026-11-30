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

async function pendingRequest() {
  const owner = await createTestUser('owner');
  const requester = await createTestUser('requester');
  const book = await createTestRecipeBook(owner.id, { access: 'private' });
  const request = await prisma.recipeBookRequest.create({
    data: { recipeBookId: book.id, userId: requester.id },
  });
  return { owner, requester, book, request };
}

test('rejects accepting a request without a session', async () => {
  const { request } = await pendingRequest();

  const response = await app.inject({
    method: 'POST',
    url: `/recipe-book-requests/${request.id}/accept`,
    payload: { role: 'owner' },
  });

  expect(response.statusCode).toBe(401);
});

test('does not let requesters accept their own request', async () => {
  const { requester, book, request } = await pendingRequest();
  const session = await signIn(app, requester.email);

  const response = await app.inject(
    session.withCookies({
      method: 'POST',
      url: `/recipe-book-requests/${request.id}/accept`,
      payload: { role: 'owner' },
    }),
  );

  expect(response.statusCode).toBe(404);
  await expect(
    prisma.recipeBookMember.count({ where: { recipeBookId: book.id, userId: requester.id } }),
  ).resolves.toBe(0);
});

test('lets an owner accept a request with a role', async () => {
  const { owner, requester, book, request } = await pendingRequest();
  const session = await signIn(app, owner.email);

  const response = await app.inject(
    session.withCookies({
      method: 'POST',
      url: `/recipe-book-requests/${request.id}/accept`,
      payload: { role: 'viewer' },
    }),
  );

  expect(response.statusCode).toBe(204);
  await expect(
    prisma.recipeBookMember.findUniqueOrThrow({
      where: { userId_recipeBookId: { userId: requester.id, recipeBookId: book.id } },
      select: { role: true },
    }),
  ).resolves.toStrictEqual({ role: 'viewer' });
});

test('answers a repeated request with its problem', async () => {
  const { requester, book } = await pendingRequest();
  const session = await signIn(app, requester.email);

  const response = await app.inject(
    session.withCookies({
      method: 'POST',
      url: '/recipe-book-requests',
      payload: { recipeBookId: book.id },
    }),
  );

  expect(response.statusCode).toBe(409);
  expect(response.json<{ code: string }>().code).toBe('RECIPE_BOOK_ALREADY_REQUESTED');
});
