# Feature Architecture

How shared feature contracts and clients in [`packages/features`](../packages/features) and API
implementations in [`apps/api/src/features`](../apps/api/src/features) are structured, and why.
Follow this for new features and when extending existing ones. The examples use the real
`recipe-books` feature.

The same structure is used in Meadowlark, so moving between the two codebases needs no relearning.

## Shared feature package

Contracts and browser clients stay physically adjacent while exposing different runtime boundaries:

```text
packages/features/src/recipe-books/
  contracts/
    recipe-book.ts                 # shared entity schemas and domain types
    recipe-book-problems.ts        # canonical expected failures
    update-recipe-book.ts          # one HTTP endpoint contract per operation module
    index.ts                       # explicit named contract exports
  client/
    update-recipe-book.ts          # request + mutation for the same operation
    query-keys.ts                  # runtime-import-free, feature-owned keys
    cache.ts                       # pure cache functions accepting QueryClient
    index.ts                       # explicit named client exports
```

Use the narrow public surface that owns the symbol:

```ts
import { getUserFacingErrorMessage } from '@repo/features/client';
import { apiProblems } from '@repo/features/contracts';
import { useUpdateRecipeBook } from '@repo/features/recipe-books/client';
import {
  recipeBookProblems,
  updateRecipeBookContract,
} from '@repo/features/recipe-books/contracts';
```

There is no `@repo/features` root export and no mixed `@repo/features/<feature>` export. Public
indexes use named exports, never `export *`, so ownership stays visible.

Contract modules own the only copy of schemas, problems, and HTTP contracts. They are
framework-free and may not import `client/`, Ky, React Query, React, or UI modules
(`contracts-boundary.test.ts` enforces this). Client modules execute their sibling contract
through the typed request adapter in [`client/request.ts`](../packages/features/src/client/request.ts);
they do not copy schemas. Ky and React Query are optional peers hosted by the web app, so the API
never installs them.

Shared domain helpers live with the feature that owns them and are exported from its contracts:
unit options, fractions, and step snapping from `units/contracts`; tags from `recipes/contracts`;
empty-string helpers from the shared `contracts`.

Feature clients reference each other in both directions (adding a recipe to a book invalidates the
recipe; deleting a recipe invalidates books), so cross-feature imports skip the barrel:

```ts
// inside packages/features, from a client module
import { recipeKeys } from '../../recipes/client/query-keys.ts'; // leaf module
// not '../../recipes/client/index.ts', which would make the two barrels cycle
```

This is safe only because every `query-keys.ts` imports nothing at runtime
(`client-boundary.test.ts` enforces it). An import into another feature's `client/` directory may
target `query-keys.ts` and nothing else.

The endpoint workflow is: define the contract and expected problems, add the matching client request
and query/mutation, export both explicitly, implement the API use case and route, add the UI
consumer, then cover the route, the cache behavior, and any pure rules at their owning layers.

## Directory layout

One flat directory per feature. No layer subdirectories and no barrel `index.ts`:

```text
apps/api/src/features/recipe-books/
  recipe-book-routes.ts                # HTTP only: auth, result kind -> problem, serialization
  recipe-book-projection.ts            # Prisma select + response serializer
  recipe-book-roles.ts                 # pure permission rules
  recipe-book-roles.test.ts            # colocated test for the pure module
  authorize-recipe-book.ts             # shared access check (a helper, not a use case)
  update-recipe-book.ts                # one use case per file, named <verb>-<entity>.ts
  delete-recipe-book.ts
  recipe-books.integration.test.ts     # the feature's routes against real PostgreSQL
```

Name files after the entity in full: `recipe-books` holds `recipe-book-routes.ts` exporting
`recipeBookRoutes`, registered in [`server/routes.ts`](../apps/api/src/server/routes.ts).

## Use cases

Every operation is one exported async function in its own file, taking dependencies first and input
second:

```ts
export async function deleteRecipeBook(
  { database }: Pick<AppServices, 'database'>,
  { recipeBookId, userId }: { recipeBookId: string; userId: string },
) {
  const authorization = await authorizeRecipeBook(
    { database },
    { recipeBookId, userId, requires: 'owner' },
  );
  if (authorization.kind !== 'authorized') return authorization;

  await database.recipeBook.delete({ where: { id: recipeBookId } });

  return { kind: 'deleted' } as const;
}
```

Rules:

- **Declare dependencies as `Pick<AppServices, ...>`.** [`AppServices`](../apps/api/src/server/app-services.ts)
  holds the database, Better Auth, storage, OpenAI, email, the browser, the clock, and the parsed
  config. Do not import `prisma`, `config`, or an integration client at module scope. Tests replace
  services through `createServer({ services })`, and `pnpm check:api-runtime` imports every route with
  an empty environment, which fails if a route module reads config at import time.
- **Return a discriminated union for expected outcomes; throw for faults.** `{ kind: 'owner-required' }`
  keeps HTTP status selection in the route, and adding a kind makes every route that ignores it fail to
  compile.
- **A kind must be something the caller can act on.** If the only honest answer is "something broke",
  throw and let it surface as a 500.
