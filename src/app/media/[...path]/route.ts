import { getPayload } from 'payload'
import config from '@/payload.config'
import { authenticate } from '@/lib/auth'

// Legacy URLs must use the same collection access and download handler as new
// uploads. Never read the disk directly or accept an arbitrary storage prefix.
export const GET = async (request: Request, { params }: { params: Promise<{ path: string[] }> }) => {
  const notFound = () => new Response('Not found', {
    status: 404,
    headers: { 'Cache-Control': 'private, no-store' },
  })
  const { path: segments } = await params
  if (!segments.length || segments.some((part) => !part || part === '.' || part === '..' || /[/\\\x00]/.test(part))) {
    return notFound()
  }
  const filename = segments[segments.length - 1]
  const payload = await getPayload({ config: await config })
  const { user } = await authenticate(payload, request.headers)
  try {
    const { docs } = await payload.find({
      collection: 'media',
      where: { or: ['filename', 'sizes.thumbnail.filename', 'sizes.card.filename',
        'sizes.medium.filename', 'sizes.large.filename'].map((field) => ({ [field]: { equals: filename } })) },
      limit: 1,
      depth: 0,
      user,
      overrideAccess: false,
      select: { prefix: true },
    })
    if (!docs[0]) return notFound()
    const prefix = docs[0].prefix
    const location = `/api/media/file/${encodeURIComponent(filename)}${prefix ? `?prefix=${encodeURIComponent(prefix)}` : ''}`
    return new Response(null, {
      status: 307,
      headers: { Location: location, 'Cache-Control': 'private, no-store' },
    })
  } catch {
    return notFound()
  }
}
