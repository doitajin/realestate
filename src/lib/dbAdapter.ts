import net from 'node:net'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { resolvePoolMax } from '@/lib/dbPool'

export type ActiveDbDialect = 'postgres' | 'sqlite'

let cachedDialect: ActiveDbDialect = 'postgres'

export function getActiveDbDialect(): ActiveDbDialect {
  return cachedDialect
}

function canReachTcp(host: string, port: number, timeoutMs = 250): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port })
    const done = (ok: boolean) => {
      socket.removeAllListeners()
      socket.destroy()
      resolve(ok)
    }
    socket.setTimeout(timeoutMs)
    socket.once('connect', () => done(true))
    socket.once('timeout', () => done(false))
    socket.once('error', () => done(false))
  })
}

/**
 * Selects Postgres in production/configured environments, or falls back to an
 * embedded SQLite database when no local Postgres server is reachable (e.g.
 * sandbox preview before an external DATABASE_URL is attached).
 */
export async function resolvePayloadDbAdapter() {
  const driverOverride = (process.env.PAYLOAD_DB_DRIVER || '').trim().toLowerCase()
  const rawUrl = (process.env.DATABASE_URL || '').trim()

  let usePostgres = false
  if (driverOverride === 'postgres' && rawUrl) {
    usePostgres = true
  } else if (driverOverride !== 'sqlite' && rawUrl) {
    try {
      const parsed = new URL(rawUrl)
      const host = parsed.hostname
      const port = Number(parsed.port || 5432)
      const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1'
      usePostgres = isLocal ? await canReachTcp(host, port) : true
    } catch {
      usePostgres = false
    }
  }

  if (usePostgres && rawUrl) {
    cachedDialect = 'postgres'
    return postgresAdapter({
      pool: {
        connectionString: rawUrl,
        max: resolvePoolMax(),
        idleTimeoutMillis: 10_000,
        connectionTimeoutMillis: 10_000,
      },
      push: process.env.NODE_ENV !== 'production' && process.env.PAYLOAD_DB_PUSH === 'true',
    })
  }

  cachedDialect = 'sqlite'
  return sqliteAdapter({
    client: {
      url: process.env.SQLITE_URL || 'file:./.data/payload.db',
    },
    push: true,
  })
}
