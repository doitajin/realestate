import 'dotenv/config'
import { drizzle } from 'drizzle-orm/node-postgres'
import { sql } from 'drizzle-orm'
import pg from 'pg'
import * as schema from '../src/payload-generated-schema.js'

async function main() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
  const db = drizzle(pool, { schema })

  // 1) Plain select on plugin-ai-instructions (what find does)
  try {
    const r = await db.select().from(schema['plugin_ai_instructions']).limit(3)
    console.log('SELECT plugin_ai_instructions OK, rows:', r.length, JSON.stringify(r).slice(0, 200))
  } catch (e: any) {
    console.error('SELECT plugin_ai_instructions FAILED:', e?.message)
  }

  // 2) The locked-documents join select (Payload selects every *_id column)
  try {
    const r = await db.execute(sql.raw(
      `SELECT id, order, parent_id, path, users_id, media_id, property_types_id,
              locations_id, amenities_id, agents_id, developers_id, projects_id,
              properties_id, enquiries_id, viewing_requests_id, favorites_id,
              saved_searches_id, notifications_id, agent_applications_id,
              audit_logs_id, feature_flags_id, property_subtypes_id,
              amenity_categories_id, features_id, feature_categories_id, utilities_id,
              document_types_id, property_custom_fields_id, lead_activities_id,
              follow_ups_id, agent_availability_id, notification_templates_id,
              plugin_ai_instructions_id, reviews_id, consent_logs_id, breach_logs_id,
              data_subject_requests_id, site_settings_id, seo_settings_id, ai_usage_id
       FROM payload_locked_documents_rels LIMIT 1`,
    ))
    console.log('SELECT payload_locked_documents_rels OK')
  } catch (e: any) {
    console.error('SELECT payload_locked_documents_rels FAILED:', e?.message)
  }

  // 3) Validate the model_id enum: can we cast a config value to it?
  for (const v of ['text', 'richtext', 'image', 'tts', 'central']) {
    try {
      await db.execute(sql.raw(`SELECT ${sql.raw(`'${v}'::enum_plugin_ai_instructions_model_id`)}`))
      console.log(`enum accepts '${v}': YES`)
    } catch (e: any) {
      console.error(`enum accepts '${v}': NO -> ${e?.message}`)
    }
  }

  await pool.end()
  process.exit(0)
}
main().catch((e) => { console.error('FATAL', e); process.exit(1) })
