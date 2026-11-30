import { HTTPError, NetworkError, TimeoutError, type Options as KyOptions } from 'ky';
import { z } from 'zod';
import { anyApiProblemSchema } from '../contracts/api-problem.ts';
import {
  successStatuses,
  type Contract,
  type SuccessStatus,
} from '../contracts/route-contracts.ts';
import {
  ApiRequestCancelledError,
  ApiRequestError,
  type RequestDiagnosticMetadata,
} from './api-request-error.ts';
import { api } from './api.ts';

/** Input/Output helpers (Zod v4) */
type In<T extends z.ZodType> = z.input<T>;
type Out<T extends z.ZodType> = z.output<T>;

// oxlint-disable-next-line typescript/consistent-type-definitions, typescript/no-empty-object-type
type EmptyObject = {};

/* ==================
 * Request helper API
 * ================== */

/* =====================================
 *   STRICTER CALL-SIDE OPTION HELPERS
 * ===================================== */

type SchemaField<Key extends PropertyKey, Schema extends z.ZodType> =
  undefined extends In<Schema> ? Partial<Record<Key, In<Schema>>> : Record<Key, In<Schema>>;

/** Params are present only when the contract declares a params schema. */
type ParamsField<C> = C extends {
  path: `${string}:${string}`;
  params: infer Params extends z.ZodObject;
}
  ? SchemaField<'params', Params>
  : EmptyObject;

/** Body optionality follows whether its schema accepts `undefined`. */
type BodyField<C> = C extends { body: infer Body extends z.ZodType }
  ? SchemaField<'body', Body>
  : EmptyObject;

/** Header optionality follows whether its schema accepts `undefined`. */
type HeadersField<C> = C extends { headers: infer Headers extends z.ZodType }
  ? SchemaField<'headers', Headers>
  : EmptyObject;

/** Query-string optionality follows whether its schema accepts `undefined`. */
type SearchField<C> = C extends { querystring: infer Querystring extends z.ZodType }
  ? SchemaField<'querystring', Querystring>
  : EmptyObject;

type ContractKyOptions<C> = Omit<
  KyOptions,
  | 'headers'
  | 'json'
  | 'method'
  | 'retry'
  | 'searchParams'
  | 'throwHttpErrors'
  | (C extends { body: z.ZodType } | { method: 'get' } ? 'body' : never)
>;

/** Put it all together — now callers get the right IntelliSense & errors */
export type RequestOptions<C> = ParamsField<C> &
  BodyField<C> &
  HeadersField<C> &
  SearchField<C> & {
    /** Transport-only ky overrides; contract-controlled fields are excluded. */
    ky?: ContractKyOptions<C>;
  };

/** The single success response declared by the contract. */
type SuccessResponse<C extends Contract<string>> = C extends {
  response: infer Responses extends Record<number, z.ZodType>;
}
  ? Awaited<Out<Responses[Extract<keyof Responses, SuccessStatus>]>>
  : never;

/** Resolve to the keys that are required in `T`. */
type RequiredKeys<T> = {
  [K in keyof T]-?: undefined extends T[K] ? never : K;
}[keyof T];

type RequestArguments<C extends Contract<string>> =
  RequiredKeys<RequestOptions<C>> extends never
    ? [options?: RequestOptions<C>]
    : [options: RequestOptions<C>];

/**
 * Perform a typed request based on a contract.
 *
 * - Checks the one success status declared by the contract.
 * - Validates params/body/headers/query strings with Zod before issuing the request.
 * - Validates JSON responses; a 204 resolves to void without reading a body.
 */

export function request<C extends Contract<string>>(
  contract: C,
  ...args: RequestArguments<C>
): Promise<SuccessResponse<C>> {
  const [options] = args;
  return performRequest(contract, options);
}

function requestFailure(
  contract: Contract<string>,
  options: ConstructorParameters<typeof ApiRequestError>[0],
  phase: RequestDiagnosticMetadata['phase'],
  declaredProblem = false,
) {
  return new ApiRequestError({
    ...options,
    diagnostics: {
      declaredProblem,
      method: contract.method.toUpperCase(),
      phase,
      route: `/${contract.path.replaceAll(/^\/|\/$/g, '')}`,
      ...(options.cause instanceof z.ZodError && {
        validationCodes: [...new Set(options.cause.issues.map((issue) => issue.code))],
      }),
    },
  });
}

