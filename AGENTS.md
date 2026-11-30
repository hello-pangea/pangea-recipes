# Pangea Recipes Agent Guide

## Workspace

- Use pnpm `12.23.0`; pnpm installs the project's Node `^26.13.1` runtime as declared in `package.json`. Run commands from the repository root unless a command is explicitly filtered.
- This is a pnpm/Turborepo monorepo. Use `workspace:*` dependencies and package aliases instead of relative imports across workspaces.
- Install with `pnpm install`. Use `pnpm dev:setup` for initial database setup or `pnpm dev` when the database is already ready.
- Environment files are local and gitignored. Copy each workspace's `.env.example`; the defaults work against the Docker Compose database. Outside production only `PG_DATABASE_URL` and `BETTER_AUTH_SECRET` are required, and each provider (R2, OpenAI, Resend, Sentry, Google, Facebook) is optional as a whole group. Never commit secrets.
- The repository is public (AGPL) and self-hosted by others. Never squash or rewrite committed migrations, keep hostnames and origins configurable (`WEB_APP_URL`, `API_URL`), and treat the OpenAPI surface at `/openapi-docs` as public API: note breaking changes in the commit message.

## Ownership Boundaries

- [`apps/api`](apps/api) owns Fastify routes, authentication and authorization, provider integrations, and persistence orchestration.
- [`apps/web`](apps/web) owns TanStack Start routes and user-facing feature components. The UI is MUI today and will move to shadcn; do not rename or restructure MUI components unless the task requires it.
- [`packages/features`](packages/features) co-locates each feature's framework-free contracts and browser client. Import schemas, problems, domain types, and endpoint contracts from `@repo/features/<feature>/contracts`; import request functions, query keys/options, mutations, and cache helpers from `@repo/features/<feature>/client`. Shared primitives use `@repo/features/contracts` and `@repo/features/client`; development personas use `@repo/features/dev`. There is no root or mixed feature export.
- [`packages/database`](packages/database) owns Prisma models, migrations, and the exported database client. The development seed lives in [`apps/api/src/seed`](apps/api/src/seed) because it uses the API's own use cases.
- [`packages/email`](packages/email) owns email templates and rendering.

## Feature Changes

- Follow [`docs/feature-architecture.md`](docs/feature-architecture.md) and an existing neighboring feature before introducing a new structure.
- Before implementing a feature that spans contracts, API, persistence, or UI, identify its cross-layer invariants: who may read or change the data (see Recipe Book Access below), lifecycle cleanup, and asynchronous state transitions such as recipe imports.
- For an API capability, add one endpoint module under the feature's `contracts/`, add its corresponding request/query/mutation module under `client/`, name both for the operation, and export each explicitly from its boundary `index.ts`. Then implement the use case and route in [`apps/api/src/features`](apps/api/src/features), register a new route plugin in [`apps/api/src/server/routes.ts`](apps/api/src/server/routes.ts), and add the UI consumer and focused tests.
- Reuse contract schemas in route definitions so Zod remains the request/response boundary. Protected routes use the `verifySession` pre-handler and read the user with `requireUserId(request)`; admin-only routes use `verifyIsAdmin`.
- Declare exactly one success status per contract: `200` for a completed read or mutation returning useful state, `201` for a created resource, `202` for accepted work still pending, or `204: z.void()` for a completed operation with no useful body. Set the same status in the route; send no body for 204.
- Define every expected failure once in the owning feature's `<feature>-problems.ts` with `defineProblems`, build the contract's response map with `apiResponses`, and throw it from the route with `apiProblem`. Status, code, and default copy travel together, so never restate them at a call site.
- Keep React Query detail and list caches coherent after mutations. Match the neighboring feature's `cache.ts` helpers.
- Query-key factories and cache helpers are feature-owned client modules. Inside `packages/features`, a client module imports another feature's `../../<feature>/client/query-keys.ts` directly rather than its barrel, and `query-keys.ts` imports nothing at runtime. Web code imports keys from `@repo/features/<feature>/client`.
- Contract directories are runtime-framework-free: they may depend on Zod and other contract modules, but never on client directories, Ky, React Query, React, or UI packages. API code imports only `/contracts` surfaces; `pnpm check:api-runtime` fails if Ky or React Query reaches the API's production graph.
- Branch on problems with `hasApiProblemCode` and the same definition the route throws; never branch on error messages. Display typed API failures with `getUserFacingErrorMessage`; never render an arbitrary `Error.message`. Failed mutations already show a toast through the query client's `MutationCache`; a mutation that renders its own error sets `meta: { handlesError: true }`.
- Ky performs no retries. TanStack Query owns browser query retries through [`apps/web/src/lib/query-retry.ts`](apps/web/src/lib/query-retry.ts); SSR queries and mutations do not retry.

