import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'

/**
 * Generate a stable, human-readable reference number.
 * Stored separately from the UUID primary key. Generated server-side only.
 */
export function generateReference(prefix: string, sequence: number): string {
  return `${prefix}-${String(sequence).padStart(6, '0')}`
}

/**
 * Next free sequence number for a `<prefix>-NNNNNN` reference.
 *
 * Derived from the **highest number already issued**, never from the row count.
 * A count-based sequence re-issues a number that is already taken the moment the
 * table has a gap — a deleted row, a failed insert, an import. With 8 rows whose
 * highest reference is `LEAD-000013`, `count + 1` yields `LEAD-000009`, which the
 * `unique` constraint rejects, so the public lead form answers 500 and keeps
 * doing so until something else happens to be deleted. Gaps are normal in a CRM
 * (leads are deleted, imports skip numbers), so counting is not a sequence.
 *
 * `reference` is zero-padded to a fixed width, which makes the database's
 * lexical sort the numeric order — so `sort: '-reference'` genuinely returns the
 * highest number issued for this prefix. A malformed or unpadded legacy value
 * would break that assumption, hence the guard below rather than a bare parse.
 *
 * Known limit: this is read-then-write, so two *simultaneous* creates can still
 * compute the same number; the unique constraint then rejects one of them. That
 * window is a true sequence's job (a Postgres `nextval`), not a hook's. It is
 * strictly narrower than the count-based bug, which failed on every create
 * whenever the table had a gap.
 */
export async function nextReferenceSequence(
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

  return (Number.isFinite(parsed) && parsed > 0 ? parsed : 0) + 1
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
