/**
 * Custom multi-provider S3 adapter for the `media` upload collection.
 *
 * KEY DESIGN (PHASED_PLAN_S3_STORAGE.md, Option A):
 * - The adapter is bound on `media` ALWAYS, but `disableLocalStorage` is kept
 *   FALSE by the plugin. Payload therefore writes the file to disk AND passes
 *   `file.buffer` into `handleUpload`.
 * - Uploads resolve the active provider from `site-settings`. When configured,
 *   bytes are also written to S3; otherwise Payload owns the local upload.
 * - Both providers use same-origin URLs with Payload download access checks.
 *
 * Implements the `@payloadcms/plugin-cloud-storage` `Adapter` contract.
 */

import type {
  Adapter,
  GeneratedAdapter,
  HandleDelete,
  HandleUpload,
  StaticHandler,
  GenerateURL,
} from '@payloadcms/plugin-cloud-storage/types'
import { GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getActiveStorageConfig } from '@/lib/storageConfig'
import { getS3Client } from '@/storage/s3Client'
import path from 'path'
import { promises as fs } from 'fs'

const COLLECTION_PREFIX = 'media'

// Local-disk content types, used when serving files in the "no S3" fallback.
const LOCAL_MIME: Record<string, string> = {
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

function fileResponse(bytes: Buffer, contentType: string, range?: string | null): Response {
  const isImage = contentType.startsWith('image/')
  const headers = new Headers({
    'Content-Type': contentType,
    'Cache-Control': isImage
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=86400, stale-while-revalidate=604800',
    'X-Content-Type-Options': 'nosniff',
    'Accept-Ranges': 'bytes',
  })
  if (contentType === 'image/svg+xml')
    headers.set('Content-Security-Policy', "script-src 'none'; sandbox")
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range)
    const size = bytes.length
    const start = match?.[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]))
    const end = match?.[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
    if (
      !match ||
      (!match[1] && !match[2]) ||
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start > end ||
      start >= size
    ) {
      headers.set('Content-Range', `bytes */${size}`)
      return new Response(null, { status: 416, headers })
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`)
    headers.set('Content-Length', String(end - start + 1))
    // Cast to BodyInit: Node Buffer extends Uint8Array<ArrayBufferLike>, which TS DOM
    // lib rejects for BodyInit because BodyInit expects ArrayBuffer, not ArrayBufferLike.
    return new Response(bytes.subarray(start, end + 1) as unknown as BodyInit, { status: 206, headers })
  }
  headers.set('Content-Length', String(bytes.length))
  return new Response(bytes as unknown as BodyInit, { status: 200, headers })
}

// All media is stored flat under `media/<filename>` (the cloud-storage plugin
// injects `prefix` as a readOnly field, so a dynamic per-type subfolder prefix
// returned from the adapter is stripped on persist and never survives — keeping
// it flat is what the pre-folder-restructure behaviour did, and it is reliable).
function fileKey(_docPrefix: string | undefined, filename: string): string {
  const safe = filename.replace(/^\/+/, '')
  return `${COLLECTION_PREFIX}/${safe}`
}

// Resolve the uploaded bytes. Payload passes `file.data` as `buffer`, but for
// larger uploads (e.g. PDFs) the multipart parser keeps the file on disk at
// `tempFilePath` and leaves `buffer` empty — so we must fall back to reading it.
async function readUploadBuffer(file: any): Promise<Buffer> {
  if (file?.buffer && Buffer.isBuffer(file.buffer) && file.buffer.length > 0) return file.buffer
  if (typeof file?.buffer === 'string' && file.buffer.length > 0) return Buffer.from(file.buffer)
  if (file?.data && Buffer.isBuffer(file.data) && file.data.length > 0) return file.data
  if (file?.tempFilePath) {
    try {
      const fromDisk = await fs.readFile(file.tempFilePath)
      if (fromDisk.length > 0) return fromDisk
    } catch {
      /* ignore and fall through */
    }
  }
  return Buffer.alloc(0)
}

// Keep URLs same-origin so CMS provider changes need no image-host rebuild and
// every download passes through Payload's media access checks.
export const buildMediaUrl = async (filename: string, prefix?: string): Promise<string> => {
  const url = `/api/media/file/${encodeURIComponent(filename)}`
  return prefix ? `${url}?prefix=${encodeURIComponent(prefix)}` : url
}

export const multiProviderS3Adapter: Adapter = () => {
  const handleUpload: HandleUpload = async ({ data, file, req }) => {
    const cfg = await getActiveStorageConfig()
    if (!cfg) {
      // Local fallback: with `disableLocalStorage: false`, Payload already wrote
      // the file to the local staticDir (`media/`). Do NOT re-read/re-write the
      // buffer here — for large/temp-file uploads (e.g. PDFs) the temp file is
      // already consumed/removed by the time this runs, which made PDF uploads
      // fail with HTTP 400. Returning lets Payload own local storage, matching
      // the pre-folder-restructure behaviour that worked for every file type.
      return
    }
    const client = getS3Client(cfg)
    const docPrefix = (data as any)?.prefix as string | undefined
    const key = fileKey(docPrefix, file.filename)

    const put = (body: Buffer | string, contentType: string, name: string) =>
      client.send(
        new PutObjectCommand({
          Bucket: cfg.bucket,
          Key: fileKey(docPrefix, name),
          Body: body,
          ContentType: contentType,
          // Bucket policy must also prohibit public reads for restricted files.
          // Do not publish an object before it is attached to a document.
        }),
      )

    // Main file
    const mainBuffer = await readUploadBuffer(file)
    if (mainBuffer.length === 0) {
      throw new Error(`[storage] failed to read upload buffer for ${file.filename}`)
    }
    await put(mainBuffer, file.mimeType, file.filename)

    // Resized sizes (if present on this upload request)
    const sizes = (req.payloadUploadSizes as Record<string, Buffer> | undefined) ?? {}
    const sizeFilenames = (data as any)?.sizes as
      Record<string, { filename?: string; mimeType?: string }> | undefined
    if (sizeFilenames && typeof sizeFilenames === 'object') {
      await Promise.all(
        Object.entries(sizeFilenames).map(async ([sizeName, sizeData]) => {
          const buf = sizes[sizeName]
          if (buf && sizeData?.filename) {
            await put(buf, sizeData.mimeType ?? file.mimeType, sizeData.filename)
          }
        }),
      )
    }

    req.payload.logger.info?.(`[storage] uploaded ${key} to ${cfg.provider} bucket ${cfg.bucket}`)

    const url = await buildMediaUrl(file.filename, docPrefix)
    const sizeUrls: Record<string, { url: string }> = {}
    if (sizeFilenames && typeof sizeFilenames === 'object') {
      for (const [sizeName, sizeData] of Object.entries(sizeFilenames)) {
        if (sizeData?.filename) {
          sizeUrls[sizeName] = { url: await buildMediaUrl(sizeData.filename, docPrefix) }
        }
      }
    }
    // Persist `prefix` on the doc so the URL regenerates correctly on read.
    return { url, sizes: sizeUrls, prefix: docPrefix } as any
  }

  const handleDelete: HandleDelete = async ({ filename, doc, req }) => {
    const cfg = await getActiveStorageConfig()
    if (!cfg) {
      // Local storage: delete the file (and its resized sizes) from its subfolder.
      const base = path.join(process.cwd(), COLLECTION_PREFIX)
      const sub = ((doc as any)?.prefix || '').replace(/^media\/?/, '')
      const targets: string[] = []
      if (sub) targets.push(path.join(base, sub, filename))
      targets.push(path.join(base, filename))
      const sizes = (doc as any)?.sizes as Record<string, { filename?: string }> | undefined
      if (sizes && typeof sizes === 'object') {
        for (const s of Object.values(sizes)) {
          if (s?.filename) {
            if (sub) targets.push(path.join(base, sub, s.filename))
            targets.push(path.join(base, s.filename))
          }
        }
      }
      await Promise.all(targets.map((t) => fs.unlink(t).catch(() => undefined)))
      return
    }
    const client = getS3Client(cfg)
    const docPrefix = (doc as any)?.prefix as string | undefined
    try {
      await client.send(
        new DeleteObjectCommand({ Bucket: cfg.bucket, Key: fileKey(docPrefix, filename) }),
      )
      // Also delete resized sizes if present on the doc.
      const sizes = (doc as any)?.sizes as Record<string, { filename?: string }> | undefined
      if (sizes && typeof sizes === 'object') {
        await Promise.all(
          Object.values(sizes)
            .filter((s) => s?.filename)
            .map((s) =>
              client.send(
                new DeleteObjectCommand({
                  Bucket: cfg.bucket,
                  Key: fileKey(docPrefix, s.filename!),
                }),
              ),
            ),
        )
      }
    } catch (err) {
      req.payload.logger.error?.('[storage] failed to delete object from S3')
      req.payload.logger.error?.(err as any)
    }
  }

  // The plugin also applies this URL to previously uploaded media on read.
  const generateURL: GenerateURL = async ({ filename, prefix }) => {
    return buildMediaUrl(filename, prefix)
  }

  const staticHandler: StaticHandler = async (req, { params }) => {
    const filename = params.filename || ''
    const prefix = params.prefix || ''
    if (
      !filename ||
      /[/\\]/.test(filename) ||
      /[:\x00-\x1f]/.test(filename) ||
      filename === '.' ||
      filename === '..' ||
      /[:\x00-\x1f]/.test(prefix) ||
      prefix.split(/[/\\]/).some((part) => part === '..')
    ) {
      return new Response('Not found', { status: 404 })
    }
    const cfg = await getActiveStorageConfig()

    // No S3 provider configured → serve the local file from disk.
    // Files live in type-based subfolders (`media/<sub>/<file>`); older files
    // may still be flat in `media/`, so we try the subfolder first then flat.
    if (!cfg) {
      const base = path.join(process.cwd(), COLLECTION_PREFIX)
      const sub = (params.prefix || '').replace(/^media\/?/, '')
      const candidates: string[] = []
      if (sub) candidates.push(path.join(base, sub, filename))
      candidates.push(path.join(base, filename))
      for (const filePath of candidates) {
        if (!filePath.startsWith(base + path.sep)) continue
        try {
          const buf = await fs.readFile(filePath)
          const ext = path.extname(filename).toLowerCase()
          return fileResponse(
            buf,
            LOCAL_MIME[ext] ?? 'application/octet-stream',
            req.headers?.get('range'),
          )
        } catch {
          /* try next candidate */
        }
      }
      return new Response('Not found', { status: 404 })
    }

    const client = getS3Client(cfg)
    const key = fileKey(params.prefix, params.filename)
    try {
      const obj = await client.send(new GetObjectCommand({ Bucket: cfg.bucket, Key: key }))
      const bytes = await obj.Body?.transformToByteArray()
      if (!bytes) return new Response('Not found', { status: 404 })
      return fileResponse(
        Buffer.from(bytes),
        obj.ContentType ?? 'application/octet-stream',
        req.headers?.get('range'),
      )
    } catch {
      return new Response('Not found', { status: 404 })
    }
  }

  const generated: GeneratedAdapter = {
    name: 'multi-provider-s3',
    handleUpload,
    handleDelete,
    generateURL,
    staticHandler,
  }
  return generated
}
