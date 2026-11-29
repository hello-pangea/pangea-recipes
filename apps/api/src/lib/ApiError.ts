import { apiProblemCodes, apiProblems } from '@repo/features/contracts';
import { ApiProblemError } from './api-error.ts';

const platformCodesByStatus = new Map<number, string>(
  Object.values(apiProblems).map((problem) => [problem.statusCode, problem.code]),
);

/**
 * Transitional: routes not yet migrated to feature problems throw this. It maps
 * the status onto the matching platform problem so every response already uses
 * the problem envelope. Migrated routes throw `apiProblem(...)` instead.
 */
export class ApiError extends ApiProblemError {
  constructor(data: { name: string; message: string; statusCode?: number }) {
    const statusCode = data.statusCode ?? 500;

    super({
      code: platformCodesByStatus.get(statusCode) ?? apiProblemCodes.requestFailed,
      message: data.message,
      statusCode,
    });
  }
}
