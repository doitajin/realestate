/**
 * Notification gate — drives every notification trigger through its **real entry
 * point** (the public HTTP route where one exists, the source collection's hook
 * otherwise) and then reads the rows the write actually produced.
 *
 * Why "read the rows": a notification can be created, addressed to the right
 * user, and still be unreadable. `localized` fields are the trap — handing
 * Payload a `{ en, ar }` object JSON-stringifies it into the *default* locale row
 * instead of splitting locales, so the reader sees `{"en":"…","ar":"…"}`. Only
 * `notifications_locales` can tell you which of those two happened. A green
 * `payload.create` proves nothing here.
 *
 * Coverage
 *   A. Trigger paths   enquiry (HTTP) · viewing request · viewing completed ·
 *                      agent application approved · saved-search match on publish
 *   B. notifyUser      template disabled → suppressed · channel gating (email /
 *                      in_app) · plain-string copy stays en-only
 *   C. Consume APIs    GET /api/notifications · mark-one-read · markAll ·
 *                      cross-user denial · unauthenticated 401
 *
 * Usage
 *   npx tsx scripts/verify-notifications.ts              # run, then clean up
 *   npx tsx scripts/verify-notifications.ts --keep       # leave rows for inspection
 *   npx tsx scripts/verify-notifications.ts --no-http    # skip the HTTP checks
 *
 * The HTTP checks need the dev server (`NOTIFY_BASE_URL`, default
 * http://localhost:3000). Everything else runs in-process against the same DB.
 *
 * Every fixture it creates is namespaced by a run id and removed on the way out,
 * so this is safe to re-run and safe to point at a dev database.
 */
import 'dotenv/config'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Client } from 'pg'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { notifyUser } from '../src/lib/notify'

const BASE = process.env.NOTIFY_BASE_URL ?? 'http://localhost:3000'
const KEEP = process.argv.includes('--keep')
const SKIP_HTTP = process.argv.includes('--no-http')
const RUN = randomBytes(4).toString('hex')

// ---------------------------------------------------------------------------
// reporting
// ---------------------------------------------------------------------------

type Result = { label: string; ok: boolean; detail: string }
const results: Result[] = []

