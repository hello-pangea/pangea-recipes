-- Schema foundation: consistent names, timestamptz instants, uuidv7 ids, explicit delete rules,
-- indexed foreign keys, per-user tags, ordered recipe images, linked recipes keyed by recipe id, and
-- a status for recipe book requests. See docs/database-conventions.md.
--
-- Hand-written: Prisma generates DROP + ADD for renames, which would lose data. PostgreSQL runs the
-- whole file as one transaction, so a failure leaves the database unchanged.
-- Requires PostgreSQL 18 for uuidv7().

-- Enums: snake_case type names, a spelling fix, and the new request status ----------------------

ALTER TYPE "Role" RENAME TO "recipe_book_role";
ALTER TYPE "RecipeBookAccess" RENAME TO "recipe_book_visibility";
ALTER TYPE "AccessRole" RENAME TO "user_role";
ALTER TYPE "ThemePreference" RENAME TO "theme_preference";
ALTER TYPE "AccentColor" RENAME TO "accent_color";
ALTER TYPE "UnitsPreference" RENAME TO "units_preference";
ALTER TYPE "RecipeImportStatus" RENAME TO "recipe_import_status";
ALTER TYPE "accent_color" RENAME VALUE 'fuschia' TO 'fuchsia';

CREATE TYPE "recipe_book_request_status" AS ENUM ('pending', 'accepted', 'declined');

-- Instants become timestamptz. Prisma stored them as UTC wall-clock time, so they are read as UTC
-- explicitly; a bare type change would use the session time zone and could shift every value.
-- New ids are time-ordered uuidv7; existing v4 ids stay valid.

DO $$
DECLARE
  col record;
BEGIN
  FOR col IN
    SELECT table_name, column_name
      FROM information_schema.columns
     WHERE table_schema = current_schema()
       AND table_name <> '_prisma_migrations'
       AND data_type = 'timestamp without time zone'
  LOOP
    EXECUTE format(
      'ALTER TABLE %I ALTER COLUMN %I TYPE TIMESTAMPTZ(3) USING %I AT TIME ZONE ''UTC''',
      col.table_name, col.column_name, col.column_name
    );
  END LOOP;

  FOR col IN
    SELECT table_name, column_name
      FROM information_schema.columns
     WHERE table_schema = current_schema()
       AND column_default = 'gen_random_uuid()'
  LOOP
    EXECUTE format(
      'ALTER TABLE %I ALTER COLUMN %I SET DEFAULT uuidv7()',
      col.table_name, col.column_name
    );
  END LOOP;
END
$$;

-- Column renames ------------------------------------------------------------------------------

ALTER TABLE "users" RENAME COLUMN "access_role" TO "role";
ALTER TABLE "recipe_books" RENAME COLUMN "access" TO "visibility";
ALTER TABLE "recipes" RENAME COLUMN "prep_time" TO "prep_time_seconds";
ALTER TABLE "recipes" RENAME COLUMN "cook_time" TO "cook_time_seconds";

-- "order" is a reserved word.
ALTER TABLE "ingredient_groups" RENAME COLUMN "order" TO "position";
ALTER TABLE "ingredients" RENAME COLUMN "order" TO "position";
ALTER TABLE "instruction_groups" RENAME COLUMN "order" TO "position";
ALTER TABLE "instructions" RENAME COLUMN "order" TO "position";

-- updated_at on edited top-level rows, backfilled with the creation time ------------------------

ALTER TABLE "recipes" ADD COLUMN "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "recipe_books" ADD COLUMN "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "recipe_imports" ADD COLUMN "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "recipe_nutrition" ADD COLUMN "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "canonical_ingredients" ADD COLUMN "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "recipes" SET "updated_at" = "created_at";
UPDATE "recipe_books" SET "updated_at" = "created_at";
UPDATE "recipe_imports" SET "updated_at" = "created_at";
UPDATE "recipe_nutrition" SET "updated_at" = "created_at";
UPDATE "canonical_ingredients" SET "updated_at" = "created_at";

-- Measurements become double precision (Prisma Float) -----------------------------------------

