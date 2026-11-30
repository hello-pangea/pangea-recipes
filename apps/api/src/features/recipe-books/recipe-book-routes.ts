import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { apiProblems } from '@repo/features/contracts';
import {
  addRecipeToRecipeBookContract,
  createRecipeBookContract,
  deleteRecipeBookContract,
  deleteRecipeBookInviteContract,
  deleteRecipeBookMemberContract,
  getRecipeBookContract,
  inviteMembersToRecipeBookContract,
  listRecipeBooksContract,
  recipeBookProblems,
  removeRecipeFromRecipeBookContract,
  updateRecipeBookContract,
} from '@repo/features/recipe-books/contracts';
import { requireUserId, verifySession } from '#/features/auth/verify-session.ts';
import { apiProblem } from '#/lib/api-error.ts';
import { addRecipeToRecipeBook } from './add-recipe-to-recipe-book.ts';
import { authorizeRecipeBook } from './authorize-recipe-book.ts';
import { createRecipeBook } from './create-recipe-book.ts';
import { deleteRecipeBookInvite } from './delete-recipe-book-invite.ts';
import { deleteRecipeBookMember } from './delete-recipe-book-member.ts';
import { deleteRecipeBook } from './delete-recipe-book.ts';
import { findRecipeBook } from './find-recipe-book.ts';
import { inviteMembersToRecipeBook } from './invite-members-to-recipe-book.ts';
import { listRecipeBooks } from './list-recipe-books.ts';
import { recipeBookAccessProblem } from './recipe-book-problem.ts';
import { serializeRecipeBook } from './recipe-book-projection.ts';
import { removeRecipeFromRecipeBook } from './remove-recipe-from-recipe-book.ts';
import { updateRecipeBook } from './update-recipe-book.ts';

const routeTag = 'Recipe books';

