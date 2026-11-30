import { z } from 'zod';

/**
 * Codes every route can return. They describe transport and session faults
 * rather than a feature outcome, so the UI treats them as non-presentable and
 * falls back to its own contextual copy.
 */
export const apiProblemCodes = {
  forbidden: 'FORBIDDEN',
  internalError: 'INTERNAL_ERROR',
  invalidRequest: 'INVALID_REQUEST',
  notFound: 'NOT_FOUND',
  payloadTooLarge: 'PAYLOAD_TOO_LARGE',
  rateLimited: 'RATE_LIMITED',
  requestFailed: 'REQUEST_FAILED',
  unauthorized: 'UNAUTHORIZED',
  unsupportedMediaType: 'UNSUPPORTED_MEDIA_TYPE',
} as const;

export type ApiProblemCode = (typeof apiProblemCodes)[keyof typeof apiProblemCodes];

const genericProblemCodes = new Set<string>(Object.values(apiProblemCodes));

/** True for the platform-wide codes above, which carry no presentable copy. */
export function isGenericApiProblemCode(code: string) {
  return genericProblemCodes.has(code);
}

export const anyApiProblemSchema = z.object({
  code: z.string(),
  message: z.string(),
  requestId: z.string(),
});

export type ApiProblem<Code extends string = string> = Omit<
  z.infer<typeof anyApiProblemSchema>,
  'code'
> & { code: Code };

export function apiProblemSchema<const Codes extends readonly [string, ...string[]]>(
  ...codes: Codes
) {
  return z.object({
    code: z.enum(codes),
    message: z.string(),
    requestId: z.string(),
  });
}

/**
 * A provider integration (storage, OpenAI) has no credentials on this server, which
 * happens in local development. Not a platform code: its message names the missing
 * settings, so the UI shows it as-is.
 */
export const providerNotConfiguredCode = 'PROVIDER_NOT_CONFIGURED';

/* ==============================
 * Feature problem definitions
 * ============================== */

/**
 * A failure a feature can return, defined once and consumed by both sides: the
 * contract builds its response schema from it and the route throws it. Status,
 * code, and default copy cannot drift apart because there is only one of each.
 */
export interface ApiProblemDefinition<
  Code extends string = string,
  Status extends number = number,
> {
  code: Code;
  message: string;
  statusCode: Status;
}

/** Declare a feature's problems. Keys are the names routes and contracts use. */
export function defineProblems<const Definitions extends Record<string, ApiProblemDefinition>>(
  definitions: Definitions,
): Definitions {
  return definitions;
}

/** Platform problems, thrown by shared guards and the global error handler. */
export const apiProblems = defineProblems({
  forbidden: { code: apiProblemCodes.forbidden, message: 'Forbidden', statusCode: 403 },
  internalError: {
    code: apiProblemCodes.internalError,
    message: 'Internal server error',
    statusCode: 500,
  },
  invalidRequest: {
    code: apiProblemCodes.invalidRequest,
    message: 'Invalid request',
    statusCode: 400,
  },
  notFound: { code: apiProblemCodes.notFound, message: 'Not found', statusCode: 404 },
  payloadTooLarge: {
    code: apiProblemCodes.payloadTooLarge,
    message: 'Request payload is too large',
    statusCode: 413,
  },
  rateLimited: {
    code: apiProblemCodes.rateLimited,
    message: 'Too many requests. Please try again later.',
    statusCode: 429,
  },
  unauthorized: {
    code: apiProblemCodes.unauthorized,
    message: 'Missing user session',
    statusCode: 401,
  },
  unsupportedMediaType: {
    code: apiProblemCodes.unsupportedMediaType,
    message: 'Unsupported request content type',
    statusCode: 415,
  },
});

/* ==========================
 * Standard response groups
 * ========================== */

const queryInfrastructureErrors = {
  400: apiProblemSchema(apiProblemCodes.invalidRequest),
  403: apiProblemSchema(apiProblemCodes.forbidden),
  429: apiProblemSchema(apiProblemCodes.rateLimited),
  500: apiProblemSchema(apiProblemCodes.internalError),
} as const;

const mutationInfrastructureErrors = {
  ...queryInfrastructureErrors,
  413: apiProblemSchema(apiProblemCodes.payloadTooLarge),
  415: apiProblemSchema(apiProblemCodes.unsupportedMediaType),
} as const;

/** Signed-in routes that act only on the user's own records. */
export const sessionQueryErrorResponses = {
  ...queryInfrastructureErrors,
  401: apiProblemSchema(apiProblemCodes.unauthorized),
} as const;

export const sessionMutationErrorResponses = {
  ...mutationInfrastructureErrors,
  401: apiProblemSchema(apiProblemCodes.unauthorized),
} as const;

/** Public routes that also serve signed-in users, such as a shared recipe. */
export const optionalSessionQueryErrorResponses = queryInfrastructureErrors;

/* ==========================
 * Response map assembly
 * ========================== */

type ProblemDefinitions = readonly ApiProblemDefinition[];

type ProblemResponseMap<Problems extends ProblemDefinitions> = {
  [Status in Problems[number]['statusCode']]: z.ZodType<
    ApiProblem<Extract<Problems[number], { statusCode: Status }>['code']>
  >;
};

type Merge<Base, Override> = Omit<Base, keyof Override> & Override;

interface ApiResponsesConfig<
  Base extends Record<number, z.ZodType>,
  Success extends Record<number, z.ZodType>,
  Problems extends ProblemDefinitions,
> {
  /** Standard group matching the route's session and mutation policy. */
  base: Base;
  /** Feature problems this route can throw. Codes sharing a status are unioned. */
  problems?: Problems;
  /** The route's one success schema. Use z.void() for a bodyless 204. */
  success: Success;
}

/**
 * Build a contract's response map from a standard group, the feature problems
 * the route throws, and its success schemas.
 *
 * Merge order is fixed here rather than left to spread order in a literal, so a
 * route-specific problem can never be silently overwritten by the base group,
 * and a problem sharing a status with the base (a 400, typically) is unioned
 * with it instead of replacing it.
 */
export function apiResponses<
  const Base extends Record<number, z.ZodType>,
  const Success extends Record<number, z.ZodType>,
  const Problems extends ProblemDefinitions = [],
>({
  base,
  problems,
  success,
}: ApiResponsesConfig<Base, Success, Problems>): Merge<
  Merge<Base, ProblemResponseMap<Problems>>,
  Success
> {
  const codesByStatus = new Map<number, Set<string>>();
  for (const problem of problems ?? []) {
    const codes = codesByStatus.get(problem.statusCode) ?? new Set<string>();
    codes.add(problem.code);
    codesByStatus.set(problem.statusCode, codes);
  }

  const merged: Record<number, z.ZodType> = { ...base };
  for (const [statusCode, codes] of codesByStatus) {
    const [first, ...rest] = [...codes];
    if (first === undefined) continue;
    const featureSchema = apiProblemSchema(first, ...rest);
    const baseSchema = base[statusCode];
    merged[statusCode] = baseSchema ? z.union([baseSchema, featureSchema]) : featureSchema;
  }

  return { ...merged, ...success } as Merge<Merge<Base, ProblemResponseMap<Problems>>, Success>;
}
