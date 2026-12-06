import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> },
) {
  try {
    const { filename } = await context.params
    const decoded = decodeURIComponent(filename)
    if (!decoded || decoded.includes('..') || decoded.includes('\\')) {
      return NextResponse.json({ error: 'Invalid filename' }, { status: 400 })
    }

    const mediaDir = path.resolve(process.cwd(), 'media')
    const relPath = decoded.startsWith('uploads/')
      ? path.join('uploads', path.basename(decoded))
      : path.basename(decoded)

    const filePath = path.resolve(mediaDir, relPath)
    if (!filePath.startsWith(mediaDir + path.sep)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const data = await readFile(filePath)
    const ext = path.extname(filePath).toLowerCase()
    const contentType =
      ext === '.webp'
        ? 'image/webp'
        : ext === '.png'
          ? 'image/png'
          : ext === '.jpg' || ext === '.jpeg'
            ? 'image/jpeg'
            : ext === '.pdf'
              ? 'application/pdf'
              : 'application/octet-stream'

    return new NextResponse(data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
        'Content-Disposition': ext === '.pdf' ? 'inline' : 'inline',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Media file not found' }, { status: 404 })
  }
}
