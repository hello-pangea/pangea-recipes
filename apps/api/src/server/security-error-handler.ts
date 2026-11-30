import {
  apiProblemCodes,
  apiProblems,
  providerNotConfiguredCode,
  type ApiProblem,
} from '@repo/features/contracts';
import * as Sentry from '@sentry/node';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ApiProblemError } from '#/lib/api-error.ts';

interface PublicError extends Error {
  code?: string;
  statusCode?: number;
  validation?: unknown;
}

const problemsByStatus = new Map<number, Pick<ApiProblem, 'code' | 'message'>>(
  Object.values(apiProblems).map((problem) => [
    problem.statusCode,
    { code: problem.code, message: problem.message },
  ]),
);

const httpErrorStatusByName = new Map([
  ['BadRequestError', 400],
  ['UnauthorizedError', 401],
  ['ForbiddenError', 403],
  ['NotFoundError', 404],
  ['PayloadTooLargeError', 413],
  ['UnsupportedMediaTypeError', 415],
  ['TooManyRequestsError', 429],
  ['BadGatewayError', 502],
  ['ServiceUnavailableError', 503],
  ['GatewayTimeoutError', 504],
]);

function resolveStatusCode(error: PublicError) {
  const rawStatus = typeof error.statusCode === 'number' ? error.statusCode : 500;
  const validStatus = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
  if (error instanceof ApiProblemError) return validStatus;
  if (error.validation !== undefined) return 400;
  if (
    validStatus < 500 &&
    (error.code?.startsWith('FST_ERR_') || error.code?.startsWith('FST_REQ_'))
  ) {
    return validStatus;
  }
  return httpErrorStatusByName.get(error.name) ?? 500;
}

/**
 * Log when a route throws a code its contract does not declare for that status.
 *
 * The response itself is unaffected (the handler serializes the envelope
 * directly), so this is drift detection, not enforcement. A status the contract
 * says nothing about is skipped.
 */
function reportUndeclaredProblem(request: FastifyRequest, statusCode: number, problem: ApiProblem) {
  if (problem.code === providerNotConfiguredCode) return;

  const declared = request.routeOptions.schema?.response as
    | Record<number, { safeParse?: (value: unknown) => { success: boolean } }>
    | undefined;
  const schema = declared?.[statusCode];
  if (!schema?.safeParse || schema.safeParse(problem).success) return;

  request.log.error(
    {
      problemCode: problem.code,
      requestId: request.id,
      routePath: request.routeOptions.url,
      statusCode,
    },
    'Route threw a problem code its contract does not declare for this status',
  );
}

/**
 * Every failure leaves the API as one envelope: `{ code, message, requestId }`.
 * Declared problems keep their code and copy; anything else is reduced to the
 * platform problem for its status, and unexpected failures never expose detail.
 */
export function securityErrorHandler(
  error: PublicError,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const statusCode = resolveStatusCode(error);
  const isPublicProblem = error instanceof ApiProblemError;
  const isUnconfiguredProvider = isPublicProblem && error.code === providerNotConfiguredCode;

  if (statusCode >= 500 && !isUnconfiguredProvider) {
    Sentry.captureException(error);
    request.log.error({ err: error, requestId: request.id }, 'Unexpected request failure');
  }

  const fallback = problemsByStatus.get(statusCode) ?? {
    code: apiProblemCodes.requestFailed,
    message: 'Request failed',
  };
  const publicProblem = isPublicProblem
    ? { code: error.code, message: error.message }
    : statusCode >= 500
      ? { code: apiProblems.internalError.code, message: apiProblems.internalError.message }
      : fallback;

  const problem: ApiProblem = {
    ...publicProblem,
    requestId: request.id,
  };

  reportUndeclaredProblem(request, statusCode, problem);

  // Serialize the envelope here rather than through the route's response schema.
  // A schema rejection inside an error reply does not re-enter this handler: it
  // becomes a bare 500 in Fastify's own shape, which is the one response that
  // would break the guarantee that every failure looks the same.
  reply.serializer((payload) => JSON.stringify(payload));
  return reply.status(statusCode).send(problem);
}
