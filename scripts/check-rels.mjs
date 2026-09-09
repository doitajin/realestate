import pg from 'pg'

const client = new pg.Client('postgres://postgres:BBtech%40!2025@127.0.0.1:5432/realestate')
await client.connect()

const res = await client.query(`
  SELECT column_name 
  FROM information_schema.columns 
  WHERE table_name = 'payload_locked_documents_rels'
  ORDER BY column_name;
`)
console.log('Columns in payload_locked_documents_rels:', res.rows.map(r => r.column_name))

// Check if ai_usage_id is present
console.log('Has ai_usage_id?', res.rows.some(r => r.column_name === 'ai_usage_id'))

// Check if site_settings_id is present
console.log('Has site_settings_id?', res.rows.some(r => r.column_name === 'site_settings_id'))

// Check if seo_settings_id is present
console.log('Has seo_settings_id?', res.rows.some(r => r.column_name === 'seo_settings_id'))

// Try a select query on payload_locked_documents
try {
  const lockQuery = await client.query(`SELECT * FROM "payload_locked_documents" LIMIT 1;`)
  console.log('payload_locked_documents query: OK')
} catch (e) {
  console.error('payload_locked_documents query FAILED:', e.message)
}

try {
  const relsQuery = await client.query(`SELECT * FROM "payload_locked_documents_rels" LIMIT 1;`)
  console.log('payload_locked_documents_rels query: OK')
} catch (e) {
  console.error('payload_locked_documents_rels query FAILED:', e.message)
}

await client.end()