async function performRequest<C extends Contract<string>>(
  contract: C,
  options?: RequestOptions<C>,
): Promise<SuccessResponse<C>> {
  let prepared: {
    body: unknown;
    headers: unknown;
    path: string;
    searchParams: URLSearchParams | undefined;
  };
  try {
    const params = options && 'params' in options ? options.params : undefined;
    const path = insertParamsIntoPath(contract.path, validateParams(contract, params));
    const body = contract.body?.parse(options && 'body' in options ? options.body : undefined);
    const headers = contract.headers?.parse(
      options && 'headers' in options ? options.headers : undefined,
    );
    const querystring = contract.querystring?.parse(
      options && 'querystring' in options ? options.querystring : undefined,
    );
    const searchParams = serializeSearchParams(querystring);
    prepared = { body, headers, path, searchParams };
  } catch (cause) {
    throw requestFailure(contract, { cause, kind: 'invalid-response' }, 'preparation');
  }
  const { body, headers, path, searchParams } = prepared;

  const transportOptions: KyOptions | undefined = options?.ky;
  const callerSignal = transportOptions?.signal;
  let res: Response;
  try {
    res = await api(path, {
      ...options?.ky,
      method: contract.method,
      ...(headers !== undefined && {
        headers: headers as Exclude<RequestInit['headers'], undefined>,
      }),
      ...(body !== undefined && { json: body }),
      ...(searchParams !== undefined && { searchParams }),
    });
  } catch (error) {
    if (callerSignal?.aborted && error === callerSignal.reason) {
      throw new ApiRequestCancelledError();
    }
    throw normalizeRequestError(contract, error);
  }

  const expectedStatus = successStatuses.find((status) => status in contract.response);
  if (res.status !== expectedStatus) {
    throw requestFailure(
      contract,
      {
        cause: new Error(
          `Expected HTTP ${String(expectedStatus)}, received HTTP ${String(res.status)}`,
        ),
        kind: 'invalid-response',
        status: res.status,
      },
      'unexpected-status',
    );
  }

  const schema = contract.response[res.status];
  if (!schema) {
    throw requestFailure(
      contract,
      {
        cause: new Error(`No response schema defined for HTTP ${String(res.status)}`),
        kind: 'invalid-response',
        status: res.status,
      },
      'missing-schema',
    );
  }

  if (res.status === 204) {
    try {
      return schema.parse(undefined) as SuccessResponse<C>;
    } catch (cause) {
      throw requestFailure(
        contract,
        { cause, kind: 'invalid-response', status: res.status },
        'response-schema',
      );
    }
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch (cause) {
    if (callerSignal?.aborted && cause === callerSignal.reason) {
      throw new ApiRequestCancelledError();
    }
    throw requestFailure(
      contract,
      { cause, kind: 'invalid-response', status: res.status },
      'malformed-json',
    );
  }
  try {
    return schema.parse(data) as SuccessResponse<C>;
  } catch (cause) {
    throw requestFailure(
      contract,
      { cause, kind: 'invalid-response', status: res.status },
      'response-schema',
    );
  }
}

function normalizeRequestError(contract: Contract<string>, error: unknown): ApiRequestError {
  if (error instanceof HTTPError) {
    const status = error.response.status;
    // Prefer the declared schema so the status' codes stay narrowed, but fall
    // back to the shared envelope. A contract that has not yet declared a
    // status should cost type precision, not the code and message themselves.
    const declaredProblem = contract.response[status]?.safeParse(error.data);
    const problem = anyApiProblemSchema.safeParse(
      declaredProblem?.success ? declaredProblem.data : error.data,
    );

    if (problem.success) {
      const retryAfterMs = parseRetryAfter(error.response.headers.get('retry-after'));
      return requestFailure(
        contract,
        {
          cause: error,
          kind: 'api',
          problem: problem.data,
          ...(retryAfterMs !== undefined && { retryAfterMs }),
          status,
        },
        'transport',
        declaredProblem?.success === true,
      );
    }

    return requestFailure(
      contract,
      { cause: error, kind: 'invalid-response', status },
      'transport',
    );
  }

  if (error instanceof TimeoutError) {
    return requestFailure(contract, { cause: error, kind: 'timeout' }, 'transport');
  }

  if (error instanceof NetworkError) {
    return requestFailure(contract, { cause: error, kind: 'network' }, 'transport');
  }

  return requestFailure(contract, { cause: error, kind: 'invalid-response' }, 'transport');
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;

  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;

  const retryAt = Date.parse(value);
  if (Number.isNaN(retryAt)) return undefined;
  return Math.max(0, retryAt - Date.now());
}

/* ===============
 * Helper functions
 * =============== */

function extractParamNames(path: string): string[] {
  const matches = [...path.matchAll(/:([A-Za-z0-9_]+)/g)];
  return matches.map((m) => m[1]).filter((v) => v !== undefined);
}

function serializeSearchParams(querystring: unknown) {
  if (!querystring || typeof querystring !== 'object') return undefined;

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(querystring)) {
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) {
      if (item !== undefined && item !== null) searchParams.append(key, String(item));
    }
  }
  return searchParams;
}

