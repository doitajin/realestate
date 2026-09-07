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
    const file = formData.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'Missing file.' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const uploaded = await payload.create({
      collection: 'media',
      data: {
        alt: file.name,
        filename: file.name,
        mimeType: file.type || 'application/octet-stream',
        filesize: file.size,
        width: undefined as any,
        height: undefined as any,
      } as any,
      file: buffer,
      user,
    })

    const media = await payload.findByID({
      collection: 'media',
      id: (uploaded as any).id,
      overrideAccess: true,
    })

    return NextResponse.json(media)
  } catch (err: any) {
    console.error('Media upload error:', err)
    return NextResponse.json(
      { error: err?.message ?? 'Could not upload media.' },
      { status: 400 },
    )
  }
}
