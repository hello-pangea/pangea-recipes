import { afterEach, expect, test, vi } from 'vitest';
import { z } from 'zod';
import {
  apiResponses,
  sessionMutationErrorResponses,
  defineProblems,
} from '../contracts/api-problem.ts';
import { defineContract } from '../contracts/route-contracts.ts';
import {
  ApiRequestError,
  getUserFacingErrorMessage,
  hasApiProblemCode,
} from './api-request-error.ts';
import { updateApiOptions } from './api.ts';
import { makeRequest, request, type RequestOptions } from './request.ts';

const widgetProblems = defineProblems({
  nameConflict: {
    code: 'WIDGET_NAME_CONFLICT',
    message: 'A widget already uses that name',
    statusCode: 409,
  },
});

const widgetContract = defineContract('widgets/:id', {
  method: 'post',
  params: z.object({ id: z.string().min(1) }),
  headers: z.object({ 'x-request-id': z.string() }),
  querystring: z.object({ tag: z.array(z.string()), includeArchived: z.boolean().optional() }),
  body: z.object({ name: z.string().min(1) }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [widgetProblems.nameConflict],
    success: {
      201: z.object({ widget: z.object({ id: z.string(), name: z.string() }) }),
    },
  }),
});

afterEach(() => {
  updateApiOptions({ fetch: globalThis.fetch });
});

test('validates and serializes contract inputs and parses the selected response', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
    const incoming = input instanceof Request ? input : new Request(input);
    expect(incoming.url).toBe(
      'http://localhost:3001/widgets/id%20with%2Fslash?tag=one&tag=two&includeArchived=true',
    );
    expect(incoming.method).toBe('POST');
    expect(incoming.headers.get('x-request-id')).toBe('request-1');
    await expect(incoming.json()).resolves.toStrictEqual({ name: 'Coffee' });

    return new Response(JSON.stringify({ widget: { id: 'widget-1', name: 'Coffee' } }), {
      status: 201,
      headers: { 'content-type': 'application/json' },
    });
  });
  updateApiOptions({ fetch });

  await expect(
    request(widgetContract, {
      params: { id: 'id with/slash' },
      headers: { 'x-request-id': 'request-1' },
      querystring: { tag: ['one', 'two'], includeArchived: true },
      body: { name: 'Coffee' },
    }),
  ).resolves.toStrictEqual({ widget: { id: 'widget-1', name: 'Coffee' } });
  expect(fetch).toHaveBeenCalledOnce();
});

test('rejects invalid input before issuing a network request', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>();
  updateApiOptions({ fetch });

  await expect(
    request(widgetContract, {
      params: { id: '' },
      headers: { 'x-request-id': 'request-1' },
      querystring: { tag: [] },
      body: { name: '' },
    }),
  ).rejects.toMatchObject({
    kind: 'invalid-response',
    cause: expect.any(z.ZodError) as unknown,
    diagnostics: { phase: 'preparation' },
  });
  expect(fetch).not.toHaveBeenCalled();
});

const validOptions = {
  params: { id: 'widget-1' },
  headers: { 'x-request-id': 'request-1' },
  querystring: { tag: ['one'] },
  body: { name: 'Coffee' },
};

test('returns declared problems as safe typed errors without reparsing the response', async () => {
  updateApiOptions({
    fetch: () =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            code: 'WIDGET_NAME_CONFLICT',
            message: 'A widget already uses that name',
            requestId: 'request-2',
          }),
          {
            status: 409,
            headers: { 'content-type': 'application/json', 'retry-after': '2' },
          },
        ),
      ),
  });

  const error = await request(widgetContract, validOptions).catch((caught: unknown) => caught);

  expect(error).toBeInstanceOf(ApiRequestError);
  expect(error).toMatchObject({
    kind: 'api',
    message: 'API request failed (api HTTP 409 WIDGET_NAME_CONFLICT)',
    problem: {
      code: 'WIDGET_NAME_CONFLICT',
      message: 'A widget already uses that name',
      requestId: 'request-2',
    },
    retryAfterMs: 2_000,
    status: 409,
  });
  expect(hasApiProblemCode(error, widgetProblems.nameConflict)).toBe(true);
  expect(getUserFacingErrorMessage(error, 'Unable to save widget')).toBe(
    'A widget already uses that name',
  );
  expect((error as ApiRequestError).cause).toBeInstanceOf(Error);
});

test('treats a malformed failure body as an invalid response', async () => {
  updateApiOptions({
    fetch: () =>
      Promise.resolve(
        new Response(JSON.stringify({ message: 'database host leaked' }), {
          status: 409,
          headers: { 'content-type': 'application/json' },
        }),
      ),
  });

  const error = await request(widgetContract, validOptions).catch((caught: unknown) => caught);

  expect(error).toMatchObject({
    kind: 'invalid-response',
    message: 'API request failed (invalid-response HTTP 409)',
  });
  expect(getUserFacingErrorMessage(error, 'Unable to save widget')).toBe('Unable to save widget');
  expect(String(error)).not.toContain('database host leaked');
});

