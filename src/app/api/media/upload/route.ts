import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, guardMutationOrigin, requireRole } from '@/lib/auth'

const ALLOWED_EXT = new Set(['.webp', '.png', '.jpg', '.jpeg', '.pdf'])
const ALLOWED_MIME = new Set([
  'image/webp',
  'image/png',
  'image/jpeg',
  'application/pdf',
])
const MAX_BYTES = 5 * 1024 * 1024

export async function POST(req: NextRequest) {
  const csrfErr = guardMutationOrigin(req)
  if (csrfErr) return csrfErr

  const ctx = await getAuthContext(req)
  const gate = requireRole(ctx, ['agent', 'admin', 'super_admin'])
  if (!gate.ok) return gate.response

  try {
    const formData = await req.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'File must be between 1 byte and 5 MB' }, { status: 400 })
    }

    const ext = path.extname(file.name).toLowerCase()
    if (!ALLOWED_EXT.has(ext) || !ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: 'Only WebP, PNG, JPEG images and PDF floor plans are allowed' },
        { status: 400 },
      )
    }

    const uploadsDir = path.resolve(process.cwd(), 'media', 'uploads')
    await mkdir(uploadsDir, { recursive: true })

    const safeBase = `op-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`
    const targetPath = path.resolve(uploadsDir, safeBase)
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      return NextResponse.json({ error: 'Invalid upload path' }, { status: 403 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(targetPath, buffer)

    const storedKey = `uploads/${safeBase}`
    return NextResponse.json(
      {
        filename: storedKey,
        url: `/api/media/file/${encodeURIComponent(storedKey)}`,
        mimeType: file.type,
        size: file.size,
      },
      { status: 201 },
    )
  } catch {
    return NextResponse.json({ error: 'Failed to process file upload' }, { status: 500 })
  }
}
