// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRuntimeServerUrl, readRuntimePublicEnv } from '@/lib/runtimeEnv'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('runtime server URL — server', () => {
  it('prefers the runtime SERVER_URL over the build-time public value', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'http://localhost:3000')
    vi.stubEnv('SERVER_URL', 'https://portal.example.com')
    expect(getRuntimeServerUrl()).toBe('https://portal.example.com')
  })

  it('falls back to the build-time public value when SERVER_URL is unset', () => {
    vi.stubEnv('SERVER_URL', '')
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://build.example.com')
    expect(getRuntimeServerUrl()).toBe('https://build.example.com')
  })

  it('falls back to localhost without throwing on a malformed value', () => {
    vi.stubEnv('SERVER_URL', 'not a url')
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', '')
    expect(getRuntimeServerUrl()).toBe('http://localhost:3000')
  })

  it('publishes the runtime SERVER_URL to the browser bundle', () => {
    vi.stubEnv('SERVER_URL', 'https://portal.example.com')
    expect(readRuntimePublicEnv()).toEqual({
      NEXT_PUBLIC_SERVER_URL: 'https://portal.example.com',
    })
  })
})

describe('runtime server URL — browser', () => {
  it('uses the injected runtime env over the inlined build value', () => {
    vi.stubGlobal('window', {
      __ENV__: { NEXT_PUBLIC_SERVER_URL: 'https://portal.example.com' },
      location: { origin: 'https://stale.example.com' },
    })
    expect(getRuntimeServerUrl()).toBe('https://portal.example.com')
  })

  it('falls back to the current origin when nothing is configured', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', '')
    vi.stubGlobal('window', { location: { origin: 'https://live.example.com' } })
    expect(getRuntimeServerUrl()).toBe('https://live.example.com')
  })
})