test('keeps a well-formed problem the contract has not declared for that status', async () => {
  updateApiOptions({
    fetch: () =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            code: 'WIDGET_ARCHIVED',
            message: 'This widget is archived',
            requestId: 'request-4',
          }),
          { status: 422, headers: { 'content-type': 'application/json' } },
        ),
      ),
  });

  const error = await request(widgetContract, validOptions).catch((caught: unknown) => caught);

  // 422 is undeclared, so the codes are not narrowed — but the failure is still
  // the API's own, and losing its code and copy would be worse than the drift.
  expect(error).toMatchObject({ kind: 'api', status: 422, problem: { code: 'WIDGET_ARCHIVED' } });
  expect(getUserFacingErrorMessage(error, 'Unable to save widget')).toBe('This widget is archived');
});

test('never presents platform problem copy to the user', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: 'UNAUTHORIZED',
          message: 'Missing user session',
          requestId: 'r2',
        }),
        { status: 401, headers: { 'content-type': 'application/json' } },
      ),
    )
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ code: 'INTERNAL_ERROR', message: 'upstream leaked', requestId: 'r3' }),
        { status: 500, headers: { 'content-type': 'application/json' } },
      ),
    );
  updateApiOptions({ fetch });

  for (const fallback of ['Unable to save widget', 'Unable to load widget']) {
    const error = await request(widgetContract, validOptions).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ kind: 'api' });
    expect(getUserFacingErrorMessage(error, fallback)).toBe(fallback);
  }
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('normalizes network failures and disables Ky retries', async () => {
  const cause = new TypeError('fetch failed');
  const fetch = vi.fn<typeof globalThis.fetch>(() => {
    return Promise.reject(cause);
  });
  updateApiOptions({ fetch });

  const error = await request(widgetContract, validOptions).catch((caught: unknown) => caught);

  expect(error).toMatchObject({ kind: 'network', message: 'API request failed (network)' });
  expect(getUserFacingErrorMessage(error, 'Unable to load widget')).toBe('Unable to load widget');
  expect((error as ApiRequestError).cause).toBeInstanceOf(Error);
  expect(fetch).toHaveBeenCalledOnce();
});

test('normalizes timeouts without exposing transport details', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>((input) => {
    const incoming = input instanceof Request ? input : new Request(input);
    return new Promise<Response>((_resolve, reject) => {
      incoming.signal.addEventListener(
        'abort',
        () => {
          reject(new Error('Request aborted', { cause: incoming.signal.reason }));
        },
        { once: true },
      );
    });
  });
  updateApiOptions({ fetch });

  const error = await request(widgetContract, { ...validOptions, ky: { timeout: 5 } }).catch(
    (caught: unknown) => caught,
  );

  expect(error).toMatchObject({ kind: 'timeout', message: 'API request failed (timeout)' });
  expect(fetch).toHaveBeenCalledOnce();
});

test('normalizes invalid success payloads instead of leaking validation details', async () => {
  updateApiOptions({
    fetch: () =>
      Promise.resolve(
        new Response(JSON.stringify({ widget: { id: 123, name: 'Coffee' } }), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        }),
      ),
  });

  const error = await request(widgetContract, validOptions).catch((caught: unknown) => caught);

  expect(error).toMatchObject({
    kind: 'invalid-response',
    message: 'API request failed (invalid-response HTTP 201)',
    status: 201,
  });
  expect((error as ApiRequestError).cause).toBeInstanceOf(z.ZodError);
});

test.for([200, 204])('rejects undeclared HTTP %i success', async (status) => {
  const unexpectedStatusOptions = {
    params: { id: 'widget-1' },
    headers: { 'x-request-id': 'request-1' },
    querystring: { tag: ['one'] },
    body: { name: 'Coffee' },
  };

  updateApiOptions({
    fetch: () =>
      Promise.resolve(
        new Response(
          status === 204 ? null : JSON.stringify({ widget: { id: 'widget-1', name: 'Coffee' } }),
          {
            status,
            headers: { 'content-type': 'application/json' },
          },
        ),
      ),
  });
  await expect(request(widgetContract, unexpectedStatusOptions)).rejects.toMatchObject({
    kind: 'invalid-response',
    message: `API request failed (invalid-response HTTP ${String(status)})`,
    status,
  });
});

test('parses an accepted response using its declared 202 schema', async () => {
  const accepted = defineContract('jobs', {
    method: 'post',
    response: { 202: z.object({ runId: z.string() }) },
  });
  updateApiOptions({
    fetch: () => Promise.resolve(Response.json({ runId: 'run-1' }, { status: 202 })),
  });

  const result: Promise<{ runId: string }> = request(accepted);
  await expect(result).resolves.toStrictEqual({ runId: 'run-1' });
});