// oxlint-disable-next-line typescript/require-await
export const recipeBookRoutes: FastifyPluginAsyncZod = async function (fastify) {
  const services = fastify.services;
  const authenticated = { preHandler: fastify.auth([verifySession]) };

  fastify.post(
    '',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'Create a recipe book', ...createRecipeBookContract },
    },
    async (request, reply) => {
      const recipeBook = await createRecipeBook(services, {
        input: request.body,
        userId: requireUserId(request),
      });

      return reply.code(201).send({ recipeBook: serializeRecipeBook(recipeBook, 'owner') });
    },
  );

  fastify.get(
    '',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'List recipe books', ...listRecipeBooksContract },
    },
    async (request) => {
      const userId = requireUserId(request);

      if (request.query.userId !== userId) {
        throw apiProblem(apiProblems.forbidden);
      }

      const memberships = await listRecipeBooks(services, { userId });

      return {
        recipeBooks: memberships.map(({ recipeBook, role }) =>
          serializeRecipeBook(recipeBook, role),
        ),
      };
    },
  );

  fastify.get(
    '/:id',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'Get a recipe book', ...getRecipeBookContract },
    },
    async (request) => {
      const recipeBookId = request.params.id;
      const authorization = await authorizeRecipeBook(services, {
        recipeBookId,
        userId: requireUserId(request),
        requires: 'read',
      });

      if (authorization.kind !== 'authorized') {
        throw recipeBookAccessProblem(authorization);
      }

      const recipeBook = await findRecipeBook(services, { recipeBookId });

      return { recipeBook: serializeRecipeBook(recipeBook, authorization.role) };
    },
  );

  fastify.patch(
    '/:id',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'Update a recipe book', ...updateRecipeBookContract },
    },
    async (request) => {
      const result = await updateRecipeBook(services, {
        recipeBookId: request.params.id,
        updates: request.body,
        userId: requireUserId(request),
      });

      if (result.kind !== 'updated') throw recipeBookAccessProblem(result);

      return { recipeBook: serializeRecipeBook(result.recipeBook, result.role) };
    },
  );

  fastify.delete(
    '/:id',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'Delete a recipe book', ...deleteRecipeBookContract },
    },
    async (request, reply) => {
      const result = await deleteRecipeBook(services, {
        recipeBookId: request.params.id,
        userId: requireUserId(request),
      });

      if (result.kind !== 'deleted') throw recipeBookAccessProblem(result);

      return reply.code(204).send();
    },
  );

  fastify.post(
    '/:id/recipes',
    {
      ...authenticated,
      schema: {
        tags: [routeTag],
        summary: 'Add a recipe to a recipe book',
        ...addRecipeToRecipeBookContract,
      },
    },
    async (request) => {
      const result = await addRecipeToRecipeBook(services, {
        recipeBookId: request.params.id,
        recipeId: request.body.recipeId,
        userId: requireUserId(request),
      });

      switch (result.kind) {
        case 'added': {
          return { recipeBook: serializeRecipeBook(result.recipeBook, result.role) };
        }
        case 'recipe-not-found': {
          throw apiProblem(recipeBookProblems.recipeNotFound);
        }
        case 'already-in-book': {
          throw apiProblem(recipeBookProblems.recipeAlreadyInBook);
        }
        default: {
          throw recipeBookAccessProblem(result);
        }
      }
    },
  );

  fastify.delete(
    '/:id/recipes/:recipeId',
    {
      ...authenticated,
      schema: {
        tags: [routeTag],
        summary: 'Remove a recipe from a recipe book',
        ...removeRecipeFromRecipeBookContract,
      },
    },
    async (request) => {
      const result = await removeRecipeFromRecipeBook(services, {
        recipeBookId: request.params.id,
        recipeId: request.params.recipeId,
        userId: requireUserId(request),
      });

      if (result.kind !== 'removed') throw recipeBookAccessProblem(result);

      return { recipeBook: serializeRecipeBook(result.recipeBook, result.role) };
    },
  );

  fastify.post(
    '/:id/members',
    {
      ...authenticated,
      schema: {
        tags: [routeTag],
        summary: 'Invite or add new members to a recipe book',
        ...inviteMembersToRecipeBookContract,
      },
    },
    async (request, reply) => {
      const result = await inviteMembersToRecipeBook(services, {
        invitation: request.body,
        recipeBookId: request.params.id,
        userId: requireUserId(request),
      });

      if (result.kind === 'invitee-required') {
        throw apiProblem(recipeBookProblems.inviteeRequired);
      }
      if (result.kind !== 'invited') throw recipeBookAccessProblem(result);

      return reply.code(204).send();
    },
  );

  fastify.delete(
    '/:id/members/:userId',
    {
      ...authenticated,
      schema: {
        tags: [routeTag],
        summary: 'Remove a member from a recipe book, or leave it',
        ...deleteRecipeBookMemberContract,
      },
    },
    async (request, reply) => {
      const result = await deleteRecipeBookMember(services, {
        memberUserId: request.params.userId,
        recipeBookId: request.params.id,
        userId: requireUserId(request),
      });

      if (result.kind === 'member-not-found') {
        throw apiProblem(recipeBookProblems.memberNotFound);
      }
      if (result.kind !== 'deleted') throw recipeBookAccessProblem(result);

      return reply.code(204).send();
    },
  );

  fastify.delete(
    '/:id/invitations',
    {
      ...authenticated,
      schema: {
        tags: [routeTag],
        summary: 'Delete an invite from a recipe book',
        ...deleteRecipeBookInviteContract,
      },
    },
    async (request, reply) => {
      const result = await deleteRecipeBookInvite(services, {
        inviteeEmail: request.body.inviteeEmail,
        recipeBookId: request.params.id,
        userId: requireUserId(request),
      });

      if (result.kind === 'invite-not-found') {
        throw apiProblem(recipeBookProblems.inviteNotFound);
      }
      if (result.kind !== 'deleted') throw recipeBookAccessProblem(result);

      return reply.code(204).send();
    },
  );
};
