import { apiProblems } from '@repo/features/contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { apiProblem } from '#/lib/api-error.ts';
import { verifySession } from './verify-session.ts';

export async function verifyIsAdmin(request: FastifyRequest, reply: FastifyReply) {
  await verifySession(request, reply);

  if (request.session?.accessRole !== 'admin') {
    throw apiProblem(apiProblems.forbidden);
  }
}