test('rejects malformed JSON in a declared 202 response', async () => {
  const accepted = defineContract('jobs', {
    method: 'post',
    response: { 202: z.object({ runId: z.string() }) },
  });
  updateApiOptions({
    fetch: () =>
      Promise.resolve(
        new Response('{', { status: 202, headers: { 'content-type': 'application/json' } }),
      ),
  });

  await expect(request(accepted)).rejects.toMatchObject({
    kind: 'invalid-response',
    status: 202,
    diagnostics: { phase: 'malformed-json' },
  });
});

test('returns void for a real bodyless 204 without parsing JSON', async () => {
  const noContent = defineContract('widgets/:id', {
    method: 'delete',
    params: z.object({ id: z.string() }),
    response: { 204: z.void() },
  });
  updateApiOptions({ fetch: () => Promise.resolve(new Response(null, { status: 204 })) });

  const result: Promise<void> = request(noContent, { params: { id: 'widget-1' } });
  await expect(result).resolves.toBeUndefined();
  const wrappedResult: Promise<void> = makeRequest(noContent)({ params: { id: 'widget-2' } });
  await expect(wrappedResult).resolves.toBeUndefined();
});

test('makes every client-controlled object strict while response schemas remain allowlists', () => {
  expect(() => widgetContract.params.parse({ id: 'widget-1', injected: true })).toThrow(z.ZodError);
  expect(() =>
    widgetContract.headers.parse({ 'x-request-id': 'request-1', injected: 'secret' }),
  ).toThrow(z.ZodError);
  expect(() => widgetContract.querystring.parse({ tag: ['one'], injected: 'secret' })).toThrow(
    z.ZodError,
  );
  expect(() => widgetContract.body.parse({ name: 'Coffee', accessRole: 'admin' })).toThrow(
    z.ZodError,
  );

  expect(
    widgetContract.response[201].parse({
      widget: { id: 'widget-1', name: 'Coffee', encryptedToken: 'canary' },
      databaseDebug: 'canary',
    }),
  ).toStrictEqual({ widget: { id: 'widget-1', name: 'Coffee' } });
});

const emptyMutation = defineContract('widgets/:id', {
  method: 'delete',
  params: z.object({ id: z.string() }),
  response: { 204: z.void() },
});

// Compile-time: every explicitly declared error response must use the shared
// problem envelope. Oxlint type-checks this file.
// @ts-expect-error -- non-2xx schemas require code, message, and requestId.
defineContract('invalid-problem', {
  method: 'get',
  response: {
    200: z.object({ ok: z.literal(true) }),
    409: z.object({ message: z.string() }),
  },
});

// @ts-expect-error -- a contract must declare one success response.
defineContract('no-success', {
  method: 'get',
  response: { 404: z.object({ code: z.string(), message: z.string(), requestId: z.string() }) },
});

// @ts-expect-error -- multiple success statuses leave the default client response ambiguous.
defineContract('multiple-successes', {
  method: 'get',
  response: { 200: z.object({ ok: z.literal(true) }), 201: z.object({ ok: z.literal(true) }) },
});

// @ts-expect-error -- only 200, 201, 202, and 204 are supported success statuses.
defineContract('unsupported-success', {
  method: 'get',
  response: { 203: z.object({ ok: z.literal(true) }) },
});

// @ts-expect-error -- 204 has no JSON body.
defineContract('invalid-no-content', { method: 'delete', response: { 204: z.null() } });

// Compile-time: a mutation with no declared input must not force callers to pass
// a body. Oxlint type-checks this file, so a regression here fails `pnpm lint`.
const bodylessRequestOptions: RequestOptions<typeof emptyMutation> = { params: { id: 'widget-1' } };

test('materializes a strict empty body that tolerates a missing request body', () => {
  // Fastify hands the validator `null` for a request sent without a body, and
  // the client omits it entirely. Both absences must parse.
  expect(emptyMutation.body.parse(null)).toBeNull();
  expect(emptyMutation.body.parse(undefined)).toBeUndefined();
  expect(emptyMutation.body.parse({})).toStrictEqual({});
  // A body that *is* sent stays a strict disclosure allowlist.
  expect(() => emptyMutation.body.parse({ accessRole: 'admin' })).toThrow(z.ZodError);
  expect(bodylessRequestOptions.params).toStrictEqual({ id: 'widget-1' });
});

test('issues a mutation with no declared input as a request carrying no body', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
    const incoming = input instanceof Request ? input : new Request(input);
    expect(incoming.method).toBe('DELETE');
    expect(incoming.headers.get('content-type')).toBeNull();
    await expect(incoming.text()).resolves.toBe('');

    return new Response(null, { status: 204 });
  });
  updateApiOptions({ fetch });

  await expect(request(emptyMutation, { params: { id: 'widget-1' } })).resolves.toBeUndefined();
  expect(fetch).toHaveBeenCalledOnce();
});
