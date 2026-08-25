import { promises as fs } from 'fs'
import path from 'path'

// Serves uploaded media directly from the on-disk `media/` folder structure
// at `/media/<sub>/<file>`, so the frontend loads files from the folder
// rather than Payload's `/api/media/file/...` upload route.
const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
}

export const GET = async (req: Request, { params }: { params: Promise<{ path: string[] }> }) => {
  const { path: segments } = await params
  const rel = segments.join('/').replace(/^(\.\.[/\\])+/, '')
  if (!rel) return new Response('Not found', { status: 404 })

  const base = path.join(process.cwd(), 'media')
  const filePath = path.join(base, rel)

  // Guard against path traversal outside the media folder.
  if (filePath !== base && !filePath.startsWith(base + path.sep)) {
    return new Response('Not found', { status: 404 })
  }

  let buf: Buffer
  try {
    buf = await fs.readFile(filePath)
  } catch {
    return new Response('Not found', { status: 404 })
  }

  const ext = path.extname(rel).toLowerCase()
  const contentType = MIME[ext] ?? 'application/octet-stream'
  const size = buf.length
  const range = req.headers.get('range')

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range)
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0
      const end = match[2] ? parseInt(match[2], 10) : size - 1
      if (
        Number.isNaN(start) ||
        Number.isNaN(end) ||
        start > end ||
        start < 0 ||
        end >= size
      ) {
        return new Response('Range Not Satisfiable', {
          status: 416,
          headers: { 'Content-Range': `bytes */${size}` },
        })
      }
      const chunk = buf.subarray(start, end + 1)
      return new Response(chunk, {
        status: 206,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(chunk.length),
          'Content-Range': `bytes ${start}-${end}/${size}`,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
    }
  }

  return new Response(buf, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(size),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
