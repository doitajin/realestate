import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  dispatchChannels,
  isSmsConfigured,
  isWhatsAppConfigured,
  sendSmsChannel,
  sendWhatsAppChannel,
  type OutboundMessage,
} from '@/lib/channels'

const msg: OutboundMessage = {
  to: { email: 'c@example.com', phone: '+968 9123 4567', userId: 1 },
  subject: 'Viewing confirmed',
  body: '<p>Hello<br/>Your viewing is <b>confirmed</b>.</p>',
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ ok: true }), { status: 200 }),
  ))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('isWhatsAppConfigured', () => {
  it('is false without any provider env (graceful no-op mode)', () => {
    expect(isWhatsAppConfigured()).toBe(false)
  })

  it('detects the Meta provider from its env vars', () => {
    vi.stubEnv('WHATSAPP_PROVIDER', 'meta')
    vi.stubEnv('WHATSAPP_API_KEY', 'k')
    vi.stubEnv('WHATSAPP_PHONE_NUMBER_ID', '123')
    expect(isWhatsAppConfigured()).toBe(true)
  })

  it('detects the Twilio provider from its env vars', () => {
    vi.stubEnv('WHATSAPP_PROVIDER', 'twilio')
    vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC')
    vi.stubEnv('TWILIO_AUTH_TOKEN', 'tok')
    vi.stubEnv('TWILIO_WHATSAPP_FROM', 'whatsapp:+14155238886')
    expect(isWhatsAppConfigured()).toBe(true)
  })
})

describe('sendWhatsAppChannel', () => {
  it('no-ops with a reason when nothing is configured', async () => {
    const res = await sendWhatsAppChannel(msg)
    expect(res).toEqual({ channel: 'whatsapp', sent: false, reason: 'WhatsApp provider not configured' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('posts to the Meta Graph API with a Bearer token and plain-text body', async () => {
    vi.stubEnv('WHATSAPP_PROVIDER', 'meta')
    vi.stubEnv('WHATSAPP_API_KEY', 'meta-token')
    vi.stubEnv('WHATSAPP_PHONE_NUMBER_ID', '999')
    vi.stubEnv('WHATSAPP_GRAPH_VERSION', 'v21.0')

    const res = await sendWhatsAppChannel(msg)
    expect(res.sent).toBe(true)

    const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(url).toBe('https://graph.facebook.com/v21.0/999/messages')
    expect(init.headers.authorization).toBe('Bearer meta-token')
    const body = JSON.parse(init.body)
    expect(body.to).toBe('+96891234567')
    expect(body.type).toBe('text')
    expect(body.text.body).toBe('Hello\nYour viewing is confirmed.')
  })

  it('posts form-encoded to Twilio when WHATSAPP_PROVIDER=twilio', async () => {
    vi.stubEnv('WHATSAPP_PROVIDER', 'twilio')
    vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC123')
    vi.stubEnv('TWILIO_AUTH_TOKEN', 'secret')
    vi.stubEnv('TWILIO_WHATSAPP_FROM', '+14155238886')

    const res = await sendWhatsAppChannel(msg)
    expect(res.sent).toBe(true)

    const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(url).toBe('https://api.twilio.com/2010-04-01/Accounts/AC123/Messages.json')
    expect(init.headers.authorization).toMatch(/^Basic /)
    expect(init.headers['content-type']).toContain('application/x-www-form-urlencoded')
    expect(init.body).toContain('From=whatsapp%3A%2B14155238886')
    expect(init.body).toContain('To=whatsapp%3A%2B96891234567')
  })

  it('returns the provider error instead of throwing when the send fails', async () => {
    vi.stubEnv('WHATSAPP_PROVIDER', 'meta')
    vi.stubEnv('WHATSAPP_API_KEY', 'k')
    vi.stubEnv('WHATSAPP_PHONE_NUMBER_ID', '1')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'bad token' } }), { status: 401 }),
    ))

    const res = await sendWhatsAppChannel(msg)
    expect(res.sent).toBe(false)
    expect(res.reason).toBeDefined()
  })

  it('reports a missing phone instead of attempting a send', async () => {
    const res = await sendWhatsAppChannel({ ...msg, to: { email: 'c@example.com' } })
    expect(res).toEqual({ channel: 'whatsapp', sent: false, reason: 'no phone number' })
  })
})

describe('sendSmsChannel', () => {
  it('is unconfigured without Twilio SMS env', () => {
    expect(isSmsConfigured()).toBe(false)
  })

  it('no-ops with a reason when unconfigured', async () => {
    const res = await sendSmsChannel(msg)
    expect(res).toEqual({ channel: 'sms', sent: false, reason: 'SMS provider not configured' })
  })

  it('sends through Twilio with Basic auth when configured', async () => {
    vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC9')
    vi.stubEnv('TWILIO_AUTH_TOKEN', 'tok')
    vi.stubEnv('TWILIO_SMS_FROM', '+15550001111')

    const res = await sendSmsChannel(msg)
    expect(res.sent).toBe(true)

    const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(url).toBe('https://api.twilio.com/2010-04-01/Accounts/AC9/Messages.json')
    expect(init.body).toContain('To=%2B96891234567')
    expect(init.body).toContain('Body=')
  })
})

describe('dispatchChannels', () => {
  it('fans out to every requested channel in parallel', async () => {
    const results = await dispatchChannels(['in_app', 'whatsapp'], msg)
    expect(results.map((r) => r.channel)).toEqual(['in_app', 'whatsapp'])
    expect(results[0]).toEqual({ channel: 'in_app', sent: true })
    expect(results[1].sent).toBe(false) // unconfigured in this env
  })
})
