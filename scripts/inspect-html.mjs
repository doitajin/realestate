import fs from 'fs'

const loginRes = await fetch('http://localhost:3000/api/users/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@realestate.om', password: 'Admin@12345' }),
})
const setCookie = loginRes.headers.get('set-cookie') || ''
const token = setCookie.split(';').find(c => c.trim().startsWith('payload-token='))?.trim().split('=')[1]

const res = await fetch('http://localhost:3000/admin/globals/seo-settings', {
  headers: {
    'Cookie': `payload-token=${token}`,
    'Authorization': `JWT ${token}`,
  },
})
const html = await res.text()

// Search for fields like defaultTitle, defaultDescription, robots
console.log('Includes defaultTitle?', html.includes('defaultTitle'))
console.log('Includes defaultDescription?', html.includes('defaultDescription'))
console.log('Includes robots?', html.includes('robots'))
console.log('Includes "field-defaultTitle"?', html.includes('field-defaultTitle'))

// Look for errors or React hydration scripts
const errorMatches = html.match(/error|exception|fail/gi)
console.log('Error matches count:', errorMatches?.length)

// Look at script tags or chunk errors
const scripts = html.match(/<script[^>]*src="([^"]*)"/g)
console.log('Scripts count:', scripts?.length)
if (scripts) {
  console.log('First 5 scripts:', scripts.slice(0, 5))
}
