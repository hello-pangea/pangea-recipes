import { prisma, type RecipeBookRole, type RecipeBookVisibility } from '@repo/database';
import type { FastifyInstance, LightMyRequestResponse } from 'fastify';
import { afterAll, beforeEach, describe, expect, test } from 'vitest';
import {
  createTestRecipe,
  createTestRecipeBook,
  createTestUser,
  resetTestDatabase,
} from '#/test/database.ts';
import { createTestApp, signIn } from '#/test/test-app.ts';

const app: FastifyInstance = await createTestApp();

beforeEach(async () => {
  await resetTestDatabase();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

/** A book owned by `owner`, plus a member with `role` who is signed in. */
async function bookWithMember(
  role: RecipeBookRole | null,
  visibility: RecipeBookVisibility = 'private',
) {
  const owner = await createTestUser('owner');
  const actor = await createTestUser('actor');
  const book = await createTestRecipeBook(owner.id, {
    visibility,
    members: role ? [{ userId: actor.id, role }] : [],
  });
  return { owner, actor, book, session: await signIn(app, actor.email) };
}

function problemCode(response: LightMyRequestResponse) {
  return response.json<{ code: string }>().code;
}

describe('reading', () => {
  test('hides a private book from non-members as if it did not exist', async () => {
    const { book, session } = await bookWithMember(null);

    const response = await app.inject(
      session.withCookies({ method: 'GET', url: `/recipe-books/${book.id}` }),
    );

    expect(response.statusCode).toBe(404);
    expect(problemCode(response)).toBe('RECIPE_BOOK_NOT_FOUND');
  });

  test('shows a public book to non-members without invites or requests', async () => {
    const { owner, book, session } = await bookWithMember(null, 'public');
    await prisma.recipeBookInvite.create({
      data: {
        recipeBookId: book.id,
        inviteeEmail: 'secret@example.com',
        invitedByUserId: owner.id,
        role: 'viewer',
      },
    });

    const response = await app.inject(
      session.withCookies({ method: 'GET', url: `/recipe-books/${book.id}` }),
    );

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ recipeBook: { invites: [], requests: [] } });
  });
});

describe('changing a book', () => {
  test('rejects updates without a session', async () => {
    const owner = await createTestUser('owner');
    const book = await createTestRecipeBook(owner.id);

    const response = await app.inject({
      method: 'PATCH',
      url: `/recipe-books/${book.id}`,
      payload: { name: 'Hijacked' },
    });

    expect(response.statusCode).toBe(401);
  });

  test('forbids viewers from renaming the book', async () => {
    const { book, session } = await bookWithMember('viewer');

    const response = await app.inject(
      session.withCookies({
        method: 'PATCH',
        url: `/recipe-books/${book.id}`,
        payload: { name: 'Renamed' },
      }),
    );

    expect(response.statusCode).toBe(403);
    expect(problemCode(response)).toBe('RECIPE_BOOK_EDITOR_REQUIRED');
  });

  test('lets editors rename the book but not delete it', async () => {
    const { book, session } = await bookWithMember('editor');

    const renamed = await app.inject(
      session.withCookies({
        method: 'PATCH',
        url: `/recipe-books/${book.id}`,
        payload: { name: 'Renamed' },
      }),
    );
    const deleted = await app.inject(
      session.withCookies({ method: 'DELETE', url: `/recipe-books/${book.id}` }),
    );

    expect(renamed.statusCode).toBe(200);
    expect(deleted.statusCode).toBe(403);
    expect(problemCode(deleted)).toBe('RECIPE_BOOK_OWNER_REQUIRED');
  });

  test('forbids non-members from adding recipes to a public book', async () => {
    const { actor, book, session } = await bookWithMember(null, 'public');
    const recipe = await createTestRecipe(actor.id);

    const response = await app.inject(
      session.withCookies({
        method: 'POST',
        url: `/recipe-books/${book.id}/recipes`,
        payload: { recipeId: recipe.id },
      }),
    );

    expect(response.statusCode).toBe(403);
    await expect(prisma.recipeBookRecipe.count()).resolves.toBe(0);
  });

  test('answers a recipe that is already in the book with its problem', async () => {
    const { actor, book, session } = await bookWithMember('editor');
    const recipe = await createTestRecipe(actor.id);
    await prisma.recipeBookRecipe.create({
      data: { recipeBookId: book.id, recipeId: recipe.id },
    });

    const response = await app.inject(
      session.withCookies({
        method: 'POST',
        url: `/recipe-books/${book.id}/recipes`,
        payload: { recipeId: recipe.id },
      }),
    );

    expect(response.statusCode).toBe(409);
    expect(problemCode(response)).toBe('RECIPE_ALREADY_IN_RECIPE_BOOK');
  });
});

describe('membership', () => {
  test('forbids non-members from adding themselves to a public book', async () => {
    const { actor, book, session } = await bookWithMember(null, 'public');

    const response = await app.inject(
      session.withCookies({
        method: 'POST',
        url: `/recipe-books/${book.id}/members`,
        payload: { userIds: [actor.id], role: 'owner' },
      }),
    );

    expect(response.statusCode).toBe(403);
    await expect(
      prisma.recipeBookMember.count({ where: { recipeBookId: book.id, userId: actor.id } }),
    ).resolves.toBe(0);
  });

  test('forbids editors from granting owner', async () => {
    const { book, session } = await bookWithMember('editor');

    const response = await app.inject(
      session.withCookies({
        method: 'POST',
        url: `/recipe-books/${book.id}/members`,
        payload: { emails: ['new@example.com'], role: 'owner' },
      }),
    );

    expect(response.statusCode).toBe(403);
    expect(problemCode(response)).toBe('RECIPE_BOOK_OWNER_REQUIRED');
  });

  test('lets editors invite viewers by email', async () => {
    const { book, session } = await bookWithMember('editor');

    const response = await app.inject(
      session.withCookies({
        method: 'POST',
        url: `/recipe-books/${book.id}/members`,
        payload: { emails: ['New@Example.com'], role: 'viewer' },
      }),
    );

    expect(response.statusCode).toBe(204);
    await expect(
      prisma.recipeBookInvite.findMany({ select: { inviteeEmail: true, role: true } }),
    ).resolves.toStrictEqual([{ inviteeEmail: 'new@example.com', role: 'viewer' }]);
  });

  test('forbids editors from removing an owner', async () => {
    const { owner, book, session } = await bookWithMember('editor');

    const response = await app.inject(
      session.withCookies({
        method: 'DELETE',
        url: `/recipe-books/${book.id}/members/${owner.id}`,
      }),
    );

    expect(response.statusCode).toBe(403);
    expect(problemCode(response)).toBe('RECIPE_BOOK_OWNER_REQUIRED');
  });

  test('lets a viewer leave', async () => {
    const { actor, book, session } = await bookWithMember('viewer');

    const response = await app.inject(
      session.withCookies({
        method: 'DELETE',
        url: `/recipe-books/${book.id}/members/${actor.id}`,
      }),
    );

    expect(response.statusCode).toBe(204);
    await expect(
      prisma.recipeBookMember.count({ where: { recipeBookId: book.id, userId: actor.id } }),
    ).resolves.toBe(0);
  });
});
