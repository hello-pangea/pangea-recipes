import { z } from 'zod';
import type { ApiProblem } from './api-problem.ts';

/* ======================
 * Utilities & base types
 * ====================== */

export type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** Extract a union of param names from a path like "/users/:id/books/:bookId" → "id" | "bookId" */
type PathParamNames<S extends string> = S extends `${string}:${infer Rest}`
  ? Rest extends `${infer Param}/${infer Tail}`
    ? Param | PathParamNames<Tail>
    : Rest
  : never;

/** True if the path has params */
type HasPathParams<S extends string> = [PathParamNames<S>] extends [never] ? false : true;

type OptionalKeys<T> = {
  [Key in keyof T]-?: undefined extends T[Key] ? Key : never;
}[keyof T];

type PathParamValue = string | number | boolean | bigint;

type InvalidPathParamOutputs<Path extends string, Params extends z.ZodObject> = {
  [Key in PathParamNames<Path>]: Key extends keyof z.output<Params>
    ? z.output<Params>[Key] extends PathParamValue
      ? never
      : Key
    : Key;
}[PathParamNames<Path>];

/**
 * Surfaced instead of `never` when a contract is malformed. TypeScript prints
 * the marker's *name* in the error, so each rule gets its own type rather than
 * every mistake reporting an unassignable `never`.
 */
interface ParamsSchemaMustMatchThePathExactly {
  readonly __contractRule: 'params schema must list every path param, all required, each resolving to a URL-safe primitive';
}

interface PathWithParamsRequiresAParamsSchema {
  readonly __contractRule: 'a path containing :params requires a matching params schema';
}

interface EveryErrorResponseMustBeAnApiProblem {
  readonly __contractRule: 'build the response map with apiResponses() so every non-2xx is an ApiProblem';
}

interface ResponseMapMustDeclareOneSuccessSchema {
  readonly __contractRule: 'every contract declares exactly one 200, 201, 202, or 204 response schema';
}

interface NoContentResponseMustBeVoid {
  readonly __contractRule: 'a 204 response must use z.void()';
}

interface UnsupportedSuccessStatus {
  readonly __contractRule: 'success responses use only 200, 201, 202, or 204';
}

type ParamSchemaMatchesPath<Path extends string, Params extends z.ZodObject> = [
  | Exclude<Extract<keyof z.input<Params>, string>, PathParamNames<Path>>
  | Exclude<PathParamNames<Path>, Extract<keyof z.input<Params>, string>>
  | Extract<OptionalKeys<z.input<Params>>, PathParamNames<Path>>
  | InvalidPathParamOutputs<Path, Params>,
] extends [never]
  ? unknown
  : ParamsSchemaMustMatchThePathExactly;

/** Zod object type that exactly matches the path params (no extras, all required) */
export type ParamSchemaFor<Path extends string> = z.ZodObject<
  Required<Record<PathParamNames<Path>, z.ZodType>>
>;

// oxlint-disable-next-line typescript/consistent-type-definitions, typescript/no-empty-object-type
type EmptyObject = {};

/** When there are no path params, this is the only valid schema (empty, strict) */
export type EmptyParamsSchema = z.ZodObject<EmptyObject>;

/** Success statuses supported by the typed client. */
export const successStatuses = [200, 201, 202, 204] as const;
export type SuccessStatus = (typeof successStatuses)[number];

/** Response map of status → Zod schema. */
type ResponseMap = Record<number, z.ZodType>;

type SuccessKeys<Response extends ResponseMap> = Extract<keyof Response, SuccessStatus>;
type IsUnion<Value, Whole = Value> = Value extends Whole
  ? [Whole] extends [Value]
    ? false
    : true
  : never;

type InvalidSuccessResponse<Response extends ResponseMap> = [SuccessKeys<Response>] extends [never]
  ? ResponseMapMustDeclareOneSuccessSchema
  : IsUnion<SuccessKeys<Response>> extends true
    ? ResponseMapMustDeclareOneSuccessSchema
    : 204 extends keyof Response
      ? Response[204] extends z.ZodVoid
        ? unknown
        : NoContentResponseMustBeVoid
      : unknown;