ALTER TABLE "ingredients" ALTER COLUMN "quantity" SET DATA TYPE DOUBLE PRECISION;
ALTER TABLE "recipe_nutrition"
  ALTER COLUMN "total_fat_g" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "unsaturated_fat_g" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "saturated_fat_g" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "trans_fat_g" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "carbs_g" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "protein_g" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "fiber_g" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "sugar_g" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "sodium_mg" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "iron_mg" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "calcium_mg" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "potassium_mg" SET DATA TYPE DOUBLE PRECISION,
  ALTER COLUMN "cholesterol_mg" SET DATA TYPE DOUBLE PRECISION;

-- recipes_on_recipe_books -> recipe_book_recipes, keyed book-first for book listings -------------

ALTER TABLE "recipes_on_recipe_books" RENAME TO "recipe_book_recipes";
ALTER TABLE "recipe_book_recipes"
  RENAME CONSTRAINT "recipes_on_recipe_books_recipe_book_id_fkey" TO "recipe_book_recipes_recipe_book_id_fkey";
ALTER TABLE "recipe_book_recipes"
  RENAME CONSTRAINT "recipes_on_recipe_books_recipe_id_fkey" TO "recipe_book_recipes_recipe_id_fkey";
ALTER TABLE "recipe_book_recipes"
  DROP CONSTRAINT "recipes_on_recipe_books_pkey",
  ADD CONSTRAINT "recipe_book_recipes_pkey" PRIMARY KEY ("recipe_book_id", "recipe_id");
CREATE INDEX "recipe_book_recipes_recipe_id_idx" ON "recipe_book_recipes"("recipe_id");

-- Recipe images: ordered by position (0 is the cover); the unused favorite flag is folded in -----

ALTER TABLE "recipe_images" ADD COLUMN "position" INTEGER;
UPDATE "recipe_images" AS image
   SET "position" = ranked."position"
  FROM (
    SELECT "id",
           row_number() OVER (
             PARTITION BY "recipe_id"
             ORDER BY "favorite" IS TRUE DESC, "created_at", "id"
           ) - 1 AS "position"
      FROM "recipe_images"
  ) AS ranked
 WHERE image."id" = ranked."id";
ALTER TABLE "recipe_images" ALTER COLUMN "position" SET NOT NULL;
ALTER TABLE "recipe_images"
  DROP CONSTRAINT "recipe_images_pkey",
  DROP COLUMN "id",
  DROP COLUMN "favorite",
  ADD CONSTRAINT "recipe_images_pkey" PRIMARY KEY ("recipe_id", "image_id");
DROP INDEX "recipe_images_recipe_id_image_id_key";
ALTER TABLE "recipe_images"
  DROP CONSTRAINT "recipe_images_image_id_fkey",
  ADD CONSTRAINT "recipe_images_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "recipe_images_image_id_idx" ON "recipe_images"("image_id");

-- Linked recipes: one row per (recipe, linked recipe), ordered, never a self-link ---------------

ALTER TABLE "linked_recipes" RENAME COLUMN "linked_recipe" TO "linked_recipe_id";
DELETE FROM "linked_recipes" WHERE "recipe_id" = "linked_recipe_id";
DELETE FROM "linked_recipes" AS later
 USING "linked_recipes" AS earlier
 WHERE later."recipe_id" = earlier."recipe_id"
   AND later."linked_recipe_id" = earlier."linked_recipe_id"
   AND (later."created_at", later."id") > (earlier."created_at", earlier."id");
ALTER TABLE "linked_recipes" ADD COLUMN "position" INTEGER;
UPDATE "linked_recipes" AS link
   SET "position" = ranked."position"
  FROM (
    SELECT "id",
           row_number() OVER (PARTITION BY "recipe_id" ORDER BY "created_at", "id") - 1 AS "position"
      FROM "linked_recipes"
  ) AS ranked
 WHERE link."id" = ranked."id";
