import { prisma } from '@repo/database';
import { developmentPersonas, developmentSeedPassword } from '@repo/features/dev';
import { afterAll, expect, test } from 'vitest';
import { createTestApp } from '#/test/test-app.ts';
import {
  privateBookName,
  seedDevelopmentScenario,
  sharedBookName,
} from './development-scenario.ts';

const app = await createTestApp();
await seedDevelopmentScenario(prisma);

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

test.for(Object.values(developmentPersonas))(
  'lets $email sign in with the seed password',
  async ({ email }) => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/sign-in/email',
      headers: { origin: 'http://localhost:3000' },
      payload: { email, password: developmentSeedPassword },
    });

    expect(response.statusCode).toBe(200);
  },
);

test('gives each shared-book member the documented role', async () => {
  const members = await prisma.recipeBookMember.findMany({
    where: { recipeBook: { name: sharedBookName } },
    select: { role: true, user: { select: { email: true } } },
    orderBy: { user: { email: 'asc' } },
  });

  expect(members.map(({ role, user }) => [user.email, role])).toStrictEqual([
    [developmentPersonas.avery.email, 'owner'],
    [developmentPersonas.blake.email, 'editor'],
    [developmentPersonas.casey.email, 'viewer'],
  ]);
});

test('leaves Casey with a pending request to join the private book', async () => {
  const request = await prisma.recipeBookRequest.findFirstOrThrow({
    where: { recipeBook: { name: privateBookName } },
    select: { acceptedAt: true, declinedAt: true, user: { select: { email: true } } },
  });

  expect(request).toStrictEqual({
    acceptedAt: null,
    declinedAt: null,
    user: { email: developmentPersonas.casey.email },
  });
});

test('leaves the zero-state persona without recipes or books', async () => {
  const email = developmentPersonas.dana.email;
  const [recipes, recipeBooks] = await Promise.all([
    prisma.recipe.count({ where: { user: { email } } }),
    prisma.recipeBookMember.count({ where: { user: { email } } }),
  ]);

  expect({ recipes, recipeBooks }).toStrictEqual({ recipes: 0, recipeBooks: 0 });
});