## API Feature Structure

Rationale, examples, and the canonical layout: [`docs/feature-architecture.md`](docs/feature-architecture.md).

- One flat directory per feature under [`apps/api/src/features`](apps/api/src/features). No layer subdirectories and no barrel `index.ts`. Name files and exported plugins after the entity in full: `recipe-books` holds `recipe-book-routes.ts` exporting `recipeBookRoutes`.
- One use case per file, `<verb>-<entity>.ts`, taking `(dependencies, input)`. Type dependencies as `Pick<AppServices, ...>` and pass `fastify.services` from the route. Do not import `prisma`, `config`, or an integration client at module scope in feature code; [`server/app-services.ts`](apps/api/src/server/app-services.ts) is the only place they are wired. `pnpm check:api-runtime` imports every route module with an empty environment to enforce this.
- Use cases return a discriminated union for expected outcomes (`{ kind: 'owner-required' }`); routes translate each actionable kind to one feature problem with `apiProblem`. Routes carry no Prisma queries and no business rules. Throw for faults.
- Send every response through the feature's `<entity>-projection.ts`, which owns the Prisma `select` and the serializer.
- Keep permission rules and calculations in pure, I/O-free modules with colocated tests (`recipe-book-roles.ts`, `recipe-flags.ts`, `canonical-ingredient-matching.ts`).
- Never `Promise.all` writes inside an interactive Prisma transaction; await them in order.
- Import across features and top-level directories with `#/`, and use relative paths only within one feature directory.

## Recipe Book Access

- A recipe belongs to the user who created it. Only that user may update or delete it. Anyone with the link may read a single recipe (`GET /recipes/:id` needs no session), but lists are scoped: `GET /recipes` returns the caller's recipes, or a book's recipes when the caller may read the book.
- A book's `visibility` is `public` or `private`. Any signed-in user may read a public book; only members may read a private one. A private book the caller cannot read answers `RECIPE_BOOK_NOT_FOUND`, never a 403, so its existence does not leak.
- Roles: viewers read and may leave; editors also edit the book, add and remove recipes, invite members, resolve join requests, and remove non-owners; owners also delete the book, grant `owner`, and remove owners. Resolve access with `authorizeRecipeBook` and the predicates in `recipe-book-roles.ts`; do not re-derive role checks in a use case.
- Invite emails and join requests are visible only to editors and owners; `serializeRecipeBook` takes the viewer's role and hides them from everyone else.
- Inviting an email without an account stores a `RecipeBookInvite`; Better Auth's user-created hook claims every unclaimed invite for that email. Email delivery is a notification: a failed send never fails the request.

## Recipe Imports

- `POST /recipe-imports` renders the page in Chromium, asks OpenAI for the recipe, and returns it for review without saving a recipe. `POST /recipe-imports/quick` records a `parsing` import, answers 202, then saves the recipe and marks the import `complete` or `failed` with user-facing copy.
- A site that blocks the browser raises `PageBlockedError` (`RECIPE_IMPORT_PAGE_BLOCKED`). Without OpenAI credentials, imports fail immediately with `PROVIDER_NOT_CONFIGURED`.
- Imports fetch arbitrary URLs from the server. Treat any change to URL validation or browser navigation as security-sensitive.

## Database Changes

- Prisma models are split by domain under [`packages/database/prisma/models`](packages/database/prisma/models). Add schema changes to the owning model file and follow [`docs/database-conventions.md`](docs/database-conventions.md).
- Generate the client with `pnpm db:generate`; format the schema with `pnpm --filter @repo/database db:format`. Create development migrations with `pnpm db:migrate --create-only --name <change>`, then review and hand-edit the SQL before applying and committing it. Follow the migration checklist in the conventions doc: Prisma writes renames as DROP + ADD (data loss) and type changes without `USING`.
- Every relation declares `onDelete`, every foreign key is indexed, and ids are uuidv7 (contracts use `z.uuid()`, never `z.uuidv4()`). The database requires PostgreSQL 18.
- After renaming a column, search for the old name, including raw SQL: Prisma accepts stale keys in inline `select` and `data` arguments without a type error.

