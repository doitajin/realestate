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
fs.writeFileSync('scripts/seo-page.html', html)

// Find where <main> or form container is
const mainMatch = html.match(/<main[\s\S]*?<\/main>/)
if (mainMatch) {
  console.log('MAIN TAG FOUND (length):', mainMatch[0].length)
  console.log('MAIN TAG CONTENT:\n', mainMatch[0].slice(0, 2000))
} else {
  console.log('NO MAIN TAG FOUND!')
  // Find template-default__wrap
  const wrapMatch = html.match(/class="[^"]*template-default[^"]*"[\s\S]*?<\/div>/)
  console.log('WRAP MATCH:\n', wrapMatch ? wrapMatch[0].slice(0, 1000) : 'none')
}
