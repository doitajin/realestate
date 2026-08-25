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

function fileKey(docPrefix: string | undefined, filename: string): string {
  const safe = filename.replace(/^\/+/, '')
  if (docPrefix) return `${docPrefix.replace(/\/+$/, '')}/${safe}`
  return `${COLLECTION_PREFIX}/${safe}`
}

/** Build the public URL for a stored object. */
function publicUrl(cfg: NonNullable<Awaited<ReturnType<typeof getActiveStorageConfig>>>, key: string): string {
  if (cfg.publicBaseUrl) return `${cfg.publicBaseUrl.replace(/\/+$/, '')}/${key}`
  if (cfg.endpoint) return `${cfg.endpoint.replace(/\/+$/, '')}/${cfg.bucket}/${key}`
  // AWS virtual-hosted default
  return `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com/${key}`
}

export const multiProviderS3Adapter: Adapter = () => {
  const handleUpload: HandleUpload = async ({ data, file, req }) => {
    const cfg = await getActiveStorageConfig()
    if (!cfg) {
      // Local fallback: don't touch the doc, Payload keeps the local url.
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
          ACL: cfg.acl === 'private' ? undefined : 'public-read',
        }),
      )

    // Main file
    const mainBuffer = typeof file.buffer === 'string' ? Buffer.from(file.buffer) : file.buffer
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
    return { url, sizes: sizeUrls } as any
  }

  const handleDelete: HandleDelete = async ({ filename, doc, req }) => {
    const cfg = await getActiveStorageConfig()
    if (!cfg) return // local fallback: nothing in S3 to delete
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

  const generateURL: GenerateURL = async ({ filename, prefix }) => {
    const cfg = await getActiveStorageConfig()
    if (!cfg) return '' // local: empty ⇒ Payload serves from /media via its own route
    return publicUrl(cfg, fileKey(prefix, filename))
  }

  const staticHandler: StaticHandler = async (req, { params }) => {
    const cfg = await getActiveStorageConfig()

    // No S3 provider configured → serve the local file from disk.
    // `disableLocalStorage` is false, so Payload has already written the
    // file to the local staticDir; we just stream it back.
    if (!cfg) {
      const filename = (params.filename || '').replace(/^(\.\.[/\\])+/, '')
      if (!filename) return new Response('Not found', { status: 404 })
      const base = path.join(process.cwd(), 'media')
      const candidates = [path.join(base, filename)]
      if (params.prefix) candidates.push(path.join(base, params.prefix, filename))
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
