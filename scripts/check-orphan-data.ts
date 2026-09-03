import 'dotenv/config'
import { Client } from 'pg'

const ORPHANS: Array<[string, string]> = [
  ['agents', 'name'],
  ['agents', 'phone'],
  ['developers', 'website'],
  ['enquiries', 'guest_name'],
  ['enquiries', 'guest_phone'],
  ['enquiries', 'internal_notes'],
  ['enquiries', 'message'],
  ['notifications', 'message'],
  ['follow_ups', 'title'],
  ['follow_ups', 'notes'],
  ['follow_ups', 'due_time'],
  ['lead_activities', 'summary'],
  ['lead_activities', 'notes'],
  ['lead_activities', 'next_action'],
  ['saved_searches', 'name'],
  ['saved_searches', 'location'],
  ['saved_searches', 'property_type'],
  ['viewing_requests', 'customer_notes'],
  ['viewing_requests', 'customer_feedback'],
  ['viewing_requests', 'internal_notes'],
  ['viewing_requests', 'next_action'],
  ['agent_applications', 'full_name'],
  ['agent_applications', 'phone'],
  ['agent_applications', 'bio'],
  ['agent_applications', 'agency'],
  ['agent_applications', 'location'],
  ['agent_applications', 'review_notes'],
  ['agent_availability', 'start_time'],
  ['agent_availability', 'end_time'],
  ['agent_availability', 'timezone'],
  ['feature_flags', 'label'],
  ['feature_flags', 'description'],
  ['media', 'alt'],
  ['media', 'caption'],
  ['properties_locales', 'meta_image_id'],
  ['projects_locales', 'meta_image_id'],
  ['developers_locales', 'meta_image_id'],
  ['locations_locales', 'meta_image_id'],
]

const c = new Client({ connectionString: process.env.DATABASE_URL })
await c.connect()

console.log('table.column'.padEnd(40) + 'total  withData')
console.log('-'.repeat(60))

let totalAtRisk = 0
for (const [t, col] of ORPHANS) {
  try {
    const r = await c.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(${col})::int AS filled
         FROM ${t}`,
    )
    const { total, filled } = r.rows[0]
    totalAtRisk += filled
    const flag = filled > 0 ? ' ← DATA' : ''
    console.log(`${(t + '.' + col).padEnd(40)}${String(total).padEnd(7)}${filled}${flag}`)
  } catch (e: any) {
    console.log(`${(t + '.' + col).padEnd(40)}ERROR: ${e.message.split('\n')[0]}`)
  }
}

console.log('-'.repeat(60))
console.log(`Total orphaned values at risk: ${totalAtRisk}`)

// Row counts for the collections that will need locale rows created
console.log('\nRow counts (docs that need locale rows):')
for (const t of [
  'agents', 'developers', 'enquiries', 'notifications', 'follow_ups',
  'lead_activities', 'saved_searches', 'viewing_requests',
  'agent_applications', 'agent_availability', 'feature_flags',
]) {
  try {
    const r = await c.query(`SELECT COUNT(*)::int AS n FROM ${t}`)
    console.log(`  ${t.padEnd(24)} ${r.rows[0].n}`)
  } catch (e: any) {
    console.log(`  ${t.padEnd(24)} ERROR`)
  }
}

await c.end()
