import { Pool, type QueryResult, type QueryResultRow } from 'pg'

declare global {
  var _opPostgresPool: Pool | undefined
  var _opDbInitPromise: Promise<void> | undefined
  var _opPgProbe: { ok: boolean; checkedAt: number; reason?: string } | undefined
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0)
}

function resolvePoolMax(): number {
  const raw = Number(process.env.DB_POOL_MAX)
  if (Number.isInteger(raw) && raw >= 1 && raw <= 50) return raw
  const total = Number(process.env.DB_POOL_TOTAL_CONNECTIONS)
  const instances = Number(process.env.DB_INSTANCE_COUNT) || 1
  if (Number.isFinite(total) && total > 4 && instances >= 1) {
    return Math.max(1, Math.floor((total - 4) / instances))
  }
  return 8
}

function buildConnectionConfig(rawUrl: string) {
  let ssl: false | { rejectUnauthorized: boolean } = false
  let normalizedUrl = rawUrl.trim()

  try {
    const parsed = new URL(normalizedUrl)
    const sslmode = parsed.searchParams.get('sslmode')
    if (sslmode && sslmode !== 'disable') {
      ssl = { rejectUnauthorized: false }
      if (sslmode === 'require' && !parsed.searchParams.has('uselibpqcompat')) {
        parsed.searchParams.set('uselibpqcompat', 'true')
        normalizedUrl = parsed.toString()
      }
    }
  } catch {
    if (normalizedUrl.includes('sslmode=require')) {
      ssl = { rejectUnauthorized: false }
    }
  }

  return {
    connectionString: normalizedUrl,
    ssl,
    max: resolvePoolMax(),
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 4_000,
  }
}

export function getPool(): Pool | null {
  const url = process.env.DATABASE_URL
  if (!url || !url.trim()) return null

  if (!global._opPostgresPool) {
    global._opPostgresPool = new Pool(buildConnectionConfig(url))
    global._opPostgresPool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL pool client:', err.message)
    })
  }
  return global._opPostgresPool
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  const pool = getPool()
  if (!pool) {
    throw new Error('Database is not configured')
  }
  try {
    return await pool.query<T>(text, params)
  } catch (err) {
    console.error('PostgreSQL query failure:', (err as Error).message)
    throw new Error('Database operation failed. Please try again.', { cause: err })
  }
}

export async function probePostgres(): Promise<{ ok: boolean; reason?: string }> {
  if (!isDatabaseConfigured()) return { ok: false }
  const cached = global._opPgProbe
  if (cached && (cached.ok || Date.now() - cached.checkedAt < 15_000)) {
    return { ok: cached.ok, reason: cached.reason }
  }
  try {
    const pool = getPool()
    if (!pool) return { ok: false }
    await pool.query('SELECT 1 AS alive')
    global._opPgProbe = { ok: true, checkedAt: Date.now() }
    return { ok: true }
  } catch (err) {
    const e = err as Error & { code?: string }
    const reason = `${e.code || 'ERR'}: ${(e.message || '').replace(/postgres(ql)?:\/\/\S+/gi, '[redacted]')}`
    if (!global._opPgProbe || global._opPgProbe.reason !== reason) {
      console.warn('PostgreSQL unreachable, falling back to in-memory store:', reason)
    }
    global._opPgProbe = { ok: false, checkedAt: Date.now(), reason }
    return { ok: false, reason }
  }
}

export async function isPostgresReady(): Promise<boolean> {
  const probe = await probePostgres()
  return probe.ok
}

export async function checkDbHealth(): Promise<{
  ok: boolean
  storage: 'postgres' | 'in-memory' | 'in-memory-fallback'
  reason?: string
}> {
  if (!isDatabaseConfigured()) {
    return { ok: true, storage: 'in-memory' }
  }
  global._opPgProbe = undefined
  const probe = await probePostgres()
  if (probe.ok) {
    return { ok: true, storage: 'postgres' }
  }
  return {
    ok: true,
    storage: 'in-memory-fallback',
    reason: probe.reason,
  }
}

