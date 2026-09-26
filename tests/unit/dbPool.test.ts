import { describe, expect, it } from 'vitest'
import { DEFAULT_POOL_MAX, RESERVED_CONNECTIONS, resolvePoolMax, type PoolEnv } from '@/lib/dbPool'

/**
 * Regression guard for the production outage mode: the app pool defaulted to 20
 * while the managed Postgres instance caps `max_connections` at 20 — shared with
 * Aiven's own backends and every app replica. The pool then claimed the whole
 * database and the next connection request surfaced as a bare 500.
 */
describe('resolvePoolMax', () => {
  it('defaults well below a managed instance cap when nothing is configured', () => {
    expect(resolvePoolMax({})).toBe(DEFAULT_POOL_MAX)
    // The Aiven instance this app runs against reports max_connections = 20.
    expect(DEFAULT_POOL_MAX).toBeLessThan(20)
  })

  it('honours an explicit DB_POOL_MAX', () => {
    expect(resolvePoolMax({ DB_POOL_MAX: '6' })).toBe(6)
  })

  it('lets DB_POOL_MAX override the shared budget', () => {
    expect(
      resolvePoolMax({ DB_POOL_MAX: '12', DB_POOL_TOTAL_CONNECTIONS: '20', DB_INSTANCE_COUNT: '2' }),
    ).toBe(12)
  })

  it('divides the shared remainder across instances', () => {
    // (20 - 4) / 2 = 8
    expect(resolvePoolMax({ DB_POOL_TOTAL_CONNECTIONS: '20', DB_INSTANCE_COUNT: '2' })).toBe(8)
    // (20 - 4) / 4 = 4
    expect(resolvePoolMax({ DB_POOL_TOTAL_CONNECTIONS: '20', DB_INSTANCE_COUNT: '4' })).toBe(4)
  })

  it('assumes a single instance when the count is not stated', () => {
    expect(resolvePoolMax({ DB_POOL_TOTAL_CONNECTIONS: '20' })).toBe(20 - RESERVED_CONNECTIONS)
  })

  it('never exceeds the stated instance cap', () => {
    const max = resolvePoolMax({ DB_POOL_TOTAL_CONNECTIONS: '20' })
    expect(max).toBeLessThanOrEqual(20)
  })

  it('never returns less than one connection', () => {
    expect(resolvePoolMax({ DB_POOL_TOTAL_CONNECTIONS: '20', DB_INSTANCE_COUNT: '99' })).toBe(1)
    // A cap smaller than the reserve must not go negative.
    expect(resolvePoolMax({ DB_POOL_TOTAL_CONNECTIONS: '2' })).toBe(1)
  })

  it('ignores malformed values instead of producing NaN', () => {
    expect(resolvePoolMax({ DB_POOL_MAX: 'abc' })).toBe(DEFAULT_POOL_MAX)
    expect(resolvePoolMax({ DB_POOL_MAX: '0' })).toBe(DEFAULT_POOL_MAX)
    expect(resolvePoolMax({ DB_POOL_MAX: '-5' })).toBe(DEFAULT_POOL_MAX)
    expect(resolvePoolMax({ DB_POOL_MAX: '2.5' })).toBe(DEFAULT_POOL_MAX)
    expect(resolvePoolMax({ DB_POOL_MAX: '   ' })).toBe(DEFAULT_POOL_MAX)
    expect(resolvePoolMax({ DB_POOL_TOTAL_CONNECTIONS: 'nope' })).toBe(DEFAULT_POOL_MAX)
    // A malformed instance count falls back to 1 rather than dividing by NaN.
    expect(resolvePoolMax({ DB_POOL_TOTAL_CONNECTIONS: '20', DB_INSTANCE_COUNT: 'x' })).toBe(16)
  })

  it('always returns a positive integer', () => {
    const cases: PoolEnv[] = [
      {},
      { DB_POOL_MAX: '7' },
      { DB_POOL_TOTAL_CONNECTIONS: '20', DB_INSTANCE_COUNT: '3' },
      { DB_POOL_TOTAL_CONNECTIONS: '1' },
    ]
    for (const env of cases) {
      const value = resolvePoolMax(env)
      expect(Number.isInteger(value), `not an integer for ${JSON.stringify(env)}`).toBe(true)
      expect(value).toBeGreaterThan(0)
    }
  })
})