## Generated Files

- Do not edit [`apps/web/src/routeTree.gen.ts`](apps/web/src/routeTree.gen.ts) (TanStack Router) or `packages/database/src/generated-prisma-client` (Prisma).
- Do not edit build outputs such as `dist/`, `.output/`, or `.turbo/`.

## Validation

- Before declaring a feature complete, review the changed diff against the request and identified invariants; address findings, then rerun focused validation.
- Run `pnpm lint` after code changes. Oxlint reports TypeScript diagnostics alongside the repository's other lint rules. Never run `tsc` directly.
- Run `pnpm format:check` when checking formatting.
- Agents should prefer `pnpm lint --format=agent`, `pnpm test -- --reporter=agent`, `pnpm test:integration -- --reporter=agent`, and `pnpm test:e2e -- --reporter=line`. Do not put `--` before Oxlint flags.
- Do not build projects as routine validation. Run a build only when the task concerns build, bundling, or deployment behavior.
- Run all fast Vitest suites with `pnpm test` (no Docker needed; the web component project needs Chromium: `pnpm --filter web exec playwright install chromium`). For one workspace or file, use `pnpm exec turbo run test --filter=api -- src/path/to/file.test.ts --reporter=agent`.
- Use `pnpm test:integration` for real-PostgreSQL Fastify tests and `pnpm test:e2e` for Playwright. Both need the test database: `docker compose --profile test up -d postgres_test`, then `export PG_TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5434/pangearecipes_test`. The harness refuses any database whose name does not end in `_test`, that equals `PG_DATABASE_URL`, or that is not local outside CI.
- End-to-end tests run their own servers on ports 3100 (web) and 3101 (API), so a running `pnpm dev` is never reused.
- Use `pnpm check` for formatting, lint, the API runtime checks, and fast tests. Use `pnpm check:all` only when the task needs the complete local equivalent of CI.

## Test Design

- Put pure calculations and rules in colocated `*.test.ts` Node tests. Test HTTP validation, authentication, authorization, serialization, and persistence in `*.integration.test.ts`. Run user-visible component behavior in Chromium as `*.test.tsx` with Vitest Browser locators; reserve `*.spec.ts` for full-stack Playwright.
- A bug fix must include a regression test at the lowest layer that reproduces the real failure. Every authenticated data route needs unauthenticated and cross-user (or cross-role) cases. Assert the exact status and problem code on expected API failures.
- API integration tests use [`apps/api/src/test/test-app.ts`](apps/api/src/test/test-app.ts) (`createTestApp`, `signIn` through the real Better Auth endpoint) and the fixtures in [`apps/api/src/test/database.ts`](apps/api/src/test/database.ts). Web component tests use [`apps/web/src/test/render.tsx`](apps/web/src/test/render.tsx) and the MSW worker in [`apps/web/src/test/server.ts`](apps/web/src/test/server.ts); unhandled requests and `console.error` fail the test.
- Use deterministic fixtures. Automated tests must not use real delays, live provider calls, or production secrets; providers are left unconfigured in tests and fail loudly if touched.
- Use Vitest's `expect`, prefer `toStrictEqual` for object equality, and assert observable behavior and persisted or cached state rather than snapshots.

## TanStack Query Client Conventions

- Each feature exports one key factory from `client/query-keys.ts`, rooted at the feature name (`['recipes', 'detail', id]`). Use typed `queryOptions().queryKey` for exact cache reads and writes.
- Read query functions forward `{ signal }` as `ky: { signal }`.
- Each mutation exports an options factory built with `mutationOptions` and a thin hook. The factory owns the mutation key and all cache writes; callers pass only presentation callbacks (`useCreateRecipe({ onSuccess })`).
- Write the confirmed response into the cache, then invalidate dependent queries. Optimistic UI reads pending mutation variables (`usePendingRecipeDeletions`, `useSignedInUser`) over confirmed data instead of writing the cache and rolling back.
