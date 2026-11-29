import {
  isGenericApiProblemCode,
  type ApiProblem,
  type ApiProblemDefinition,
} from '../contracts/api-problem.ts';

/** Default copy shown when a failure carries nothing presentable. */
export const genericApiErrorMessage = 'Something went wrong. Please try again.';

export type ApiRequestErrorKind = 'api' | 'invalid-response' | 'network' | 'timeout';

export type RequestFailurePhase =
  | 'preparation'
  | 'transport'
  | 'unexpected-status'
  | 'missing-schema'
  | 'malformed-json'
  | 'response-schema';

export interface RequestDiagnosticMetadata {
  readonly declaredProblem: boolean;
  readonly method: string;
  readonly phase: RequestFailurePhase;
  readonly route: string;
  readonly validationCodes?: readonly string[];
}

interface ApiRequestErrorOptions {
  cause: unknown;
  diagnostics?: RequestDiagnosticMetadata;
  kind: ApiRequestErrorKind;
  problem?: ApiProblem;
  retryAfterMs?: number;
  status?: number;
}

/**
 * `message` is diagnostic, not user copy: monitoring groups issues by it, so it
 * carries the kind, status, and problem code and never the server's sentence.
 * User-facing copy comes from `getUserFacingErrorMessage`.
 */
function describeFailure({
  kind,
  problem,
  status,
}: {
  kind: ApiRequestErrorKind;
  problem: ApiProblem | undefined;
  status: number | undefined;
}) {
  const details: string[] = [kind];
  if (status !== undefined) details.push(`HTTP ${String(status)}`);
  if (problem) details.push(problem.code);
  return `API request failed (${details.join(' ')})`;
}

export class ApiRequestError extends Error {
  readonly diagnostics: Readonly<RequestDiagnosticMetadata> | undefined;
  readonly kind: ApiRequestErrorKind;
  readonly problem: ApiProblem | undefined;
  readonly retryAfterMs: number | undefined;
  readonly status: number | undefined;

  constructor({ cause, diagnostics, kind, problem, retryAfterMs, status }: ApiRequestErrorOptions) {
    super(describeFailure({ kind, problem, status }), { cause });
    this.name = 'ApiRequestError';
    this.diagnostics = diagnostics
      ? Object.freeze({
          ...diagnostics,
          ...(diagnostics.validationCodes && {
            validationCodes: Object.freeze([...diagnostics.validationCodes]),
          }),
        })
      : undefined;
    this.kind = kind;
    this.problem = problem;
    this.retryAfterMs = retryAfterMs;
    this.status = status;
  }
}

/** An explicit abort or obsolete session cancelled the request; do not present it as a failure. */
export class ApiRequestCancelledError extends Error {
  constructor() {
    super('Request cancelled');
    this.name = 'ApiRequestCancelledError';
  }
}

/** Branch on a specific feature outcome. Takes the same definition the route throws. */
export function hasApiProblemCode<Code extends string>(
  error: unknown,
  problem: ApiProblemDefinition<Code>,
): error is ApiRequestError & { kind: 'api'; problem: ApiProblem<Code> } {
  return (
    error instanceof ApiRequestError && error.kind === 'api' && error.problem?.code === problem.code
  );
}

/**
 * Copy to show the user for a failed request.
 *
 * Only feature problems carry presentable copy. Platform codes describe
 * transport and session faults in operator language ("Missing user session"),
 * so they resolve to the caller's contextual fallback instead.
 */
export function getUserFacingErrorMessage(
  error: unknown,
  fallback = genericApiErrorMessage,
): string {
  if (
    error instanceof ApiRequestError &&
    error.kind === 'api' &&
    error.problem &&
    !isGenericApiProblemCode(error.problem.code)
  ) {
    return error.problem.message;
  }

  return fallback;
}
