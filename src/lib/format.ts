import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { getActiveDbDialect } from '@/lib/dbAdapter'

/**
 * Generate a stable, human-readable reference number.
 * Stored separately from the UUID primary key. Generated server-side only.
 */
export function generateReference(prefix: string, sequence: number): string {
  return `${prefix}-${String(sequence).padStart(6, '0')}`
}

async function readHighestReference(
  payload: Payload,
  collection: string,
  prefix: string,
): Promise<number> {
  const { docs } = await payload.find({
    collection: collection as never,
    where: { reference: { like: `${prefix}-` } },
    sort: '-reference',
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const highest = (docs[0] as { reference?: string } | undefined)?.reference
  const parsed =
    typeof highest === 'string' ? Number.parseInt(highest.slice(prefix.length + 1), 10) : Number.NaN
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

/**
 * Next free sequence number for a `<prefix>-NNNNNN` reference, allocated
 * atomically via a Postgres sequence or SQLite `_op_ref_sequences` table.
 */
export async function nextReferenceSequence(
  payload: Payload,
  collection: string,
  prefix: string,
): Promise<number> {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || 'ref'
  const db = payload.db as any

  if (getActiveDbDialect() === 'postgres' && db?.pool?.query) {
    const seqName = `op_ref_seq_${safePrefix}`
    try {
      const res = await db.pool.query(`SELECT nextval($1)::bigint AS val`, [seqName])
      const val = Number(res.rows?.[0]?.val)
      if (Number.isFinite(val) && val > 0) return val
    } catch {
      const currentMax = await readHighestReference(payload, collection, prefix)
      const startAt = currentMax + 1
      await db.pool
        .query(`CREATE SEQUENCE IF NOT EXISTS "${seqName}" START WITH ${startAt} INCREMENT BY 1`)
        .catch(() => null)
      const res = await db.pool
        .query(`SELECT nextval($1)::bigint AS val`, [seqName])
        .catch(() => null)
      const val = Number(res?.rows?.[0]?.val)
      if (Number.isFinite(val) && val > 0) return val
    }
  }

  if (getActiveDbDialect() === 'sqlite') {
    try {
      const { createClient } = await import('@libsql/client')
      const seqDb = createClient({ url: 'file:./.data/sequences.db' })
      try {
        await seqDb.execute(
          `CREATE TABLE IF NOT EXISTS _op_ref_sequences (prefix TEXT PRIMARY KEY, val INTEGER NOT NULL)`,
        )
        const updated = await seqDb.execute({
          sql: `UPDATE _op_ref_sequences SET val = val + 1 WHERE prefix = ? RETURNING val`,
          args: [prefix],
        })
        const existingVal = Number(updated?.rows?.[0]?.val ?? updated?.rows?.[0]?.[0])
        if (Number.isFinite(existingVal) && existingVal > 0) return existingVal

        const currentMax = await readHighestReference(payload, collection, prefix)
        const inserted = await seqDb.execute({
          sql: `INSERT INTO _op_ref_sequences (prefix, val) VALUES (?, ?)
                ON CONFLICT(prefix) DO UPDATE SET val = _op_ref_sequences.val + 1
                RETURNING val`,
          args: [prefix, currentMax + 1],
        })
        const nextVal = Number(inserted?.rows?.[0]?.val ?? inserted?.rows?.[0]?.[0])
        if (Number.isFinite(nextVal) && nextVal > 0) return nextVal
      } finally {
        seqDb.close()
      }
    } catch {
      // Fall back to readHighestReference below if DDL/query fails unexpectedly
    }
  }

  return (await readHighestReference(payload, collection, prefix)) + 1
}

/**
 * Normalize a string into a URL-safe slug.
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 280)
}

// ─────────────────────────────────────────────────────────────────────────────
// Locale-aware slugs
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Marks that sit *inside* an Arabic word and carry no lexical weight: the
 * tashkeel vowel marks (U+064B–U+0652), the superscript alef (U+0670) and the
 * tatweel elongation stroke (U+0640).
 */
const ARABIC_MARKS = /[\u064B-\u0652\u0670\u0640]/g

/** Letter forms that differ only in shape: آ أ إ ٱ. All fold to bare alef. */
const ARABIC_ALEF_FORMS = /[\u0622\u0623\u0625\u0671]/g

const ARABIC_INDIC_DIGITS = /[\u0660-\u0669]/g
const EXTENDED_ARABIC_INDIC_DIGITS = /[\u06F0-\u06F9]/g

/** Arabic-Indic digit → its ASCII counterpart, by codepoint offset. */
const toAsciiDigit = (zero: number) => (d: string) => String(d.charCodeAt(0) - zero)

/**
 * Normalize a string into a URL-safe slug **for a specific locale**.
 *
 * `slugify` is ASCII-only by design — it keeps `[a-z0-9]` and drops everything
 * else, so it returns an **empty string** for a purely Arabic title
 * (`slugify('فيلا فاخرة')` → `''`). Any caller that may receive Arabic must use
 * this function instead; that is the whole reason it exists.
 *
 * The Arabic branch keeps the letters rather than transliterating, so
 * `/ar/properties/فيلا-فاخرة-في-الموج` stays readable and carries the Arabic
 * keywords. Latin characters survive too, so a mixed title such as
 * `Luxury فيلا` keeps both halves.
 *
 * ── Normalisation is correctness, not cosmetics ─────────────────────────────
 * `فيلا` written with `أ` and with `ا` are different strings, as are `ة` vs `ه`
 * and `ى` vs `ي` — all three pairs are interchangeable in everyday Arabic
 * typing. Without folding, the same listing gets two different URLs depending
 * on who typed the title, which produces broken links and duplicate pages. The
 * order below matters: strip the in-word marks first, then fold the letters.
 *
 * Not applied to the result: percent-encoding. The slug is stored raw so that
 * lookups compare like with like; encoding is the router's business.
 */
export function slugifyLocale(input: string, locale: string): string {
  if (locale !== 'ar') return slugify(input)

  return input
    .normalize('NFKC')
    .replace(ARABIC_MARKS, '')
    .replace(ARABIC_ALEF_FORMS, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0649/g, '\u064A')
    .replace(ARABIC_INDIC_DIGITS, toAsciiDigit(0x0660))
    .replace(EXTENDED_ARABIC_INDIC_DIGITS, toAsciiDigit(0x06f0))
    .toLowerCase()
    .replace(/[^\u0621-\u064A\u066E-\u06D3a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 280)
}

/**
 * Resolved currency configuration (from the site-settings global).
 * `null` means "not loaded yet" — callers should warm it via loadCurrencyConfig().
 */
export interface ResolvedCurrency {
  code: string
  country: string
  symbol: string
  position: 'before' | 'after'
  decimals: number
  thousandSep: string
  decimalSep: string
}

let cachedCurrency: ResolvedCurrency | null = null
let pendingCurrency: Promise<ResolvedCurrency> | null = null

/** Force the next read to re-fetch from the DB (call after site-settings change). */
export function invalidateCurrencyConfig(): void {
  cachedCurrency = null
  pendingCurrency = null
}

const FALLBACK: ResolvedCurrency = {
  code: 'OMR',
  country: '',
  symbol: '',
  position: 'before',
  decimals: 0,
  thousandSep: ',',
  decimalSep: '.',
}

/**
 * Warm the currency config cache. Reads the `currency` group from site-settings
 * once and caches it for the lifetime of the process. This is the ONLY place
 * that reads the backend currency config, so calling it once per request (e.g.
 * in a root layout) makes formatPrice() everywhere currency-aware without
 * needing every call site to be async. Safe to call repeatedly; subsequent
 * calls reuse the cached promise.
 *
 * Optionally accepts a pre-fetched `siteSettings` object (e.g. from the cached
 * getSiteSettings() call in layout) to skip the redundant DB roundtrip.
 */
export async function loadCurrencyConfig(siteSettings?: any): Promise<ResolvedCurrency> {
  if (cachedCurrency) return cachedCurrency
  if (!pendingCurrency) {
    pendingCurrency = (async () => {
      try {
        const settings = siteSettings ?? await (async () => {
          const payload = await getPayload({ config: await config })
          return (await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)) as any
        })()
        const c = settings?.currency
        if (c) {
          const resolved: ResolvedCurrency = {
            code: c.defaultCurrencyCode || 'OMR',
            country: c.defaultCountry || '',
            symbol: c.defaultCurrencySymbol || '',
            position: c.currencyPosition === 'after' ? 'after' : 'before',
            decimals: typeof c.currencyDecimalPlaces === 'number' ? c.currencyDecimalPlaces : 0,
            thousandSep: c.currencyThousandSeparator ?? ',',
            decimalSep: c.currencyDecimalSeparator ?? '.',
          }
          cachedCurrency = resolved
          return resolved
        }
      } catch {
        // fall through to fallback
      }
      cachedCurrency = FALLBACK
      return FALLBACK
    })()
  }
  return pendingCurrency
}

/**
 * Locale-aware currency formatting driven by the backend site-settings
 * (currency group). Call loadCurrencyConfig() once per request to make this
 * reflect the CMS config; otherwise it falls back to OMR with 0 decimals.
  *
  * The `currency` arg (per-property ISO code) overrides the global default, but
  * symbol/position/decimals/separators always come from the resolved config.
  */
export function formatPrice(amount: number, currency?: string, locale = 'en'): string {
  const cfg = cachedCurrency ?? FALLBACK
  // The global site-settings currency is authoritative. The per-property
  // `currency` field is a read-only OMR-only select (see Properties collection),
  // so it must NOT shadow the CMS-configured default code — use it only as a
  // last-resort fallback when the resolved config has no code.
  const code = cfg.code || currency || 'OMR'
  try {
    const parts = new Intl.NumberFormat(locale === 'ar' ? 'ar-OM' : 'en-OM', {
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals,
      useGrouping: true,
    }).format(amount)
    const symbol = cfg.symbol
    if (!symbol) {
      // No symbol configured: show the ISO code (e.g. "OMR 1,234.000").
      return `${code} ${parts}`
    }
    return cfg.position === 'after' ? `${parts} ${symbol}` : `${symbol} ${parts}`
  } catch {
    return `${amount.toLocaleString()} ${code}`
  }
}

/**
 * Awaitable variant of the resolver. Server components that render prices should
 * call this once per request (or rely on <CurrencyProvider>) so the module cache
 * is populated before any formatPrice() call. Returns the resolved config.
 */
export async function getCurrency(): Promise<ResolvedCurrency> {
  return loadCurrencyConfig()
}

/**
 * Synchronous read of the already-resolved currency config. Intended for use
 * AFTER `loadCurrencyConfig()` (or `getCurrency()`) has been awaited — e.g. inside
 * the CurrencyProvider server component, which awaits the warm before reading.
 * Returns FALLBACK if the cache was never populated.
 */
export function getResolvedCurrencySync(): ResolvedCurrency {
  return cachedCurrency ?? FALLBACK
}
