import type { ApiProblemDefinition } from '@repo/features/contracts';

export class ApiProblemError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor({ code, message, statusCode }: ApiProblemDefinition) {
    super(message);
    this.name = 'ApiProblemError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Throw an expected outcome declared by the feature's problem definitions. The
 * status and default copy travel with the definition, so a route cannot pair a
 * code with a status its contract does not declare.
 *
 * Pass `message` only when the copy is specific to this call site — a value
 * interpolated from the result, or one code covering two distinct operations.
 */
export function apiProblem(definition: ApiProblemDefinition, message?: string) {
  return new ApiProblemError(message === undefined ? definition : { ...definition, message });
}
