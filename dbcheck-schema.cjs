require('dotenv').config()
const { Client } = require('pg')

// Collection + global slugs taken from src/payload.config.ts
const collections = [
  'users', 'media', 'property-types', 'property-subtypes', 'locations', 'amenities',
  'amenity-categories', 'features', 'feature-categories', 'utilities', 'document-types',
  'property-custom-fields', 'agents', 'developers', 'projects', 'properties', 'reviews',
  'enquiries', 'viewing-requests', 'favorites', 'saved-searches', 'notifications',
  'agent-applications', 'lead-activities', 'follow-ups', 'agent-availability',
  'audit-logs', 'feature-flags', 'notification-templates', 'consent-logs', 'breach-logs',
  'data-subject-requests',
]
const globals = ['site-settings', 'seo-settings']
const tbl = (s) => s.replace(/-/g, '_')

;(async () => {
  const client = new Client({ connectionString: process.env.DATABASE_URL })
  const missingTables = []
  const missingRelCols = []
  try {
    await client.connect()

    const { rows: tables } = await client.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema='public'`,
    )
    const have = new Set(tables.map((r) => r.table_name))

    for (const c of collections) {
      if (!have.has(tbl(c))) missingTables.push(c)
      if (!have.has(`${tbl(c)}_locales`) && ['users', 'properties', 'projects', 'developers'].includes(c)) {
        // locales tables are optional for non-localized collections; reported only if main table missing
      }
    }
    for (const g of globals) if (!have.has(tbl(g))) missingTables.push(g)

    const { rows: cols } = await client.query(
      `SELECT column_name FROM information_schema.columns WHERE table_name='payload_locked_documents_rels'`,
    )
    const haveCols = new Set(cols.map((r) => r.column_name))
    for (const s of [...collections, ...globals]) {
      const col = `${tbl(s)}_id`
      if (!haveCols.has(col)) missingRelCols.push(col)
    }

    console.log('tables in DB:', have.size)
    console.log('missing tables:', missingTables.length ? missingTables.join(', ') : 'NONE')
    console.log('missing payload_locked_documents_rels columns:', missingRelCols.length ? missingRelCols.join(', ') : 'NONE')
  } catch (e) {
    console.error('ERROR:', e.message)
  } finally {
    await client.end().catch(() => {})
  }
})()
