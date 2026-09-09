async function loginAndFetch(email, password, path) {
  // 1. Login
  const loginRes = await fetch('http://localhost:3000/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!loginRes.ok) {
    console.error(`Login failed for ${email}:`, loginRes.status, await loginRes.text())
    return
  }

  const setCookie = loginRes.headers.get('set-cookie') || ''
  const tokenCookie = setCookie.split(';').find(c => c.trim().startsWith('payload-token='))
  const token = tokenCookie ? tokenCookie.trim().split('=')[1] : null

  const data = await loginRes.json()
  console.log(`\n=== Logged in as: ${email} (role: ${data.user?.role}) ===`)
  console.log(`Token obtained: ${Boolean(token)}`)

  // 2. Fetch path
  const pageRes = await fetch(`http://localhost:3000${path}`, {
    headers: {
      'Cookie': `payload-token=${token}`,
      'Authorization': `JWT ${token}`,
    },
    redirect: 'manual',
  })

  console.log(`GET ${path} => Status: ${pageRes.status}`)
  const loc = pageRes.headers.get('location')
  if (loc) console.log(`  Redirect to: ${loc}`)

  const html = await pageRes.text()
  console.log(`  HTML length: ${html.length}`)

  // Check for common markers
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1]
  console.log(`  Title: ${title || 'None'}`)

  const hasForm = html.includes('<form') || html.includes('form')
  const hasFields = html.includes('field-') || html.includes('render-fields')
  const hasDefaultTemplate = html.includes('template-default')
  const hasNotFound = html.includes('404') || html.includes('not-found') || html.includes('Could not find')
  const isBlank = html.length < 500

  console.log(`  hasForm: ${hasForm}, hasFields: ${hasFields}, hasDefaultTemplate: ${hasDefaultTemplate}, hasNotFound: ${hasNotFound}, isBlank: ${isBlank}`)
  if (html.length < 1500) {
    console.log(`  HTML preview:\n`, html)
  }
}

// Test with super_admin
await loginAndFetch('admin@realestate.om', 'Admin@12345', '/admin/globals/seo-settings')
await loginAndFetch('admin@realestate.om', 'Admin@12345', '/admin/globals/site-settings')
await loginAndFetch('admin@realestate.om', 'Admin@12345', '/admin/collections/properties/create')

// Test with agent
await loginAndFetch('agent1@realestate.om', 'Agent@12345', '/admin/globals/seo-settings')
await loginAndFetch('agent1@realestate.om', 'Agent@12345', '/admin/collections/properties/create')
