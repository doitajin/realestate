/**
 * Custom multi-provider S3 adapter for the `media` upload collection.
 *
 * KEY DESIGN (PHASED_PLAN_S3_STORAGE.md, Option A):
 * - The adapter is bound on `media` ALWAYS, but `disableLocalStorage` is kept
 *   FALSE by the plugin. Payload therefore writes the file to disk AND passes
 *   `file.buffer` into `handleUpload`.
 * - Inside each call we resolve the active provider from `site-settings`:
 *     • provider configured  → PutObject (main + sizes), return S3 url(s)
 *     • provider NOT configured → return undefined ⇒ Payload keeps the LOCAL url
 *   This is the "no S3 → local storage" fallback, with no restart and no data loss.
 *
 * Implements the `@payloadcms/plugin-cloud-storage` `Adapter` contract.
 */

import type { Adapter, GeneratedAdapter, HandleDelete, HandleUpload, StaticHandler, GenerateURL } from '@payloadcms/plugin-cloud-storage/types'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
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

/** Build the public URL for a stored object. */
function publicUrl(cfg: NonNullable<Awaited<ReturnType<typeof getActiveStorageConfig>>>, key: string): string {
  if (cfg.publicBaseUrl) return `${cfg.publicBaseUrl.replace(/\/+$/, '')}/${key}`
  if (cfg.endpoint) return `${cfg.endpoint.replace(/\/+$/, '')}/${cfg.bucket}/${key}`
  // AWS virtual-hosted default
  return `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com/${key}`
}

// Shared URL builder used both by the adapter's `generateURL` (S3 fallback path)
// and by the plugin's `generateFileURL` option, which overrides the *persisted*
// `url` at read time so legacy docs (uploaded before the `/media/...` scheme)
// also resolve to the folder-style URL.
export const buildMediaUrl = async (filename: string, prefix?: string): Promise<string> => {
  const cfg = await getActiveStorageConfig()
  if (!cfg) {
    const sub = (prefix || '').replace(/^media\/?/, '')
    return sub ? `/media/${sub}/${filename}` : `/media/${filename}`
  }
  return publicUrl(cfg, fileKey(prefix, filename))
}

export const multiProviderS3Adapter: Adapter = () => {
  const handleUpload: HandleUpload = async ({ data, file, req }) => {
    const cfg = await getActiveStorageConfig()
    if (!cfg) {
      // Local storage: write the file (and its resized sizes) flat under
      // `media/`. We deliberately do NOT use a per-type subfolder — the
      // cloud-storage plugin injects `prefix` as a readOnly field, so a dynamic
      // subfolder prefix returned here is stripped on persist and the file ends
      // up in the wrong place. Flat storage is reliable and matches the
      // pre-folder-restructure behaviour.
      const dir = path.join(process.cwd(), COLLECTION_PREFIX)
      await fs.mkdir(dir, { recursive: true })

      const mainBuffer = await readUploadBuffer(file)
      if (mainBuffer.length === 0) {
        throw new Error(`[storage] failed to read upload buffer for ${file.filename}`)
      }
      await fs.writeFile(path.join(dir, file.filename), mainBuffer)

      const sizes = (req.payloadUploadSizes as Record<string, Buffer> | undefined) ?? {}
      const sizeFilenames = (data as any)?.sizes as
        | Record<string, { filename?: string; mimeType?: string }>
        | undefined
      const sizeUrls: Record<string, { url: string }> = {}
      if (sizeFilenames && typeof sizeFilenames === 'object') {
        for (const [sizeName, sizeData] of Object.entries(sizeFilenames)) {
          const buf = sizes[sizeName]
          if (buf && sizeData?.filename) {
            await fs.writeFile(path.join(dir, sizeData.filename), buf)
            sizeUrls[sizeName] = { url: `/media/${sizeData.filename}` }
          }
        }
      }

      const url = `/media/${file.filename}`
      return { url, sizes: sizeUrls } as any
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
          ACL: cfg.acl === 'private' ? undefined : 'public-read',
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
      | Record<string, { filename?: string; mimeType?: string }>
      | undefined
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

    // Return url metadata so afterChange persists absolute urls.
    const url = publicUrl(cfg, key)
    const sizeUrls: Record<string, { url: string }> = {}
    if (sizeFilenames && typeof sizeFilenames === 'object') {
      for (const [sizeName, sizeData] of Object.entries(sizeFilenames)) {
        if (sizeData?.filename) {
          sizeUrls[sizeName] = { url: publicUrl(cfg, fileKey(docPrefix, sizeData.filename)) }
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
      await client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: fileKey(docPrefix, filename) }))
      // Also delete resized sizes if present on the doc.
      const sizes = (doc as any)?.sizes as Record<string, { filename?: string }> | undefined
      if (sizes && typeof sizes === 'object') {
        await Promise.all(
          Object.values(sizes)
            .filter((s) => s?.filename)
            .map((s) =>
              client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: fileKey(docPrefix, s.filename!) })),
            ),
        )
      }
    } catch (err) {
      req.payload.logger.error?.('[storage] failed to delete object from S3')
      req.payload.logger.error?.(err as any)
    }
  }

  // Shared URL builder used both by the adapter's `generateURL` (S3 fallback
  // path) and by the plugin's `generateFileURL` option, which overrides the
  // *persisted* `url` at read time so legacy docs (uploaded before the
  // `/media/...` scheme) also resolve to the folder-style URL.
  const generateURL: GenerateURL = async ({ filename, prefix }) => {
    return buildMediaUrl(filename, prefix)
  }

  const staticHandler: StaticHandler = async (req, { params }) => {
    const cfg = await getActiveStorageConfig()

    // No S3 provider configured → serve the local file from disk.
    // Files live in type-based subfolders (`media/<sub>/<file>`); older files
    // may still be flat in `media/`, so we try the subfolder first then flat.
    if (!cfg) {
      const filename = (params.filename || '').replace(/^(\.\.[/\\])+/, '')
      if (!filename) return new Response('Not found', { status: 404 })
      const base = path.join(process.cwd(), COLLECTION_PREFIX)
      const sub = (params.prefix || '').replace(/^media\/?/, '')
      const candidates: string[] = []
      if (sub) candidates.push(path.join(base, sub, filename))
      candidates.push(path.join(base, filename))
      for (const filePath of candidates) {
        try {
          const buf = await fs.readFile(filePath)
          const ext = path.extname(filename).toLowerCase()
          return new Response(buf, {
            status: 200,
            headers: {
              'Content-Type': LOCAL_MIME[ext] ?? 'application/octet-stream',
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          })
        } catch {
          /* try next candidate */
        }
      }
      return new Response('Not found', { status: 404 })
    }

    const client = getS3Client(cfg)
    const key = fileKey(params.prefix, params.filename)
    try {
      if (cfg.acl === 'private') {
        const url = await getSignedUrl(client, new GetObjectCommand({ Bucket: cfg.bucket, Key: key }), {
          expiresIn: 600,
        })
        return Response.redirect(url, 302)
      }
      const obj = await client.send(new GetObjectCommand({ Bucket: cfg.bucket, Key: key }))
      const bytes = await obj.Body?.transformToByteArray()
      if (!bytes) return new Response('Not found', { status: 404 })
      return new Response(Buffer.from(bytes), {
        status: 200,
        headers: {
          'Content-Type': obj.ContentType ?? 'application/octet-stream',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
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