/** Validate params with the contract’s schema (or ensure empty when none expected) */
function validateParams(
  contract: Contract<string>,
  incoming: unknown,
): Record<string, string> | undefined {
  const required = extractParamNames(contract.path);
  if (required.length === 0) {
    if ('params' in contract) {
      // if a schema was given (should be empty), still parse to enforce .strict()
      contract.params.strict().parse(incoming ?? {});
    }
    return undefined;
  }

  if (!contract.params) {
    throw new Error(`Contract path "${contract.path}" requires a params schema`);
  }
  const parsed = contract.params.strict().parse(incoming) as Record<string, unknown>;
  // Ensure all params are strings in the URL; coerce to string via Zod if you like
  const out: Record<string, string> = {};
  for (const k of required) {
    const v = parsed[k];
    if (v == null) {
      throw new Error(`Missing path param "${k}"`);
    }
    if (
      typeof v !== 'string' &&
      typeof v !== 'number' &&
      typeof v !== 'boolean' &&
      typeof v !== 'bigint'
    ) {
      throw new TypeError(`Path param "${k}" must resolve to a URL-safe primitive`);
    }
    out[k] = String(v);
  }
  return out;
}

/** Replace :params in path with values */
function insertParamsIntoPath(path: string, params?: Record<string, string>): string {
  if (!params) return path;
  return path.replaceAll(/:([A-Za-z0-9_]+)/g, (_, key: string) => {
    const v = params[key];
    if (v == null) throw new Error(`Missing value for path param "${key}"`);
    return encodeURIComponent(v);
  });
}

/* =====================================
 *        UTILITY TYPE HELPERS
 * ===================================== */

// no selector  –→ full response
export function makeRequest<C extends Contract<string>>(
  contract: C,
): RequiredKeys<RequestOptions<C>> extends never
  ? (opts?: RequestOptions<C>) => Promise<SuccessResponse<C>>
  : (opts: RequestOptions<C>) => Promise<SuccessResponse<C>>;

// selector / ky options –→ maybe-projected response
export function makeRequest<C extends Contract<string>, R = SuccessResponse<C>>(
  contract: C,
  makeOptions?: {
    select?: (data: SuccessResponse<C>) => R;
    ky?: ContractKyOptions<C>;
  },
): RequiredKeys<RequestOptions<C>> extends never
  ? (opts?: RequestOptions<C>) => Promise<R>
  : (opts: RequestOptions<C>) => Promise<R>;

export function makeRequest<C extends Contract<string>, R>(
  contract: C,
  makeOptions?: {
    select?: (data: SuccessResponse<C>) => R;
    ky?: ContractKyOptions<C>;
  },
) {
  return async (options: RequestOptions<C> = {} as RequestOptions<C>) => {
    const res = await performRequest(contract, {
      ...options,
      ky: { ...makeOptions?.ky, ...options.ky },
    });
    return makeOptions?.select ? makeOptions.select(res) : res;
  };
}