export async function ensurePortalTables(): Promise<void> {
  const pool = getPool()
  if (!pool) return

  if (!global._opDbInitPromise) {
    global._opDbInitPromise = (async () => {
      await pool.query(`
        CREATE SEQUENCE IF NOT EXISTS op_prop_ref_seq START 100;
        CREATE SEQUENCE IF NOT EXISTS op_lead_ref_seq START 1000;
        CREATE SEQUENCE IF NOT EXISTS op_view_ref_seq START 1000;
        CREATE SEQUENCE IF NOT EXISTS op_dsr_ref_seq START 100;

        CREATE TABLE IF NOT EXISTS op_users (
          id INTEGER PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          phone TEXT NOT NULL DEFAULT '',
          name_en TEXT NOT NULL,
          name_ar TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'customer',
          status TEXT NOT NULL DEFAULT 'active',
          preferred_language TEXT NOT NULL DEFAULT 'en',
          password_hash TEXT,
          mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
          mfa_secret TEXT,
          session_version INTEGER NOT NULL DEFAULT 1,
          deletion_requested_at TIMESTAMPTZ,
          preferences JSONB,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS op_locations (
          id INTEGER PRIMARY KEY,
          slug TEXT NOT NULL UNIQUE,
          type TEXT NOT NULL,
          parent_id INTEGER,
          latitude DOUBLE PRECISION NOT NULL,
          longitude DOUBLE PRECISION NOT NULL,
          image TEXT NOT NULL DEFAULT '',
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          data JSONB NOT NULL
        );

        CREATE TABLE IF NOT EXISTS op_developers (
          id INTEGER PRIMARY KEY,
          slug TEXT NOT NULL UNIQUE,
          data JSONB NOT NULL
        );

        CREATE TABLE IF NOT EXISTS op_projects (
          id INTEGER PRIMARY KEY,
          reference TEXT NOT NULL UNIQUE,
          slug TEXT NOT NULL UNIQUE,
          developer_id INTEGER,
          location_id INTEGER,
          data JSONB NOT NULL
        );

        CREATE TABLE IF NOT EXISTS op_agents (
          id INTEGER PRIMARY KEY,
          user_id INTEGER NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          email TEXT NOT NULL,
          data JSONB NOT NULL
        );

        CREATE TABLE IF NOT EXISTS op_properties (
          id INTEGER PRIMARY KEY,
          reference TEXT NOT NULL UNIQUE,
          slug TEXT NOT NULL UNIQUE,
          slug_ar TEXT,
          purpose TEXT NOT NULL,
          property_type TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'draft',
          visibility TEXT NOT NULL DEFAULT 'public',
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          price NUMERIC(14,3) NOT NULL,
          location_id INTEGER NOT NULL,
          location_slug TEXT NOT NULL,
          assigned_agent_id INTEGER NOT NULL,
          published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          data JSONB NOT NULL
        );

        CREATE TABLE IF NOT EXISTS op_agent_applications (
          id INTEGER PRIMARY KEY,
          user_id INTEGER,
          email TEXT NOT NULL,
          full_name TEXT NOT NULL,
          phone TEXT NOT NULL,
          license_number TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS op_enquiries (
          id INTEGER PRIMARY KEY,
          reference TEXT NOT NULL UNIQUE,
          property_id INTEGER,
          project_id INTEGER,
          customer_id INTEGER,
          assigned_agent_id INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'new',
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS op_viewings (
          id INTEGER PRIMARY KEY,
          reference TEXT NOT NULL UNIQUE,
          property_id INTEGER NOT NULL,
          customer_id INTEGER NOT NULL,
          assigned_agent_id INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'requested',
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS op_follow_ups (
          id INTEGER PRIMARY KEY,
          lead_id INTEGER NOT NULL,
          agent_id INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          data JSONB NOT NULL
        );

        CREATE TABLE IF NOT EXISTS op_lead_activities (
          id INTEGER PRIMARY KEY,
          lead_id INTEGER NOT NULL,
          agent_id INTEGER NOT NULL,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS op_reviews (
          id INTEGER PRIMARY KEY,
          target_type TEXT NOT NULL,
          target_id INTEGER NOT NULL,
          customer_id INTEGER NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS op_favorites (
          user_id INTEGER NOT NULL,
          property_id INTEGER NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, property_id)
        );

        CREATE TABLE IF NOT EXISTS op_saved_searches (
          id INTEGER PRIMARY KEY,
          customer_id INTEGER NOT NULL,
          alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS op_notifications (
          id INTEGER PRIMARY KEY,
          user_id INTEGER NOT NULL,
          read BOOLEAN NOT NULL DEFAULT FALSE,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS op_consent_logs (
          id INTEGER PRIMARY KEY,
          email TEXT NOT NULL,
          purpose TEXT NOT NULL,
          granted BOOLEAN NOT NULL,
          source TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS op_audit_logs (
          id INTEGER PRIMARY KEY,
          actor_name TEXT NOT NULL,
          actor_role TEXT NOT NULL,
          action TEXT NOT NULL,
          resource TEXT NOT NULL,
          resource_id TEXT NOT NULL,
          summary TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `)
    })().catch((err) => {
      global._opDbInitPromise = undefined
      throw err
    })
  }

  return global._opDbInitPromise
}