function check(label: string, ok: boolean, detail = '') {
  results.push({ label, ok, detail })
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `\n          ${detail}` : ''}`)
}

function section(name: string) {
  console.log(`\n${name}`)
}

/**
 * A stored `title`/`message` is broken if it holds a serialized locale object
 * (`{"en":"…","ar":"…"}`) rather than the copy for that locale row.
 */
function isJsonBlob(v: string | null | undefined): boolean {
  if (typeof v !== 'string') return false
  const t = v.trim()
  if (!t.startsWith('{') || !t.endsWith('}')) return false
  try {
    const parsed: unknown = JSON.parse(t)
    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      ('en' in parsed || 'ar' in parsed)
    )
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// raw row access — the only way to see per-locale storage
// ---------------------------------------------------------------------------

const client = new Client({
  connectionString: readFileSync(join(process.cwd(), '.env'), 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith('DATABASE_URL='))!
    .slice('DATABASE_URL='.length)
    .trim()
    .replace(/^["']|["']$/g, ''),
})

type LocaleRow = { _locale: string; title: string | null; message: string | null }

async function localeRows(notificationId: number): Promise<LocaleRow[]> {
  const { rows } = await client.query(
    'SELECT _locale, title, message FROM notifications_locales WHERE _parent_id = $1 ORDER BY _locale',
    [notificationId],
  )
  return rows
}

/** Latest notification for a user, or null. */
async function latestFor(userId: number): Promise<{ id: number; type: string; link: string | null } | null> {
  const { rows } = await client.query(
    'SELECT id, type, link FROM notifications WHERE user_id = $1 ORDER BY id DESC LIMIT 1',
    [userId],
  )
  return rows[0] ?? null
}

async function countFor(userId: number): Promise<number> {
  const { rows } = await client.query('SELECT count(*)::int AS n FROM notifications WHERE user_id = $1', [userId])
  return rows[0].n
}

/**
 * Assert a notification is stored as real, per-locale copy.
 * Returns a human-readable description of what was found.
 */
async function assertBilingual(id: number, label: string, expectTitlesDiffer = true) {
  const rows = await localeRows(id)
  const locales = rows.map((r) => r._locale).sort()
  check(`${label}: has both locale rows`, locales.join(',') === 'ar,en', `found [${locales.join(', ') || 'none'}]`)

  const blobs = rows.filter((r) => isJsonBlob(r.title) || isJsonBlob(r.message))
  check(
    `${label}: no JSON-stringified locale object`,
    blobs.length === 0,
    blobs.length ? `e.g. ${JSON.stringify(blobs[0].message).slice(0, 90)}` : '',
  )

  const empty = rows.filter((r) => !r.title || !r.title.trim())
  check(`${label}: title present in every locale row`, empty.length === 0, empty.length ? `empty in ${empty.map((r) => r._locale).join(',')}` : '')

  // `substituteTokens` deliberately leaves an unresolved `{{token}}` verbatim, so
  // an empty `templateData` value ships the literal placeholder to the reader.
  // Nothing a reader sees may contain one — an authenticated enquiry used to
  // deliver the raw text `{{customerName}}` to the assigned agent.
  const rawTokens = rows.filter((r) => /\{\{/.test(`${r.title ?? ''}${r.message ?? ''}`))
  check(
    `${label}: no unresolved {{token}} in delivered copy`,
    rawTokens.length === 0,
    rawTokens.length ? `e.g. ${JSON.stringify(rawTokens[0].message).slice(0, 90)}` : '',
  )

  if (expectTitlesDiffer) {
    const en = rows.find((r) => r._locale === 'en')?.title
    const ar = rows.find((r) => r._locale === 'ar')?.title
    check(`${label}: ar title is actually Arabic`, Boolean(en && ar && en !== ar), `en=${JSON.stringify(en)} ar=${JSON.stringify(ar)}`)
  }
  return rows
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

async function login(email: string, password: string): Promise<string | null> {
  const res = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) return null
  const body = (await res.json()) as { token?: string }
  return body.token ?? null
}

async function api(path: string, token: string | null, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `JWT ${token}`)
  const res = await fetch(`${BASE}${path}`, { ...init, headers, cache: 'no-store' })
  let body: unknown = null
  try {
    body = await res.json()
  } catch {
    /* empty body is fine */
  }
  return { status: res.status, body }
}

async function serverUp() {
  try {
    const res = await fetch(`${BASE}/api/notifications`, { cache: 'no-store' })
    return res.status > 0
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------

const created = {
  users: [] as number[],
  properties: [] as number[],
  savedSearches: [] as number[],
  viewingRequests: [] as number[],
  agentApplications: [] as number[],
  notificationTemplates: [] as number[],
}

/**
 * Remove fixtures stranded by an earlier run that died before cleanup.
 *
 * Every fixture is namespaced (`notify-gate-*`), so a stale sweep is unambiguous.
 * Without it a crashed run poisons the next one: a stranded saved-search matches
 * the next property this gate publishes and produces a *duplicate* alert that
 * reads like a product bug. Runs at the start of every invocation, so the gate is
 * idempotent no matter how the previous one ended.
 */
async function sweep(payload: any): Promise<void> {
  const users = await client.query(`SELECT id FROM users WHERE email LIKE 'notify-gate-%'`)
  const userIds: number[] = users.rows.map((r) => r.id)
  // `slug` is localized, so it lives in `properties_locales`, not on the parent
  // table. Match on the locale rows and map back to the owning document.
  const props = await client.query(
    `SELECT DISTINCT _parent_id AS id FROM properties_locales WHERE slug LIKE 'notify-gate-%'`,
  )
  const propIds: number[] = props.rows.map((r) => r.id)

  if (!userIds.length && !propIds.length) {
    console.log('  no stale fixtures from an earlier run')
    return
  }

  await client.query(`DELETE FROM consent_logs WHERE email LIKE 'notify-gate-%'`)
  await client.query(`DELETE FROM enquiries WHERE guest_email LIKE 'notify-gate-%'`)
  if (userIds.length) {
    // Column names are snake_cased per table; tolerate any that have moved on.
    for (const sql of [
      'DELETE FROM viewing_requests WHERE customer_id = ANY($1::int[]) OR assigned_agent_id = ANY($1::int[])',
      'DELETE FROM agent_applications WHERE submitted_by_id = ANY($1::int[])',
      'DELETE FROM saved_searches WHERE customer_id = ANY($1::int[])',
      'DELETE FROM notifications WHERE user_id = ANY($1::int[])',
      'DELETE FROM agents WHERE user_id = ANY($1::int[])',
      'DELETE FROM users_sessions WHERE _parent_id = ANY($1::int[])',
    ]) {
      await client.query(sql, [userIds]).catch(() => undefined)
    }
  }
  // Properties go through Payload so their child rows are handled.
  for (const id of propIds) {
    await payload.delete({ collection: 'properties', id, overrideAccess: true }).catch(() => undefined)
  }
  await client.query(`DELETE FROM notification_templates WHERE key LIKE 'gate_%'`)
  if (userIds.length) await client.query('DELETE FROM users WHERE id = ANY($1::int[])', [userIds])

  console.log(`  swept ${userIds.length} stale user(s) and ${propIds.length} stale propert(ies)`)
}

/**
 * Remove every fixture this run created, then **prove it**.
 *
 * Two traps learned the hard way:
 *  - `payload.delete({ where })` can return without deleting anything. Delete by
 *    explicit `id` instead and count what actually went.
 *  - `notifications.user_id` is `onDelete: 'set null'`, so deleting the users
 *    first strands their notifications as orphans. Notifications go before users,
 *    but after the entity deletes (a delete can itself trip a hook).
 *
 * A cleanup that can silently no-op is worse than none, so the last step is an
 * assertion that gets reported like any other check.
 */
async function cleanup(payload: any) {
  console.log('\nCleanup')
  const userIds = created.users
  const emails = `notify-gate-${RUN}-%`

  const delById = async (collection: string, ids: number[]) => {
    let n = 0
    for (const id of ids) {
      try {
        await payload.delete({ collection, id, overrideAccess: true })
        n += 1
      } catch (err: any) {
        console.log(`  ! ${collection} ${id} not deleted: ${err?.message}`)
      }
    }
    return n
  }

  // Leaf rows first: these reference the properties/users we delete next.
  const { rowCount: consents } = await client.query('DELETE FROM consent_logs WHERE email LIKE $1', [emails])
  const { rowCount: enquiries } = await client.query('DELETE FROM enquiries WHERE guest_email LIKE $1', [emails])
  console.log(`  consent logs removed       : ${consents}`)
  console.log(`  enquiries removed          : ${enquiries}`)

  console.log(`  viewing-requests removed   : ${await delById('viewing-requests', created.viewingRequests)}`)
  console.log(`  agent-applications removed : ${await delById('agent-applications', created.agentApplications)}`)
  console.log(`  saved-searches removed     : ${await delById('saved-searches', created.savedSearches)}`)
  console.log(`  properties removed         : ${await delById('properties', created.properties)}`)
  console.log(`  templates removed          : ${await delById('notification-templates', created.notificationTemplates)}`)

  const { rowCount: notes } = await client.query('DELETE FROM notifications WHERE user_id = ANY($1::int[])', [userIds])
  // The approval hook mints an `agents` profile; users_sessions holds the logins.
  await client.query('DELETE FROM agents WHERE user_id = ANY($1::int[])', [userIds])
  await client.query('DELETE FROM users_sessions WHERE _parent_id = ANY($1::int[])', [userIds]).catch(() => undefined)
  const { rowCount: users } = await client.query('DELETE FROM users WHERE id = ANY($1::int[])', [userIds])
  console.log(`  notifications removed      : ${notes}`)
  console.log(`  users removed              : ${users}`)

  const { rows } = await client.query(
    `SELECT (SELECT count(*)::int FROM users WHERE email LIKE $1) AS users,
            (SELECT count(DISTINCT _parent_id)::int FROM properties_locales WHERE slug LIKE $2) AS properties,
            (SELECT count(*)::int FROM saved_searches WHERE customer_id IS NOT NULL AND customer_id NOT IN (SELECT id FROM users)) AS orphan_searches,
            (SELECT count(*)::int FROM notifications_locales l
               LEFT JOIN notifications n ON n.id = l._parent_id WHERE n.id IS NULL) AS orphan_locales`,
    [emails, `notify-gate-${RUN}%`],
  )
  const left = rows[0] as Record<string, number>
  check(
    'cleanup left no fixtures behind',
    left.users === 0 && left.properties === 0 && left.orphan_locales === 0,
    JSON.stringify(left),
  )
}

// ---------------------------------------------------------------------------

/** Hoisted so the error path can still clean up after a mid-run throw. */
let payloadRef: any = null

async function main() {
  const payload = await getPayload({ config: await config })
  payloadRef = payload
  await client.connect()

  const password = randomBytes(18).toString('base64url')
  const email = (who: string) => `notify-gate-${RUN}-${who}@test.local`

  const mkUser = async (who: string, role: string, lang: 'en' | 'ar' = 'en') => {
    const doc = await payload.create({
      collection: 'users',
      data: { name: `Notify gate ${who}`, email: email(who), password, role, status: 'active', preferredLanguage: lang } as any,
      overrideAccess: true,
    })
    created.users.push(Number(doc.id))
    return Number(doc.id)
  }

  console.log(`Notification gate — run ${RUN}`)
  console.log(`DB: ${(await client.query('SELECT current_database() AS db')).rows[0].db}  ·  base: ${BASE}`)
  await sweep(payload)

  const agentId = await mkUser('agent', 'agent')
  const customerId = await mkUser('customer', 'customer')
  const otherId = await mkUser('other', 'agent')
  // Deliberately Arabic-preferring: the agent-application path writes a single
  // locale (`locale: lang`), so this is the only way to see what a reader in the
  // *other* locale gets.
  const applicantId = await mkUser('applicant', 'customer', 'ar')
  // Arabic-preferring, with its own saved search: `notifications.link` is a
  // single non-localized field, so this is the only way to see whether the link
  // follows the reader or a hardcoded `/en`.
  const arabicCustomerId = await mkUser('ar-customer', 'customer', 'ar')

  // A property of our own, assigned to our own agent, so nothing lands in a real
  // user's inbox. Created as a draft so it can later transition into `published`
  // and fire the saved-search hook.
  const property = await payload.create({
    collection: 'properties',
    data: {
      title: `Notify gate ${RUN}`,
      slug: `notify-gate-${RUN}`,
      purpose: 'sale',
      propertyType: (await payload.find({ collection: 'property-types', limit: 1, depth: 0, overrideAccess: true })).docs[0]?.id,
      status: 'draft',
      visibility: 'public',
      price: 100000,
      location: (await payload.find({ collection: 'locations', limit: 1, depth: 0, overrideAccess: true })).docs[0]?.id,
      assignedAgent: agentId,
    } as any,
    overrideAccess: true,
  })
  const propertyId = Number(property.id)
  created.properties.push(propertyId)

  // ---------------------------------------------------------------- A. paths
  section('A. Trigger paths')

  // A1 — saved-search match, fired by the real Properties afterChange hook on the
  // draft → published transition.
  const search = await payload.create({
    collection: 'saved-searches',
    data: { customer: customerId, name: `Notify gate ${RUN}`, purpose: 'sale', alertsEnabled: true } as any,
    overrideAccess: true,
  })
  created.savedSearches.push(Number(search.id))

  // The same criteria for the Arabic-preferring reader, so the publish produces
  // two alerts whose links can be compared against each reader's own locale.
  const searchAr = await payload.create({
    collection: 'saved-searches',
    data: { customer: arabicCustomerId, name: `Notify gate ${RUN} ar`, purpose: 'sale', alertsEnabled: true } as any,
    overrideAccess: true,
  })
  created.savedSearches.push(Number(searchAr.id))

  // `draft → published` is rejected by enforceStatusTransition; walk the legal
  // chain instead of reaching for a super_admin override.
  await payload.update({
    collection: 'properties',
    id: propertyId,
    data: { status: 'approved' } as any,
    overrideAccess: true,
  })
  await payload.update({
    collection: 'properties',
    id: propertyId,
    data: { status: 'published' } as any,
    overrideAccess: true,
  })
  const a1 = await latestFor(customerId)
  check('A1 saved-search publish → property notification created', Boolean(a1), a1 ? `id ${a1.id} type ${a1.type}` : 'nothing created')
  if (a1) {
    check('A1 type is `property`', a1.type === 'property', `got ${a1.type}`)
    await assertBilingual(a1.id, 'A1')
  }

  // The link is one field shared by both locale rows, so it can only follow the
  // reader. Before this check the hook hardcoded `/en`, which silently sent
  // Arabic readers to the English listing page.
  check(
    'A1 link is locale-prefixed for an `en` reader',
    (a1?.link ?? '').startsWith('/en/properties/search'),
    `got ${a1?.link}`,
  )
  const a1Ar = await latestFor(arabicCustomerId)
  check(
    'A1 link follows an `ar` reader instead of a hardcoded `/en`',
    Boolean(a1Ar) && (a1Ar!.link ?? '').startsWith('/ar/properties/search'),
    a1Ar ? `got ${a1Ar.link}` : 'no notification for the arabic reader',
  )

  // A2 — enquiry via the public HTTP route.
  if (!SKIP_HTTP) {
    const res = await fetch(`${BASE}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        property: propertyId,
        message: 'Notification gate — please ignore.',
        name: 'Notify Gate',
        email: email('guest'),
        phone: '+96890000000',
        enquiryType: 'general',
        consent: { privacyAccepted: true },
      }),
    })
    check('A2 enquiry POST returns 201', res.status === 201, `got ${res.status}`)
    const a2 = await latestFor(agentId)
    check('A2 lead notification created for the assigned agent', Boolean(a2), a2 ? `id ${a2.id} type ${a2.type}` : 'nothing created')
    if (a2) {
      check('A2 type is `lead`', a2.type === 'lead', `got ${a2.type}`)
      // The hook passes a locale-less `/dashboard/agent`; notifyUser() is what
      // prefixes it with the recipient's locale. A bare path is redirected to the
      // default locale, so an unprefixed link means an Arabic agent lands on /en.
      check(
        'A2 link is locale-prefixed for the agent',
        a2.link === '/en/dashboard/agent',
        `got ${a2.link}`,
      )
      const rows = await assertBilingual(a2.id, 'A2')

      // This path carries `templateKey: 'enquiry_received'`, and the seeded row has
      // both an English and an Arabic body. Resolving the template once and copying
      // the render into both locales is what made the `ar` row read English.
      const enBody = rows.find((r) => r._locale === 'en')?.message ?? ''
      const arBody = rows.find((r) => r._locale === 'ar')?.message ?? ''
      check(
        'A2 template body is resolved per locale (ar body is Arabic)',
        Boolean(arBody) && arBody !== enBody && /[\u0600-\u06FF]/.test(arBody),
        `en=${JSON.stringify(enBody).slice(0, 70)} ar=${JSON.stringify(arBody).slice(0, 70)}`,
      )
    }
  } else {
    console.log('  SKIP  A2 enquiry (--no-http)')
  }

  // A3 — viewing request created → agent; then completed → customer.
  // Capture the high-water marks first so each check is "a NEW row appeared for
  // this user", not "some row exists".
  const agentBeforeA3 = (await latestFor(agentId))?.id ?? 0
  const customerBeforeA4 = (await latestFor(customerId))?.id ?? 0

  const viewing = await payload.create({
    collection: 'viewing-requests',
    data: {
      customer: customerId,
      property: propertyId,
      assignedAgent: agentId,
      requestedDate: new Date(Date.now() + 3 * 864e5).toISOString(),
      status: 'requested',
    } as any,
    overrideAccess: true,
  })
  const viewingId = Number(viewing.id)
  created.viewingRequests.push(viewingId)

  const a3 = await latestFor(agentId)
  const a3IsNew = Boolean(a3 && a3.id > agentBeforeA3)
  check('A3 viewing request → agent notified', a3IsNew, a3 ? `id ${a3.id} type ${a3.type} (previous high-water ${agentBeforeA3})` : 'nothing created')
  if (a3IsNew && a3) {
    check('A3 type is `viewing`', a3.type === 'viewing', `got ${a3.type}`)
    await assertBilingual(a3.id, 'A3')
  }

  await payload.update({
    collection: 'viewing-requests',
    id: viewingId,
    data: { status: 'completed' } as any,
    overrideAccess: true,
  })
  const a4 = await latestFor(customerId)
  const a4IsNew = Boolean(a4 && a4.id > customerBeforeA4)
  check('A4 viewing completed → customer notified', a4IsNew, a4 ? `id ${a4.id} type ${a4.type} (previous high-water ${customerBeforeA4})` : 'nothing created')
  if (a4IsNew && a4) {
    check('A4 type is `viewing`', a4.type === 'viewing', `got ${a4.type}`)
    await assertBilingual(a4.id, 'A4')
  }

  // A5 — agent application approved.
  const application = await payload.create({
    collection: 'agent-applications',
    data: {
      fullName: `Notify gate ${RUN}`,
      email: email('applicant'),
      phone: '+96890000001',
      agreeToTerms: true,
      status: 'pending',
      submittedBy: applicantId,
    } as any,
    overrideAccess: true,
  })
  created.agentApplications.push(Number(application.id))

  await payload.update({
    collection: 'agent-applications',
    id: Number(application.id),
    data: { status: 'approved' } as any,
    overrideAccess: true,
  })
  const a5 = await latestFor(applicantId)
  check('A5 agent approval → applicant notified', Boolean(a5), a5 ? `id ${a5.id} type ${a5.type}` : 'nothing created')
  if (a5) {
    check('A5 type is `system`', a5.type === 'system', `got ${a5.type}`)
    // This path used to bypass notifyUser() — AgentApplications.ts wrote a
    // single `locale: lang` row, so a reader in the other locale saw `title: null`.
    // It now routes through notifyUser() like every other trigger, so it must
    // produce the same two locale rows.
    const rows = await localeRows(a5.id)
    const locales = rows.map((r) => r._locale).sort()
    check(
      'A5 stored per-locale like the rest of the system',
      locales.join(',') === 'ar,en',
      `rows: [${locales.join(', ')}]`,
    )
    const blobs = rows.filter((r) => isJsonBlob(r.title) || isJsonBlob(r.message))
    check('A5 no JSON-stringified locale object', blobs.length === 0)

    // Severity: does a reader in the locale that was NOT written still get copy?
    const readEn = (await payload.findByID({ collection: 'notifications', id: a5.id, locale: 'en', depth: 0, overrideAccess: true })) as any
    const readAr = (await payload.findByID({ collection: 'notifications', id: a5.id, locale: 'ar', depth: 0, overrideAccess: true })) as any
    check(
      'A5 both locales render a non-empty title',
      Boolean(readEn?.title?.trim()) && Boolean(readAr?.title?.trim()),
      `en=${JSON.stringify(readEn?.title ?? null)} · ar=${JSON.stringify(readAr?.title ?? null)}`,
    )
  }

  // ------------------------------------------------------------ B. notifyUser
  section('B. notifyUser contract')

  const mkTemplate = async (key: string, channel: string, enabled: boolean) => {
    const doc = await payload.create({
      collection: 'notification-templates',
      data: { key, name: `Notify gate ${key}`, category: 'system', channel, enabled, subject: 's', body: 'b' } as any,
      overrideAccess: true,
    })
    created.notificationTemplates.push(Number(doc.id))
    return doc
  }

  // B1 — a disabled template suppresses the notification entirely.
  await mkTemplate(`gate_off_${RUN}`, 'both', false)
  const before = await countFor(agentId)
  await notifyUser({
    payload,
    userId: agentId,
    title: 'should not appear',
    message: 'should not appear',
    type: 'system',
    templateKey: `gate_off_${RUN}`,
  })
  const afterB1 = await countFor(agentId)
  check('B1 disabled template suppresses delivery', afterB1 === before, `rows ${before} → ${afterB1}`)

  // B2 — channel `email` must not create an in-app row.
  await mkTemplate(`gate_email_${RUN}`, 'email', true)
  const beforeB2 = await countFor(agentId)
  await notifyUser({
    payload,
    userId: agentId,
    title: 'email only',
    message: 'email only',
    type: 'system',
    templateKey: `gate_email_${RUN}`,
  })
  const afterB2 = await countFor(agentId)
  check('B2 channel `email` skips the in-app row', afterB2 === beforeB2, `rows ${beforeB2} → ${afterB2}`)

  // B3 — channel `in_app` creates the row.
  await mkTemplate(`gate_inapp_${RUN}`, 'in_app', true)
  await notifyUser({
    payload,
    userId: agentId,
    title: { en: 'In-app only', ar: 'داخل التطبيق فقط' },
    message: { en: 'in_app body', ar: 'نص داخل التطبيق' },
    type: 'system',
    templateKey: `gate_inapp_${RUN}`,
  })
  const b3 = await latestFor(agentId)
  check('B3 channel `in_app` creates the row', Boolean(b3), b3 ? `id ${b3.id}` : 'no row created')
  if (b3) await assertBilingual(b3.id, 'B3')

  // B4 — a plain-string message is en-only by design; no invented Arabic row.
  await notifyUser({
    payload,
    userId: agentId,
    title: 'Plain string copy',
    message: 'Plain string body',
    type: 'system',
  })
  const b4 = await latestFor(agentId)
  if (b4) {
    const rows = await localeRows(b4.id)
    check(
      'B4 plain-string copy stays en-only (no invented translation)',
      rows.length === 1 && rows[0]._locale === 'en',
      `rows: [${rows.map((r) => r._locale).join(', ')}]`,
    )
  }

  // -------------------------------------------------------------- C. consume
  section('C. Consume APIs')

  if (SKIP_HTTP) {
    console.log('  SKIP  all (--no-http)')
  } else if (!(await serverUp())) {
    check('dev server reachable', false, `${BASE} did not respond — start \`npm run dev\` or pass --no-http`)
  } else {
    const agentToken = await login(email('agent'), password)
    const otherToken = await login(email('other'), password)
    check('C0 login over HTTP returns a token', Boolean(agentToken && otherToken), agentToken ? '' : 'login failed')

    const anon = await api('/api/notifications', null)
    check('C1 unauthenticated GET is 401', anon.status === 401, `got ${anon.status}`)

    if (agentToken) {
      const mine = await api('/api/notifications', agentToken)
      const docs = Array.isArray(mine.body) ? (mine.body as any[]) : []
      check('C2 authenticated GET is 200', mine.status === 200, `got ${mine.status}`)
      check('C2 returns only the caller’s notifications', docs.length > 0 && docs.every((d) => d.user === agentId), `${docs.length} docs`)

      const badId = 999_999_999
      const missing = await api('/api/notifications', agentToken, { method: 'POST', body: JSON.stringify({ id: badId }) })
      check('C3 unknown id is 404', missing.status === 404, `got ${missing.status}`)

      if (otherToken) {
        const target = docs[0]?.id
        const cross = await api('/api/notifications', otherToken, { method: 'POST', body: JSON.stringify({ id: target }) })
        check('C4 another user cannot mark someone else’s read', cross.status === 403, `got ${cross.status}`)
        const otherList = await api('/api/notifications', otherToken)
        const otherDocs = Array.isArray(otherList.body) ? (otherList.body as any[]) : []
        check('C4 another user sees none of them', otherDocs.length === 0, `${otherDocs.length} leaked`)
      }

      const beforeUnread = docs.filter((d) => !d.readAt).length
      const markAll = await api('/api/notifications', agentToken, { method: 'POST', body: JSON.stringify({ markAll: true }) })
      check('C5 markAll is accepted', markAll.status === 200, `got ${markAll.status}`)
      const after = await api('/api/notifications', agentToken)
      const afterDocs = Array.isArray(after.body) ? (after.body as any[]) : []
      check(
        'C5 markAll clears every unread flag (drives the header badge)',
        afterDocs.length > 0 && afterDocs.every((d) => Boolean(d.readAt)),
        `${beforeUnread} unread before, ${afterDocs.filter((d) => !d.readAt).length} after`,
      )

      // C6 — the unread count the header derives from this endpoint.
      const unreadNow = afterDocs.filter((d) => !d.readAt).length
      check('C6 header unread count is 0 after markAll', unreadNow === 0, `computed ${unreadNow}`)
    }
  }

  // --------------------------------------------------------------- summary
  if (KEEP) {
    console.log(`\n--keep — fixtures left in place (run id ${RUN}).`)
    console.log(`  agent user ${agentId} · customer ${customerId} · other ${otherId} · applicant ${applicantId} · property ${propertyId}`)
  } else {
    await cleanup(payload)
  }

  const failed = results.filter((r) => !r.ok)
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
  if (failed.length) {
    console.log('Failures:')
    for (const f of failed) console.log(`  - ${f.label}${f.detail ? ` (${f.detail})` : ''}`)
  }
  await client.end()
  process.exit(failed.length ? 1 : 0)
}

main().catch(async (err) => {
  console.error('\nHARNESS ERROR:', err?.message ?? err)
  // A throw mid-run must not leave fixtures behind — that is how the first
  // version of this gate polluted the dev DB with an extra property and saved
  // search, which then produced a *duplicate* saved-search alert on the next run
  // and looked like a notification bug.
  if (payloadRef && !KEEP && created.users.length) {
    try {
      await cleanup(payloadRef)
    } catch (cleanupErr: any) {
      console.error('  cleanup also failed:', cleanupErr?.message ?? cleanupErr)
    }
  }
  try {
    await client.end()
  } catch {
    /* already closed */
  }
  process.exit(2)
})
