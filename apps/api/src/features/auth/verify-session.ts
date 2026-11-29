import { apiProblems } from '@repo/features/contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { apiProblem } from '#/lib/api-error.ts';

// oxlint-disable-next-line typescript/require-await
export async function verifySession(request: FastifyRequest, _reply: FastifyReply) {
  if (!request.session) {
    throw apiProblem(apiProblems.unauthorized);
  }
}

/** Use after the `verifySession` pre-handler. */
export function requireSession(request: FastifyRequest) {
  if (!request.session) {
    throw apiProblem(apiProblems.unauthorized);
  }

  return request.session;
}

/** Use after the `verifySession` pre-handler. */
export function requireUserId(request: FastifyRequest) {
  return requireSession(request).userId;
}