ALTER TABLE "linked_recipes" ALTER COLUMN "position" SET NOT NULL;
ALTER TABLE "linked_recipes"
  DROP CONSTRAINT "linked_recipes_pkey",
  DROP COLUMN "id",
  ADD CONSTRAINT "linked_recipes_pkey" PRIMARY KEY ("recipe_id", "linked_recipe_id"),
  DROP CONSTRAINT "linked_recipes_linked_recipe_fkey",
  ADD CONSTRAINT "linked_recipes_linked_recipe_id_fkey" FOREIGN KEY ("linked_recipe_id") REFERENCES "recipes"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "linked_recipes_not_self_check" CHECK ("recipe_id" <> "linked_recipe_id");
CREATE INDEX "linked_recipes_linked_recipe_id_idx" ON "linked_recipes"("linked_recipe_id");

-- Recipe nutrition: one row per recipe, so the recipe id is the key ----------------------------

ALTER TABLE "recipe_nutrition"
  DROP CONSTRAINT "recipe_nutrition_pkey",
  DROP COLUMN "id",
  ADD CONSTRAINT "recipe_nutrition_pkey" PRIMARY KEY ("recipe_id");
DROP INDEX "recipe_nutrition_recipe_id_key";

-- Tags become per user. Each user gets one tag per distinct trimmed name used on their recipes;
-- the old shared tags, including unused ones, are removed. ------------------------------------

ALTER TABLE "tags" ADD COLUMN "user_id" UUID;

CREATE TEMPORARY TABLE "tag_usages" ON COMMIT DROP AS
SELECT recipe_tag."recipe_id", recipe."user_id", btrim(tag."name") AS "name", tag."created_at"
  FROM "recipe_tags" AS recipe_tag
  JOIN "recipes" AS recipe ON recipe."id" = recipe_tag."recipe_id"
  JOIN "tags" AS tag ON tag."id" = recipe_tag."tag_id"
 WHERE btrim(tag."name") <> '';

DELETE FROM "recipe_tags";
DELETE FROM "tags";

INSERT INTO "tags" ("id", "created_at", "user_id", "name")
SELECT uuidv7(), min("created_at"), "user_id", "name"
  FROM "tag_usages"
 GROUP BY "user_id", "name";

INSERT INTO "recipe_tags" ("recipe_id", "tag_id")
SELECT DISTINCT usage."recipe_id", tag."id"
  FROM "tag_usages" AS usage
  JOIN "tags" AS tag ON tag."user_id" = usage."user_id" AND tag."name" = usage."name";

ALTER TABLE "tags"
  ALTER COLUMN "user_id" SET NOT NULL,
  ADD CONSTRAINT "tags_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE UNIQUE INDEX "tags_user_id_name_key" ON "tags"("user_id", "name");
CREATE INDEX "recipe_tags_tag_id_idx" ON "recipe_tags"("tag_id");

-- Recipe book requests: a status replaces the two mutually exclusive timestamps, and a user has at
-- most one pending request per book (duplicates keep the oldest). ------------------------------

ALTER TABLE "recipe_book_requests"
  ADD COLUMN "status" "recipe_book_request_status" NOT NULL DEFAULT 'pending',
  ADD COLUMN "resolved_at" TIMESTAMPTZ(3);
UPDATE "recipe_book_requests"
   SET "status" = 'accepted', "resolved_at" = "accepted_at"
 WHERE "accepted_at" IS NOT NULL;
UPDATE "recipe_book_requests"
   SET "status" = 'declined', "resolved_at" = "declined_at"
 WHERE "accepted_at" IS NULL AND "declined_at" IS NOT NULL;
DELETE FROM "recipe_book_requests" AS later
 USING "recipe_book_requests" AS earlier
 WHERE later."status" = 'pending'
   AND earlier."status" = 'pending'
   AND later."recipe_book_id" = earlier."recipe_book_id"
   AND later."user_id" = earlier."user_id"
   AND (later."created_at", later."id") > (earlier."created_at", earlier."id");
ALTER TABLE "recipe_book_requests"
  DROP COLUMN "accepted_at",
  DROP COLUMN "declined_at",
  ADD CONSTRAINT "recipe_book_requests_resolved_at_check" CHECK (("status" = 'pending') = ("resolved_at" IS NULL));
