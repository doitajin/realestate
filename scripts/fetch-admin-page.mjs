import jwt from 'jsonwebtoken'

const secret = 'fb1ebd1d45c33da971256485'

// Generate tokens for both admin and agent
const adminToken = jwt.sign(
  {
    id: 107,
    email: 'admin@realestate.om',
    collection: 'users',
  },
  secret,
  { expiresIn: '2h' }
)

const agentToken = jwt.sign(
  {
    id: 128,
    email: 'doitajin@gmail.com',
    collection: 'users',
  },
  secret,
  { expiresIn: '2h' }
)

async function testFetch(role, token, path) {
  const url = `http://localhost:3000${path}`
  try {
    const res = await fetch(url, {
      headers: {
        'Cookie': `payload-token=${token}`,
        'Authorization': `JWT ${token}`,
      },
      redirect: 'manual',
    })
    console.log(`[${role}] ${path} => Status: ${res.status}`)
    const loc = res.headers.get('location')
    if (loc) console.log(`  Redirect to: ${loc}`)
    const text = await res.text()
    console.log(`  Body length: ${text.length}`)
    if (text.includes('field-') || text.includes('form') || text.includes('input')) {
      console.log(`  Contains form/fields elements!`)
    } else {
      console.log(`  NO form/fields elements found in HTML!`)
    }
    // Check if body has any error or title
    const titleMatch = text.match(/<title>([^<]*)<\/title>/)
    if (titleMatch) console.log(`  Title: ${titleMatch[1]}`)
    if (text.length < 500) {
      console.log(`  Full body snippet:\n`, text)
    } else {
      // Check for template classes
      const hasTemplate = text.includes('template-default')
      const hasRootView = text.includes('document-fields') || text.includes('render-fields')
      console.log(`  has template-default: ${hasTemplate}, has document-fields: ${hasRootView}`)
    }
  } catch (err) {
    console.error(`[${role}] ${path} fetch failed:`, err.message)
  }
}

console.log('=== Testing with SUPER_ADMIN ===')
await testFetch('SUPER_ADMIN', adminToken, '/admin/globals/seo-settings')
await testFetch('SUPER_ADMIN', adminToken, '/admin/globals/site-settings')
await testFetch('SUPER_ADMIN', adminToken, '/admin/collections/properties/create')

console.log('\n=== Testing with AGENT ===')
await testFetch('AGENT', agentToken, '/admin/globals/seo-settings')
await testFetch('AGENT', agentToken, '/admin/globals/site-settings')
await testFetch('AGENT', agentToken, '/admin/collections/properties/create')
