import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Drops the orphaned `type` select field from the `media` collection.
 *
 * The field was a manual classification (image / floor_plan / video / brochure /
 * virtual_tour) that duplicated Payload's auto-populated `mimeType` and was never
 * read or filtered by any app code, component, or query. Floor plans and virtual
 * tours are tracked via their own dedicated arrays on properties/projects, not
 * via `media.type`. Removing it eliminates a redundant manual step on every image
 * upload (e.g. logo/favicon in Site Settings).
 *
 * Hand-written because the database is push-built — `payload migrate` would
 * replay the whole set against the existing schema. All statements are idempotent.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`
    ALTER TABLE "media" DROP COLUMN IF EXISTS "type" CASCADE;

    DROP TYPE IF EXISTS "public"."enum_media_type";
  `))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`
    CREATE TYPE "public"."enum_media_type" AS ENUM('image', 'floor_plan', 'video', 'brochure', 'virtual_tour');

    ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "type" "enum_media_type" DEFAULT 'image';
  `))
}
