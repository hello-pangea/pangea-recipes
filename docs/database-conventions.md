# Database Conventions

How the PostgreSQL 18 schema in [`packages/database/prisma`](../packages/database/prisma) is named
and constrained. Follow it when adding or changing a model, and match the neighboring model file
when something is not covered here. Models are split by domain under
[`prisma/models`](../packages/database/prisma/models); confusing fields carry a `///` comment there,
which also appears in the generated client's types.

## Names

- Models are singular PascalCase and map to plural `snake_case` tables with `@@map`. Fields whose
  name has more than one word map to `snake_case` with `@map`.
- Enums are PascalCase and map to `snake_case` types with `@@map` (`RecipeBookRole` →
  `recipe_book_role`). Name an enum for its owner so it reads unambiguously in other files
  (`UserRole`, not `Role`).
- Join tables are named `<Owner><Child>` (`RecipeBookRecipe`, `RecipeBookMember`, `RecipeTag`).
- Put the unit in the name of every measured value: `prepTimeSeconds`, `proteinG`, `sodiumMg`.
  The same name is used end to end: database, Prisma, API contracts, and web.
- Ordered children use `position Int`, 0-based within their parent. Never use `order`, which is a
  reserved SQL word.
- Better Auth owns the field names in `auth.prisma` and the auth fields of `User`.

## Keys and ids

- Primary keys are `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`. uuidv7 is
  time-ordered, so new rows append to the index. Rows created before uuidv7 keep their v4 ids,
  so contracts validate ids with `z.uuid()`, never `z.uuidv4()`.
- Join tables use a composite `@@id` with no surrogate `id`. Put the column you list by first
  (`RecipeBookRecipe` is `[recipeBookId, recipeId]`), and add an `@@index` on the other column.
- A one-to-one child uses its parent's id as its key (`RecipeNutrition.recipeId`).

## Time

- Every `DateTime` is `@db.Timestamptz(3)`.
- Every table has `createdAt DateTime @default(now())`. Top-level rows that are edited also
  carry `updatedAt DateTime @default(now()) @updatedAt`, which Prisma sets on every update. Child
  rows that are rewritten with their parent (groups, ingredients, images) rely on the parent's
  `updatedAt`.
- A one-way flag that records when something happened is a nullable instant named for the event:
  `tryLaterAt`, `favoritedAt`, `claimedAt`.
- A lifecycle with more than two states is a `status` enum, plus an instant if needed
  (`RecipeImport.status`; `RecipeBookRequest.status` with `resolvedAt`). Don't model it as several
  mutually exclusive timestamps.

## Values

- Measurements (ingredient quantities, nutrition) are `Float`. Decimal precision isn't needed
  for cooking, and `Float` reads as a plain `number` in the client.
- Durations are whole seconds in an `Int`. Round anything converted from minutes.
- Units are free-form strings; the suggested values live in `@repo/features/units/contracts`.
- Tag names are trimmed and unique per user (`@@unique([userId, name])`).

## Relations

- Declare `onDelete` on every relation; never rely on Prisma's default.
  - `Cascade`: the child cannot outlive its parent (a user's recipes, tags, imports, and memberships;
    a recipe's groups, images, and links; a book's members, invites, and requests).
  - `SetNull`: an optional link that should survive the target (`Ingredient.canonicalIngredient`,
    `Image.user`, `RecipeImport.recipe`, `RecipeBookInvite.invitedByUser`).
  - `Restrict` is not used. Add it only with a comment explaining what must be deleted first.
- PostgreSQL does not index foreign keys. Every foreign key column must lead an `@@index`,
  `@@unique`, or `@@id`, so lookups and cascading deletes don't scan the table.
- Shape an index for the query that uses it (`@@index([userId, createdAt(sort: Desc)])` for
  "my recipes, newest first"; `@@index([recipeId, position])` for ordered children).
- `position` is not unique. A reorder updates rows one at a time (see `sync-recipe-groups.ts`),
  which would trip a unique index partway through. Order queries by `position` explicitly.

## Ownership

- A recipe belongs to its creator (`Recipe.userId`). Books share recipes through
  `RecipeBookRecipe`; removing a recipe from a book, or deleting a book, never deletes the recipe.
- Book access is modeled by:
  - `RecipeBookMember.role` (`owner`, `editor`, `viewer`)
  - `RecipeBook.visibility` (`public`, `private`)
  - pending `RecipeBookInvite`s keyed by lowercased email
  - `RecipeBookRequest`s, at most one `pending` per user and book (a partial unique index)

  The rules that read these rows live in
  `apps/api/src/features/recipe-books/recipe-book-roles.ts`; see the Recipe Book Access section of
  [`AGENTS.md`](../AGENTS.md).

- `Tag` rows belong to a user. The API only attaches a user's own tags to their recipes.
- `Image`, `Website`, and `CanonicalIngredient` rows are shared. `Image.userId` records the
  uploader but does not restrict use.

## Constraints Prisma cannot express

Write these in the migration SQL and mention them in the model's `///` comment. Prisma ignores
CHECK constraints, so they don't cause drift:

- `linked_recipes_not_self_check`: a recipe cannot link to itself.
- `recipe_book_requests_resolved_at_check`: `resolvedAt` is set exactly when `status` is not
  `pending`.

Partial indexes use the `partialIndexes` preview feature (`@@unique(..., where: raw("..."))`).
Prisma does diff those.

## Migrations

Self-hosters upgrade by applying migrations in order, so never edit, squash, or delete a committed
migration. Fix forward with a new one. Production applies migrations with `pnpm db:deploy`.

Checklist for every migration:

1. Change the models, then run `pnpm --filter @repo/database db:format` and
   `pnpm db:migrate --create-only --name <change>`.
2. Read the SQL before applying it. Prisma's footguns:
   - **Renames come out as DROP + ADD**, which loses the data. Rewrite them as
     `RENAME COLUMN`/`RENAME TO`/`RENAME VALUE`, and rename the column's constraints and indexes to
     the names Prisma expects (`<table>_<columns>_fkey`, `_key`, `_idx`, `_pkey`).
   - **A type change has no `USING` clause.** Converting `timestamp` to `timestamptz` must use
     `USING col AT TIME ZONE 'UTC'`, or values shift by the server's time zone.
   - **A new NOT NULL column without a default fails on a non-empty table.** Add it nullable,
     backfill it, then set NOT NULL.
   - **A new unique index fails on existing duplicates.** Deduplicate in the same migration first.
3. A migration file runs as one transaction, so a failure leaves the database unchanged. Keep a
   data change and the schema change it depends on in the same file.
4. Check that the migrations reproduce the schema exactly:

   ```sh
   pnpm --filter @repo/database exec prisma migrate diff \
     --from-config-datasource --to-schema prisma --exit-code
   ```

   Run it with `PG_DATABASE_URL` pointing at a database that has just had the migrations
   applied. It must print `No difference detected`.

5. Rehearse a data migration against a copy of a realistic database before deploying it. Use
   `CREATE DATABASE copy TEMPLATE source`, `pnpm db:deploy`, then check the migrated rows.
6. After renaming a column, search for the old name everywhere, including raw SQL, seeds, and
   test fixtures.