CREATE UNIQUE INDEX "recipe_book_requests_one_pending_per_user_key" ON "recipe_book_requests"("recipe_book_id", "user_id") WHERE (status = 'pending');
CREATE INDEX "recipe_book_requests_recipe_book_id_idx" ON "recipe_book_requests"("recipe_book_id");
CREATE INDEX "recipe_book_requests_user_id_idx" ON "recipe_book_requests"("user_id");

-- Recipe book invites survive their inviter's deletion -----------------------------------------

ALTER TABLE "recipe_book_invites"
  ALTER COLUMN "invited_by_user_id" DROP NOT NULL,
  DROP CONSTRAINT "recipe_book_invites_invited_by_user_id_fkey",
  ADD CONSTRAINT "recipe_book_invites_invited_by_user_id_fkey" FOREIGN KEY ("invited_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "recipe_book_invites_recipe_book_id_idx" ON "recipe_book_invites"("recipe_book_id");
CREATE INDEX "recipe_book_invites_invited_by_user_id_idx" ON "recipe_book_invites"("invited_by_user_id");
CREATE INDEX "recipe_book_members_recipe_book_id_idx" ON "recipe_book_members"("recipe_book_id");

-- Recipe imports remember the recipe they created ---------------------------------------------

ALTER TABLE "recipe_imports"
  ADD COLUMN "recipe_id" UUID,
  ADD CONSTRAINT "recipe_imports_recipe_id_fkey" FOREIGN KEY ("recipe_id") REFERENCES "recipes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "recipe_imports_recipe_id_idx" ON "recipe_imports"("recipe_id");
CREATE INDEX "recipe_imports_user_id_created_at_idx" ON "recipe_imports"("user_id", "created_at" DESC);

-- Deleting a user deletes what they own instead of being blocked by it --------------------------

ALTER TABLE "recipes"
  DROP CONSTRAINT "recipes_user_id_fkey",
  ADD CONSTRAINT "recipes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "recipe_imports"
  DROP CONSTRAINT "recipe_imports_user_id_fkey",
  ADD CONSTRAINT "recipe_imports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Canonical ingredient aliases go with their ingredient ----------------------------------------

ALTER TABLE "canonical_ingredient_aliases"
  DROP CONSTRAINT "canonical_ingredient_aliases_canonical_ingredient_id_fkey",
  ADD CONSTRAINT "canonical_ingredient_aliases_canonical_ingredient_id_fkey" FOREIGN KEY ("canonical_ingredient_id") REFERENCES "canonical_ingredients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Website pages are looked up by website first -------------------------------------------------

DROP INDEX "website_pages_path_website_id_key";
CREATE UNIQUE INDEX "website_pages_website_id_path_key" ON "website_pages"("website_id", "path");

-- Foreign-key and lookup indexes ---------------------------------------------------------------

CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");
CREATE UNIQUE INDEX "accounts_provider_id_account_id_key" ON "accounts"("provider_id", "account_id");
CREATE INDEX "verifications_identifier_idx" ON "verifications"("identifier");
CREATE INDEX "recipes_user_id_created_at_idx" ON "recipes"("user_id", "created_at" DESC);
CREATE INDEX "recipes_source_website_page_id_idx" ON "recipes"("source_website_page_id");
CREATE INDEX "ingredient_groups_recipe_id_position_idx" ON "ingredient_groups"("recipe_id", "position");
CREATE INDEX "ingredients_ingredient_group_id_position_idx" ON "ingredients"("ingredient_group_id", "position");
CREATE INDEX "ingredients_canonical_ingredient_id_idx" ON "ingredients"("canonical_ingredient_id");
CREATE INDEX "instruction_groups_recipe_id_position_idx" ON "instruction_groups"("recipe_id", "position");
CREATE INDEX "instructions_instruction_group_id_position_idx" ON "instructions"("instruction_group_id", "position");
CREATE INDEX "images_user_id_idx" ON "images"("user_id");
CREATE INDEX "canonical_ingredients_icon_id_idx" ON "canonical_ingredients"("icon_id");
CREATE INDEX "canonical_ingredient_aliases_canonical_ingredient_id_idx" ON "canonical_ingredient_aliases"("canonical_ingredient_id");
