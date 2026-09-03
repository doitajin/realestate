import 'dotenv/config'
import { Client } from 'pg'

const c = new Client({ connectionString: process.env.DATABASE_URL })
await c.connect()

console.log('parent'.padEnd(22) + 'docs  localeRows  byLocale')
console.log('-'.repeat(60))

for (const t of ['agents', 'developers']) {
  const docs = (await c.query(`SELECT COUNT(*)::int n FROM ${t}`)).rows[0].n
  const loc = (await c.query(`SELECT COUNT(*)::int n FROM ${t}_locales`)).rows[0].n
  const byLoc = await c.query(
    `SELECT "_locale"::text AS loc, COUNT(*)::int n FROM ${t}_locales GROUP BY 1 ORDER BY 1`,
  )
  console.log(
    `${t.padEnd(22)}${String(docs).padEnd(6)}${String(loc).padEnd(12)}` +
      byLoc.rows.map((r: any) => `${r.loc}=${r.n}`).join(' '),
  )

  // parents with no locale row at all
  const missing = await c.query(
    `SELECT COUNT(*)::int n FROM ${t} p
      WHERE NOT EXISTS (SELECT 1 FROM ${t}_locales l WHERE l."_parent_id" = p.id)`,
  )
  if (missing.rows[0].n > 0) {
    console.log(`   ⚠ ${missing.rows[0].n} ${t} row(s) have NO locale row -> backfill needs INSERT not UPDATE`)
  }
}

// Which locale rows exist for the collections whose locales table must be created
console.log('\nCollections whose _locales table is missing entirely (rows to create):')
for (const [t, l] of [
  ['enquiries', 'enquiries_locales'],
  ['notifications', 'notifications_locales'],
  ['follow_ups', 'follow_ups_locales'],
  ['lead_activities', 'lead_activities_locales'],
  ['saved_searches', 'saved_searches_locales'],
  ['viewing_requests', 'viewing_requests_locales'],
  ['agent_applications', 'agent_applications_locales'],
  ['agent_availability', 'agent_availability_locales'],
  ['feature_flags', 'feature_flags_locales'],
] as Array<[string, string]>) {
  const exists = await c.query(
    `SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_schema='public' AND table_name=$1) e`,
    [l],
  )
  const n = (await c.query(`SELECT COUNT(*)::int n FROM ${t}`)).rows[0].n
  console.log(`  ${t.padEnd(24)} docs=${String(n).padEnd(4)} localesTableExists=${exists.rows[0].e}`)
}

await c.end()
