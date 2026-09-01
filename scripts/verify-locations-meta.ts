import 'dotenv/config'
import { Client } from 'pg'

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  const client = new Client({ connectionString: url })
  await client.connect()
  try {
    const idRes = await client.query<{ id: number }>(
      `SELECT id FROM "public"."locations" WHERE "slug" = $1 LIMIT 1`,
      ['muscat'],
    )
    const id = idRes.rows[0]?.id ?? (await client.query<{ id: number }>(`SELECT id FROM "public"."locations" ORDER BY id LIMIT 1`)).rows[0]?.id
    if (!id) {
      console.log('No locations in DB to test against.')
      return
    }
    const r = await client.query(
      `SELECT "locations"."id", "locations"."slug", "locations"."type", "locations"."parent_id",
              "locations"."code", "locations"."latitude", "locations"."longitude",
              "locations"."is_active", "locations"."sort_order", "locations"."image_id",
              "locations"."updated_at", "locations"."created_at",
              "locations__locales"."data" as "_locales"
         FROM "locations" "locations"
         LEFT JOIN LATERAL (
           SELECT coalesce(json_agg(json_build_array(
             "locations__locales"."name",
             "locations__locales"."description",
             "locations__locales"."meta_title",
             "locations__locales"."meta_description",
             "locations__locales"."_locale"
           )), '[]'::json) AS "data"
             FROM "locations_locales" "locations__locales"
            WHERE "locations__locales"."_parent_id" = "locations"."id"
         ) "locations__locales" ON true
        WHERE "locations"."id" IN ($1)
        ORDER BY "locations"."created_at" DESC`,
      [id],
    )
    console.log(`OK: ${r.rows.length} row(s) returned.`)
    console.log(JSON.stringify(r.rows[0]?._locales, null, 2))
  } finally {
    await client.end()
  }
}

main().catch((e) => {
  console.error('FAIL:', e.message)
  process.exit(1)
})