type InvalidSuccessStatus<Response extends ResponseMap> = {
  [Status in keyof Response]: Status extends number
    ? `${Status}` extends `2${string}`
      ? Status extends SuccessStatus
        ? never
        : Status
      : never
    : never;
}[keyof Response];
type InvalidProblemResponse<Response extends ResponseMap> = {
  [Status in keyof Response]: number extends Status
    ? never
    : Status extends SuccessStatus
      ? never
      : z.output<Response[Status]> extends ApiProblem
        ? never
        : Status;
}[keyof Response];

/* ==========================
 * Contract shape & builders
 * ========================== */

/** Base parts of a contract independent of path params. */
interface SharedContractConfig {
  // optional headers schema if you want to validate your own header map
  headers?: z.ZodType;
  // optional query-string schema
  querystring?: z.ZodType;
  // response map is required
  response: ResponseMap;
}

type MutationMethod = Exclude<HttpMethod, 'get'>;
type BaseContractConfig = SharedContractConfig &
  (
    | { method: 'get'; body?: never; rawBody?: never }
    | { method: MutationMethod; body?: z.ZodType; rawBody?: false }
    | { method: MutationMethod; body?: never; rawBody: true }
  );

/** Enforce params schema presence/shape based on the path */
type ContractConfigForPath<Path extends string> =
  HasPathParams<Path> extends true
    ? BaseContractConfig & {
        // required and must be EXACTLY the set of params in the path
        params: ParamSchemaFor<Path>;
      }
    : BaseContractConfig & {
        // optional; if present, must be an empty object schema
        params?: EmptyParamsSchema;
      };

/** The fully materialized contract type */
export type Contract<Path extends string> = {
  path: Path;
} & ContractConfigForPath<Path>;

type ValidateContractParams<Path extends string, Config> = Config extends {
  params: infer Params extends z.ZodObject;
}
  ? ParamSchemaMatchesPath<Path, Params>
  : HasPathParams<Path> extends true
    ? PathWithParamsRequiresAParamsSchema
    : unknown;

type ValidateContractResponses<Config> = Config extends {
  response: infer Response extends ResponseMap;
}
  ? InvalidSuccessStatus<Response> extends never
    ? InvalidSuccessResponse<Response> extends infer SuccessCheck
      ? SuccessCheck extends { readonly __contractRule: string }
        ? SuccessCheck
        : InvalidProblemResponse<Response> extends never
          ? unknown
          : EveryErrorResponseMustBeAnApiProblem
      : never
    : UnsupportedSuccessStatus
  : ResponseMapMustDeclareOneSuccessSchema;

/**
 * The body a mutation gets when it declares no input of its own.
 *
 * Fastify hands the validator `null` — not `undefined` — for a request that
 * carries no body at all, and the client omits the body entirely for these
 * contracts, so both absences have to parse. `strictObject` still rejects every
 * unexpected field when a body *is* sent, so this stays a disclosure allowlist.
 *
 * Declare `body: z.object({})` on a mutation and you opt out of this: an empty
 * object becomes *required*, and a caller that sends no body fails validation.
 */
const emptyMutationBodySchema = z.strictObject({}).nullish();

/** Derived from the schema above so the materialized type cannot drift from it. */
type EmptyMutationBody = typeof emptyMutationBodySchema;
type MaterializedContract<Path extends string, Config> = Config & { path: Path } & (Config extends
    | { method: 'get' }
    | { rawBody: true }
    ? EmptyObject
    : { body: Config extends { body: infer Body extends z.ZodType } ? Body : EmptyMutationBody });

function strictObject<Schema extends z.ZodType>(schema: Schema): Schema {
  return schema instanceof z.ZodObject ? (schema.strict() as unknown as Schema) : schema;
}

/** Define a contract with strong type constraints */
export function defineContract<Path extends string, Config extends ContractConfigForPath<Path>>(
  path: Path,
  config: Config & ValidateContractParams<Path, Config> & ValidateContractResponses<Config>,
): MaterializedContract<Path, Config> {
  const body =
    config.method === 'get' || config.rawBody
      ? undefined
      : config.body
        ? strictObject(config.body)
        : emptyMutationBodySchema;

  // Request objects are strict by default. Response schemas intentionally keep
  // Zod's stripping behavior so they remain an explicit disclosure allowlist.
  return {
    path,
    ...config,
    ...(body && { body }),
    ...(config.params && { params: strictObject(config.params) }),
    ...(config.querystring && { querystring: strictObject(config.querystring) }),
    ...(config.headers && { headers: strictObject(config.headers) }),
  } as MaterializedContract<Path, Config>;
}
