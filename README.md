<p align="center">
  <img alt="Pangea Recipes" src="./assets/pangea-recipes-banner.png" width="800" />
</p>

<p align="center">
  <a href="https://github.com/hello-pangea/pangea-recipes/blob/main/LICENSE"><img src="https://img.shields.io/github/license/hello-pangea/pangea-recipes" /></a>
  <a href="https://pangearecipes.com/"><img src="https://img.shields.io/badge/demo-online-brightgreen" /></a>
  <a href="https://pangearecipes.com/openapi-docs"><img src="https://img.shields.io/badge/docs-OpenApi-blue" /></a>
</p>

# Pangea Recipes

A modern, open source recipe manager focused on privacy, collaboration, and ease of use. This app makes it easy to import, create, and organize your recipes. You can share recipes and collaborate on recipe books with friends and family. Never forget another recipe.

[**Website →**](https://pangearecipes.com/)

[Demo recipe](https://pangearecipes.com/app/shared-recipes/d4dff988-6617-4aa0-800b-52eb03a6f4b6)

[OpenApi Docs](https://pangearecipes.com/openapi-docs/)

![Screenshot of Pangea Recipes](/assets/pangea-recipes.png)

## Project status

Pangea Recipes is in active development! It's ready for use if you're ok with a limited feature set. Developers should expect breaking changes to the api.

## Key features

- 🔗 Import recipes by url
- 📖 Organize recipes into recipe books
- 😊 Easy sharing for recipes and recipe books
- 🤝 Collaborate on recipe books with friends and family
- ⌚ Save for later
- 💻 100% open source, 100% TypeScript
- 🌐 [REST-ish api](https://pangearecipes.com/openapi-docs/)

## Built with

- [Fastify](https://fastify.dev/)
- [Prisma and Postgres](https://www.prisma.io/)
- [React and React Compiler](https://react.dev/)
- [MUI](https://mui.com/)
- [TanStack Query, Router, Start, and Form](https://tanstack.com/)
- [Better Auth](https://www.better-auth.com/)
- [Vite](https://vite.dev/)
- [Turborepo](https://turbo.build/repo)

## Getting started

### Prerequisites

- Node.js 26 (pnpm installs the exact version declared in `package.json`)
- pnpm 12 (`corepack enable`)
- Docker, for the local PostgreSQL 18 database

### Quick start

```sh
git clone https://github.com/hello-pangea/pangea-recipes.git
cd pangea-recipes
corepack enable
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp packages/database/.env.example packages/database/.env
pnpm dev:setup # start Postgres, apply migrations, and seed test accounts
pnpm dev       # start the API (3001), web app (3000), and email build
```

The example environment files work as they are. Locally, only the database URL and an auth secret
are required: image storage (Cloudflare R2), recipe import (OpenAI), email (Resend), Sentry, and
Google/Facebook sign-in are each optional. Without Resend, emails and their links are printed to the
API log; features that need a missing provider answer with a message naming the settings to add.

## Commands

Run commands from the repository root unless the command includes an explicit workspace filter.

| Command                 | Purpose and prerequisites                                                                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev:setup`        | Start the development database, apply migrations, and seed it. This replaces all local database data.                                                             |
| `pnpm db:seed`          | Wipe the local development database and recreate the test accounts below. Refuses any non-localhost database.                                                     |
| `pnpm dev`              | Start the API, web app, and email package watcher in Turbo's interactive UI. The database must already be ready.                                                  |
| `pnpm check`            | Run formatting, lint and type diagnostics, the API runtime checks, and all fast tests.                                                                            |
| `pnpm check:all`        | Run the complete local CI sequence, including build, coverage, PostgreSQL integration tests, and Playwright tests. Requires the test database and Chromium below. |
| `pnpm test`             | Run all fast workspace tests. Use `pnpm exec turbo run test --filter=web` for one workspace.                                                                      |
| `pnpm test:integration` | Run API integration tests against `PG_TEST_DATABASE_URL`.                                                                                                         |
| `pnpm test:e2e`         | Run the Playwright workflows against `PG_TEST_DATABASE_URL`.                                                                                                      |
| `pnpm build`            | Build all production bundles.                                                                                                                                     |
| `pnpm db:migrate`       | Create a development Prisma migration. Review and commit it.                                                                                                      |
| `pnpm db:studio`        | Open Prisma Studio for the development database.                                                                                                                  |
| `pnpm email:preview`    | Start the React Email preview server on port 3002.                                                                                                                |
| `pnpm clean`            | Remove generated and build artifacts, keeping installed dependencies.                                                                                             |
| `pnpm clean:all`        | Also remove every `node_modules`; run `pnpm install` afterward.                                                                                                   |

## Local test accounts

`pnpm db:seed` truncates every table in the local development database and creates these verified
users, who all sign in with the password `pangea-dev`. In development the sign-in page also lists
them for one-click sign-in.

| User         | Email                      | Scenario                                                                                      |
| ------------ | -------------------------- | --------------------------------------------------------------------------------------------- |
| Avery Stone  | `avery@pangearecipes.test` | Owns five recipes, the shared book "Weeknight Dinners", and the private book "Weekend Baking" |
| Blake Rivera | `blake@pangearecipes.test` | Editor of "Weeknight Dinners", with one recipe of their own                                   |
| Casey Kim    | `casey@pangearecipes.test` | Viewer of "Weeknight Dinners", with a pending request to join "Weekend Baking"                |
| Dana Park    | `dana@pangearecipes.test`  | Zero state: no recipes or books                                                               |

`invitee@pangearecipes.test` has a pending invite to "Weeknight Dinners" but no account; signing up
with that address claims it. The scenario lives in `apps/api/src/seed/`, and the personas in
`packages/features/src/dev/` so the seed and the sign-in picker share one list.

## Testing

Install Chromium once with `pnpm --filter web exec playwright install chromium`. `pnpm test` runs the
API, shared-package, email, and real-browser component tests without Docker.

Integration and end-to-end tests use a separate, disposable PostgreSQL database:

```sh
docker compose --profile test up -d postgres_test
export PG_TEST_DATABASE_URL='postgresql://postgres:postgres@localhost:5434/pangearecipes_test'
pnpm test:integration
pnpm test:e2e
```

The harness refuses to reset a database unless its name ends in `_test`, it differs from
`PG_DATABASE_URL`, and it is local outside CI. End-to-end tests start their own servers on ports
3100 and 3101, so they never reuse a running `pnpm dev`.

## Contributing

[`AGENTS.md`](AGENTS.md) is the working guide for this repository, for people and coding agents alike:
ownership boundaries, the feature workflow, recipe book access rules, and validation commands.
[`docs/`](docs) explains the feature architecture, database conventions, and error monitoring.

## Apps

### [api](/apps/api/)

REST-ish api made with Fastify

### [web](/apps/web/)

Web app made with TanStack Start, React, and MUI

## Acknowledgements

Pangea Recipes is a new project focused on simplicity. As such, it is lacking _many_ features which other amazing recipe managers provide (and which you should totally check out!)

###### [Tandoor Recipes](https://github.com/TandoorRecipes/recipes)

> Application for managing recipes, planning meals, building shopping lists and much much more!

###### [Mealie](https://github.com/mealie-recipes/mealie)

> Mealie is a self hosted recipe manager and meal planner with a RestAPI backend and a reactive frontend application built in Vue for a pleasant user experience for the whole family. Easily add recipes into your database by providing the url and mealie will automatically import the relevant data or add a family recipe with the UI editor

## License

This project is licensed under the [GNU AGPLv3](./LICENSE).