- **One outcome needs no union.** A lookup returns the row or `null` directly.
- **Shared queries get a `find-<entity>.ts`** with the same `(dependencies, input)` shape. They decide
  nothing and no route calls them alone.
- **Never `Promise.all` writes inside an interactive transaction.** Await them in order.

## Routes

Route handlers resolve the user, call one use case, translate result kinds to problems, and serialize.
Business rules and Prisma queries do not belong here:

```ts
const result = await deleteRecipeBook(services, {
  recipeBookId: request.params.id,
  userId: requireUserId(request),
});

if (result.kind !== 'deleted') throw recipeBookAccessProblem(result);

return reply.code(204).send();
```

Spread the contract into the route schema so Zod stays the single request/response boundary. A
mutation that takes no input of its own declares no `body`; `defineContract` then supplies a strict
empty body that tolerates a request without one.

### Success responses

Each contract declares exactly one success status: 200 for a completed read or mutation with useful
state, 201 when a resource was created, 202 when the outcome is still pending (quick recipe imports),
and `204: z.void()` with `reply.code(204).send()` for a completed operation with no useful body. The
client infers its return type from the contract and rejects any other success status.

### HTTP error contracts

Every non-2xx response is `{ code, message, requestId }`. HTTP status is the coarse category; `code`
is the stable value callers branch on.

```ts
export const recipeBookProblems = defineProblems({
  ownerRequired: {
    code: 'RECIPE_BOOK_OWNER_REQUIRED',
    message: 'Only an owner of this recipe book can do that',
    statusCode: 403,
  },
});

export const deleteRecipeBookContract = defineContract('recipe-books/:id', {
  method: 'delete',
  params: z.object({ id: z.uuidv4() }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [recipeBookProblems.recipeBookNotFound, recipeBookProblems.ownerRequired],
    success: { 204: z.void() },
  }),
});
```

- `base` is the platform group matching the route: `sessionQueryErrorResponses` /
  `sessionMutationErrorResponses` for signed-in routes, `optionalSessionQueryErrorResponses` for public
  reads such as a shared recipe.
- Feature problems carry presentable copy; platform codes (`UNAUTHORIZED`, `FORBIDDEN`,
  `NOT_FOUND`, ...) do not, so `getUserFacingErrorMessage` falls back to the caller's copy for them.
- `PROVIDER_NOT_CONFIGURED` (503) is thrown by the stand-in clients for unconfigured providers in
  local development; its message names the missing settings.
- The [security error handler](../apps/api/src/server/security-error-handler.ts) serializes every
  failure, hides detail on 5xx, captures unexpected failures in Sentry, and logs when a route throws a
  code its contract does not declare.

## Projections

Every response goes through the feature's `<entity>-projection.ts`, which owns the Prisma `select`
and the serializer. Serializers decide what a viewer may see: `serializeRecipeBook(book, role)`
returns invites and join requests only to editors and owners. Response schemas also strip unknown
fields, but the projection is where disclosure is decided.

## Pure domain modules

Permission rules, flag transitions, and matching logic are pure functions in their own modules with
colocated tests: `recipe-book-roles.ts`, `recipe-flags.ts`, `canonical-ingredient-matching.ts`. A
rule the web app also needs belongs in the feature's contracts instead.

## Tests

| Layer                              | File                              | Runs in                                     |
| ---------------------------------- | --------------------------------- | ------------------------------------------- |
| Pure rules and calculations        | `*.test.ts` beside the module     | Node                                        |
| Routes, authorization, persistence | `<feature>.integration.test.ts`   | Node + PostgreSQL (`pnpm test:integration`) |
| Components and mutation hooks      | `*.test.tsx` beside the component | Chromium + MSW (`pnpm test`)                |
| Full-stack workflows               | `apps/web/e2e/*.spec.ts`          | Playwright (`pnpm test:e2e`)                |

Every authenticated route needs an unauthenticated case and a cross-user or insufficient-role case
that asserts the exact status and problem code and checks that nothing changed.

## TanStack Query client conventions

```ts
const updateRecipeBook = makeRequest(updateRecipeBookContract, { select: (res) => res.recipeBook });

export function updateRecipeBookMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof updateRecipeBook>,
) {
  return mutationOptions({
    mutationKey: recipeBookKeys.mutations.update,
    ...config,
    mutationFn: updateRecipeBook,
    onSuccess: async (recipeBook, ...args) => {
      cacheRecipeBook(queryClient, recipeBook);
      await config?.onSuccess?.(recipeBook, ...args);
    },
  });
}

export function useUpdateRecipeBook(config?: MutationConfig<typeof updateRecipeBook>) {
  return useMutation(updateRecipeBookMutationOptions(useQueryClient(), config));
}
```

- The factory owns the mutation key and every cache write; callers pass presentation callbacks only.
- Write the confirmed response, then invalidate what summarizes it.
- Optimistic UI reads pending mutation variables (`usePendingMutationVariables`) over confirmed data:
  `useSignedInUser` applies pending preference updates, and recipe lists hide recipes whose deletion is
  pending. A failure simply stops being pending, so there is nothing to roll back.
- Read queries forward `{ signal }` as `ky: { signal }`.
