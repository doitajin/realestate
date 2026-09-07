require('dotenv').config()
const { Client } = require('pg')
;(async () => {
  const client = new Client({ connectionString: process.env.DATABASE_URL })
  try {
    await client.connect()
    const u = await client.query(`SELECT count(*) FROM users WHERE role='agent'`)
    console.log('users with role=agent:', u.rows[0].count)
    const act = await client.query(`SELECT count(*) FROM users WHERE role='agent' AND status='active'`)
    console.log('  ...and status=active:', act.rows[0].count)
    const ul = await client.query(`
      SELECT u.id, u.email, ul.name, u.role, u.status
      FROM users u LEFT JOIN users_locales ul ON ul._parent_id=u.id AND ul._locale='en'
      WHERE u.role='agent' LIMIT 5`)
    console.log('sample agent users:')
    ul.rows.forEach(r => console.log('  ', r.id, '|', r.email, '| name=', JSON.stringify(r.name), '|', r.status))
    // agents collection linkage
    const a = await client.query(`SELECT id, user_id, email FROM agents LIMIT 5`)
    console.log('agents rows (id,user_id,email):')
    a.rows.forEach(r => console.log('  ', r.id, '|', r.user_id, '|', r.email))
  } catch (e) { console.error('ERROR:', e.message) }
  finally { await client.end().catch(()=>{}) }
})()
