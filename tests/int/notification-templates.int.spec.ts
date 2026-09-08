import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearNotificationTemplateCache,
  DEFAULT_NOTIFICATION_TEMPLATES,
  resolveTemplate,
  substituteTokens,
} from '@/lib/notificationTemplates'

/**
 * Pure unit coverage for the template resolver — no database required.
 *
 * These tests protect the wiring that makes `notification-templates` actually
 * take effect: previously the collection was authored and previewed but never
 * consulted at send time.
 */

function fakePayload(rows: Record<string, unknown>[]) {
  return {
    find: async ({ where }: any) => {
      const key = where?.key?.equals
      const docs = rows.filter((r) => r.key === key).slice(0, 1)
      return { docs, totalDocs: docs.length }
    },
  } as any
}

describe('substituteTokens', () => {
  it('replaces known tokens with their values', () => {
    expect(substituteTokens('Hi {{name}}, welcome', { name: 'Aisha' })).toBe('Hi Aisha, welcome')
  })

  it('leaves unresolved tokens verbatim so editors can spot missing data', () => {
    expect(substituteTokens('Hi {{name}}', {})).toBe('Hi {{name}}')
  })

  it('supports dotted paths and whitespace inside the braces', () => {
    expect(substituteTokens('{{ property.title }}', { property: { title: 'Marina' } })).toBe(
      'Marina',
    )
  })
})

describe('resolveTemplate', () => {
  beforeEach(() => {
    clearNotificationTemplateCache()
  })

  it('returns none when no row matches the key', async () => {
    const res = await resolveTemplate(fakePayload([]), 'enquiry_received', {})
    expect(res.status).toBe('none')
  })

  it('returns none for an empty key', async () => {
    const res = await resolveTemplate(fakePayload([]), '', {})
    expect(res.status).toBe('none')
  })

  it('renders subject and body from an enabled template', async () => {
    const res = await resolveTemplate(
      fakePayload([
        {
          key: 'enquiry_received',
          enabled: true,
          channel: 'both',
          subject: 'New enquiry from {{customerName}}',
          body: 'About {{propertyTitle}}',
        },
      ]),
      'enquiry_received',
      { customerName: 'Aisha', propertyTitle: 'Marina Heights' },
    )

    expect(res).toEqual({
      status: 'ok',
      channel: 'both',
      subject: 'New enquiry from Aisha',
      body: 'About Marina Heights',
    })
  })

  it('reports disabled so the caller suppresses the notification', async () => {
    const res = await resolveTemplate(
      fakePayload([{ key: 'enquiry_received', enabled: false, channel: 'email', body: 'x' }]),
      'enquiry_received',
    )
    expect(res.status).toBe('disabled')
  })

  it('treats a missing enabled flag as enabled', async () => {
    const res = await resolveTemplate(
      fakePayload([{ key: 'k', channel: 'in_app', subject: '', body: 'hi' }]),
      'k',
    )
    expect(res.status).toBe('ok')
  })

  it('degrades to none when the lookup throws', async () => {
    const broken = {
      find: async () => {
        throw new Error('relation does not exist')
      },
    } as any
    expect((await resolveTemplate(broken, 'enquiry_received')).status).toBe('none')
  })

  it('caches lookups and honours explicit invalidation', async () => {
    const rows: Record<string, unknown>[] = [
      { key: 'k', enabled: true, channel: 'both', subject: '', body: 'first' },
    ]
    const payload = fakePayload(rows)

    expect((await resolveTemplate(payload, 'k')).status).toBe('ok')

    rows[0].body = 'second'
    const cached = await resolveTemplate(payload, 'k')
    expect(cached.status === 'ok' && cached.body).toBe('first')

    clearNotificationTemplateCache('k')
    const fresh = await resolveTemplate(payload, 'k')
    expect(fresh.status === 'ok' && fresh.body).toBe('second')
  })
})

describe('DEFAULT_NOTIFICATION_TEMPLATES', () => {
  it('has unique keys', () => {
    const keys = DEFAULT_NOTIFICATION_TEMPLATES.map((t) => t.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('declares every token used in its own subject and body', () => {
    const pattern = /\{\{\s*([\w.]+)\s*\}\}/g
    for (const tpl of DEFAULT_NOTIFICATION_TEMPLATES) {
      const declared = new Set(tpl.variables.map((v) => v.token))
      const used = [...`${tpl.subject} ${tpl.body}`.matchAll(pattern)].map((m) => m[1])
      for (const token of used) {
        expect(declared, `${tpl.key} uses undeclared token ${token}`).toContain(token)
      }
    }
  })

  it('provides sample data for every declared token so previews render fully', () => {
    for (const tpl of DEFAULT_NOTIFICATION_TEMPLATES) {
      for (const v of tpl.variables) {
        expect(tpl.sampleData[v.token], `${tpl.key} missing sample for ${v.token}`).toBeDefined()
      }
    }
  })
})
