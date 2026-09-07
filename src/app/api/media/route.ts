import { authenticate } from '@/lib/auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { unauthorized } from '@/lib/routeGuard'

export const POST = async (request: Request) => {
  try {
    const payload = await getPayload({ config: await config })
    const { user } = await authenticate(payload, await headers())
    if (!user) return unauthorized()

    const formData = await request.formData()
    const file = formData.get('file')
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'Missing file.' }, { status: 400 })
    }

    const payloadForm = new FormData()
    payloadForm.append('file', file)

    const incomingHeaders = await headers()
    const cookie = incomingHeaders.get('cookie') || ''
    const token = cookie.match(/payload-token=([^;]+)/)?.[1]
    const uploadHeaders = new Headers()
    if (token) uploadHeaders.set('authorization', `JWT ${token}`)

    const res = await fetch(`${process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'}/api/media`, {
      method: 'POST',
      body: payloadForm,
      headers: uploadHeaders,
    })

    const text = await res.text()
    if (!res.ok) {
      return NextResponse.json({ error: text || `Upload failed with status ${res.status}` }, { status: res.status })
    }

    return NextResponse.json(JSON.parse(text))
  } catch (err: any) {
    console.error('Media upload error:', err)
    return NextResponse.json({ error: err?.message ?? 'Could not upload media.' }, { status: 400 })
  }
}
