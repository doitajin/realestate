import 'dotenv/config'

import { createHmac } from 'node:crypto'

import { getPayload } from 'payload'

import configPromise from '../src/payload.config'

/**
 * Dev-only smoke test for the Payload admin charts.
 *
 * Mints a `payload-token` JWT from a real session (Payload has
 * `auth.useSessions` enabled, so a token without a valid `sid` claim resolves
 * to no user) and then fetches:
 *   - /admin/insights            -> the custom Insights dashboard view
 *   - /admin/collections/<slug>  -> the list views carrying the status chart
 *
 * Run with the dev server up:
 *   NODE_ENV=development npx tsx scripts/verify-admin-insights.ts
 */

const BASE = `http://localhost:${process.env.PORT || 3000}`

const b64url = (input: Buffer | string) => Buffer.from(input).toString('base64url')

function signJwt(payload: Record<string, unknown>, secret: string) {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = b64url(JSON.stringify(payload))
  const sig = createHmac('sha256', secret).update(`${header}.${body}`).digest()
  return `${header}.${body}.${b64url(sig)}`
}

const payload = await getPayload({ config: await configPromise })

const { docs } = await payload.find({
  collection: 'users',
  where: { role: { in: ['admin', 'super_admin'] } },
  limit: 5,
  depth: 0,
  overrideAccess: true,
  showHiddenFields: true,
})

const admin = docs.find((doc: any) => Array.isArray(doc.sessions) && doc.sessions.length) as any
if (!admin) {
  console.error('No admin with sessions found.')
  process.exit(1)
}

const session = admin.sessions.find((s: any) => Date.parse(s.expiresAt) > Date.now()) ?? admin.sessions[0]

const token = signJwt(
  {
    id: admin.id,
    email: admin.email,
    collection: 'users',
    sid: session.id,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  },
  payload.secret,
)

console.log(`Admin #${admin.id} <${admin.email}> session ${session.id} (expires ${session.expiresAt})`)

async function check(label: string, path: string, needles: string[]) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Cookie: `payload-token=${token}`, Authorization: `JWT ${token}` },
    redirect: 'manual',
  })
  const html = await res.text()
  if (process.env.DUMP) {
    const { writeFileSync } = await import('node:fs')
    writeFileSync(`scripts/_dump${path.replace(/\W+/g, '_')}.html`, html)
  }
  const missing = needles.filter((n) => !html.includes(n))
  console.log(
    `\n[${label}] ${path} -> ${res.status}${res.headers.get('location') ? ` (redirect ${res.headers.get('location')})` : ''} · ${html.length} bytes`,
  )
  console.log(`  found:   ${needles.filter((n) => html.includes(n)).join(', ') || '—'}`)
  if (missing.length) console.log(`  MISSING: ${missing.join(', ')}`)
  return missing.length === 0 && res.status < 400
}

const results = [
  await check('insights view', '/admin/insights', [
    'Insights',
    'Properties by status',
    'Lead pipeline',
    'Created per month',
    'Top locations',
    'Leads per agent',
    'recharts-wrapper',
  ]),
  await check('properties list', '/admin/collections/properties', [
    'Status distribution',
    'recharts-wrapper',
  ]),
  await check('users list', '/admin/collections/users', ['Role distribution']),
]

const failed = results.filter((r) => !r).length
console.log(`\n${failed ? `FAIL (${failed}/${results.length})` : `OK — all ${results.length} checks passed`}`)
process.exit(failed ? 1 : 0)
