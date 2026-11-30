# Database Conventions

How the PostgreSQL schema in [`packages/database/prisma`](../packages/database/prisma) is named and
constrained today. Follow it when adding or changing a model, and match the neighboring model file
when something is not covered here. Models are split by domain under
[`prisma/models`](../packages/database/prisma/models).

## Tables and keys

- Models are singular PascalCase and map to plural `snake_case` tables with `@@map`. Every field whose
  name has more than one word maps to `snake_case` with `@map`.
- Primary keys are `id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid`, so
  contracts validate ids with `z.uuidv4()`. Pivot tables use a composite `@@id`
  (`RecipesOnRecipeBooks`, `RecipeBookMember`).
- Every table has `createdAt DateTime @default(now()) @map("created_at")`. Tables whose rows are
  edited also carry `updatedAt`.
- Better Auth owns the field names in `auth.prisma` and the auth fields of `User`.

## Ownership

- A recipe belongs to the user who created it (`Recipe.userId`). Books share recipes through
  `RecipesOnRecipeBooks`; removing a recipe from a book or deleting a book never deletes the recipe.
- Book access is modeled by `RecipeBookMember.role` (`owner`, `editor`, `viewer`), pending
  `RecipeBookInvite`s keyed by email, and `RecipeBookRequest`s from users asking to join. The rules that
  read these rows live in `apps/api/src/features/recipe-books/recipe-book-roles.ts`; see the Recipe
  Book Access section of [`AGENTS.md`](../AGENTS.md).
- `Image`, `Tag`, `Website`, and `CanonicalIngredient` rows are shared, not user-owned.

## Values

- Instants are `DateTime` (`timestamp(3)` without a time zone, as Prisma's default). State flags that
  record when something happened are nullable instants named for the event: `tryLaterAt`,
  `favoritedAt`, `claimedAt`, `acceptedAt`, `declinedAt`.
- Durations are integer seconds (`prepTime`, `cookTime`).
- Ingredient quantities and nutrition values are `Decimal`; serializers convert them with
  `toNumber()`.
- Units are free-form strings; the suggested values live in `@repo/features/units/contracts`.

## Relations

- Children that cannot outlive their parent declare `onDelete: Cascade` (ingredient groups,
  instructions, memberships, invites, requests).
- Optional links that should survive the target's deletion use Prisma's default (`SetNull` for
  optional relations), for example `Ingredient.canonicalIngredient`.
- A required relation without `onDelete` restricts deletion; delete its children first in the same
  transaction (see `delete-canonical-ingredient.ts`).

## Migrations

- Create migrations with `pnpm db:migrate`, review the SQL, and commit it. Production applies them
  with `pnpm db:deploy`.
- Self-hosters upgrade by applying migrations in order, so never edit, squash, or delete a committed
  migration. Fix forward with a new one.
