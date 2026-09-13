/**
 * Backfill: convert ALREADY uploaded media to WebP.
 *
 * `src/collections/Media.ts` now converts every new upload to WebP, but files
 * that were uploaded before that change keep their original JPEG/PNG/GIF
 * encoding. This script re-encodes those originals and all four image sizes.
 *
 * How it works, per media doc:
 *   1. read the stored ORIGINAL (local `media/<filename>`, or S3 when a
 *      provider is configured and the local copy was pruned)
 *   2. re-encode it with the exact same sharp pipeline the collection uses
 *      (formatOptions / resizeOptions / imageSizes are read from Media.ts, so
 *      this can never drift from the upload config)
 *   3. write the new files, then update the media doc (filename, url, mimeType,
 *      filesize, width/height and every `sizes.*` entry)
 *   4. delete the old files ONLY after the DB update succeeded
 *
 * Safety:
 *   - DRY RUN by default — pass `--apply` to actually change anything.
 *   - PDFs, videos and SVG are skipped (Payload never resized them either).
 *   - `--keep-old-files` leaves the old JPEG/PNG in place for manual rollback.
 *   - Idempotent: docs already in WebP are skipped, so it is safe to re-run.
 *
 * Usage:
 *   npm run convert:webp                      # report only
 *   npm run convert:webp -- --apply           # convert
 *   npm run convert:webp -- --apply --limit 50
 *   npm run convert:webp -- --apply --id 123  # single doc
 */

import 'dotenv/config'
import fs from 'fs/promises'
import path from 'path'
import sharp from 'sharp'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { Media } from '../src/collections/Media'
import { getActiveStorageConfig } from '../src/lib/storageConfig'
import { getS3Client } from '../src/storage/s3Client'
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'

const MEDIA_DIR = path.resolve(process.cwd(), 'media')
const APPLY = process.argv.includes('--apply')
const KEEP_OLD_FILES = process.argv.includes('--keep-old-files')
const LIMIT = (() => {
  const i = process.argv.indexOf('--limit')
  return i > -1 ? Number(process.argv[i + 1]) || Infinity : Infinity
})()
const ONLY_ID = (() => {
  const i = process.argv.indexOf('--id')
  return i > -1 ? process.argv[i + 1] : null
})()

// Mime types Payload's `canResizeImage()` accepts — mirrors payload internals.
const RESIZABLE = ['image/jpeg', 'image/png', 'image/gif', 'image/tiff', 'image/avif', 'image/webp']
const ANIMATED = ['image/gif', 'image/webp', 'image/avif']

const watchdog = setTimeout(() => {
  console.error('[convert-webp] Timed out.')
  process.exit(1)
}, 3600000)

const uploadConfig = (Media as any).upload ?? {}
const formatOptions = uploadConfig.formatOptions ?? { format: 'webp', options: { quality: 82 } }
const resizeOptions = uploadConfig.resizeOptions
const imageSizes: any[] = uploadConfig.imageSizes ?? []

const keyFor = (filename: string, prefix?: string) =>
  prefix
    ? `${prefix.replace(/\/+$/, '')}/${filename.replace(/^\/+/, '')}`
    : `media/${filename.replace(/^\/+/, '')}`

const localPathFor = (filename: string) => path.join(MEDIA_DIR, filename)

async function readSource(doc: any, s3: any, cfg: any): Promise<Buffer | null> {
  const tries: Array<() => Promise<Buffer | null>> = [
    async () => {
      try {
        return await fs.readFile(localPathFor(doc.filename))
      } catch {
        return null
      }
    },
    async () => {
      if (doc.url?.startsWith('http')) {
        try {
          const res = await fetch(doc.url)
          if (res.ok) return Buffer.from(await res.arrayBuffer())
        } catch {
          /* fall through to S3 */
        }
      }
      return null
    },
    async () => {
      if (!s3 || !cfg) return null
      try {
        const out = await s3.send(
          new GetObjectCommand({ Bucket: cfg.bucket, Key: keyFor(doc.filename, doc.prefix) }),
        )
        return Buffer.from(await out.Body.transformToByteArray())
      } catch {
        return null
      }
    },
  ]
  for (const t of tries) {
    const buf = await t()
    if (buf?.length) return buf
  }
  return null
}

async function writeFile(
  filename: string,
  buffer: Buffer,
  mimeType: string,
  doc: any,
  s3: any,
  cfg: any,
) {
  if (!APPLY) return
  // Local copy always: the adapter keeps local storage ON.
  const target = localPathFor(filename)
  await fs.mkdir(path.dirname(target), { recursive: true })
  await fs.writeFile(target, buffer)
  if (s3 && cfg) {
    await s3.send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: keyFor(filename, doc.prefix),
        Body: buffer,
        ContentType: mimeType,
      }),
    )
  }
}

async function removeFile(filename: string, doc: any, s3: any, cfg: any) {
  if (!APPLY || KEEP_OLD_FILES) return
  try {
    await fs.unlink(localPathFor(filename))
  } catch {
    /* already gone */
  }
  if (s3 && cfg) {
    try {
      await s3.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: keyFor(filename, doc.prefix) }))
    } catch {
      /* ignore */
    }
  }
}

const baseName = (filename: string) => filename.replace(/\.[^.]+$/, '')

async function main() {
  const payload = await getPayload({ config: (await config) as any })
  const cfg = await getActiveStorageConfig()
  const s3 = cfg ? getS3Client(cfg) : null

  console.log(
    `[convert-webp] mode=${APPLY ? 'APPLY' : 'DRY-RUN'} storage=${cfg ? `s3:${cfg.provider}` : 'local'} sizes=${imageSizes.length} keepOld=${KEEP_OLD_FILES}`,
  )

  let scanned = 0
  let converted = 0
  let skipped = 0
  let failed = 0
  let missing = 0
  let bytesBefore = 0
  let bytesAfter = 0

  const pageLimit = 50
  let page = 1
  let hasMore = true

  while (hasMore && scanned < LIMIT) {
    const { docs } = await payload.find({
      collection: 'media',
      limit: pageLimit,
      page,
      depth: 0,
      sort: 'id',
      overrideAccess: true,
    })
    hasMore = docs.length === pageLimit
    page += 1

    for (const doc of docs as any[]) {
      if (scanned >= LIMIT) break
      scanned += 1
      if (ONLY_ID && String(doc.id) !== String(ONLY_ID)) continue

      const oldFilename: string = doc.filename ?? ''
      const oldMime: string = doc.mimeType ?? ''
      const oldSizes: Record<string, any> = doc.sizes ?? {}

      if (!RESIZABLE.includes(oldMime)) {
        skipped += 1
        continue
      }
      const alreadyWebp =
        oldMime === 'image/webp' &&
        Object.values(oldSizes).every((s: any) => !s?.mimeType || s.mimeType === 'image/webp')
      if (alreadyWebp) {
        skipped += 1
        continue
      }

      const source = await readSource(doc, s3, cfg)
      if (!source) {
        missing += 1
        console.warn(`[convert-webp] MISSING source for doc ${doc.id} (${oldFilename}) — skipped`)
        continue
      }

      try {
        const isAnimated = ANIMATED.includes(oldMime)
        const base = sharp(source, isAnimated ? { animated: true } : {}).rotate()
        const meta = await base.metadata()

        // --- original -------------------------------------------------------
        let mainFile = base.clone()
        if (resizeOptions) mainFile = mainFile.resize(resizeOptions)
        mainFile = mainFile.toFormat(formatOptions.format, formatOptions.options)
        const main = await mainFile.toBuffer({ resolveWithObject: true })

        const newFilename = `${baseName(oldFilename)}.webp`
        const newWidth = main.info.width
        const newHeight = meta.pages && meta.pages > 1 ? main.info.height / meta.pages : main.info.height

        // --- image sizes ----------------------------------------------------
        const newSizes: Record<string, any> = { ...oldSizes }
        const writes: Array<{ filename: string; buffer: Buffer }> = [
          { filename: newFilename, buffer: main.data },
        ]
        const oldFilesToRemove = [oldFilename]

        for (const size of imageSizes) {
          const dims = { width: meta.width ?? 0, height: meta.height ?? 0 }
          const omit =
            size.withoutEnlargement === undefined &&
            size.width &&
            size.height &&
            dims.width < size.width &&
            dims.height < size.height
          const existing = oldSizes[size.name]
          if (omit) {
            newSizes[size.name] = { filename: null, filesize: null, width: null, height: null, mimeType: null }
            continue
          }
          let variant = base.clone().resize({
            width: size.width,
            height: size.height,
            position: size.position,
            ...(size.fit ? { fit: size.fit } : {}),
            ...(size.withoutEnlargement ? { withoutEnlargement: size.withoutEnlargement } : {}),
          })
          variant = variant.toFormat(formatOptions.format, size.formatOptions?.options ?? formatOptions.options)
          const out = await variant.toBuffer({ resolveWithObject: true })
          const sizeFilename = `${baseName(oldFilename)}-${out.info.width}x${out.info.height}.webp`
          writes.push({ filename: sizeFilename, buffer: out.data })
          if (existing?.filename) oldFilesToRemove.push(existing.filename)
          newSizes[size.name] = {
            ...existing,
            filename: sizeFilename,
            filesize: out.data.length,
            width: out.info.width,
            height: out.info.height,
            mimeType: 'image/webp',
            url: existing?.url ? String(existing.url).replace(existing.filename, sizeFilename) : undefined,
          }
        }

        const before =
          (doc.filesize ?? 0) +
          Object.values(oldSizes).reduce((sum: number, s: any) => sum + (s?.filesize ?? 0), 0)
        const after = writes.reduce((sum, w) => sum + w.buffer.length, 0)
        bytesBefore += before
        bytesAfter += after

        const pct = before > 0 ? ` (-${Math.round(((before - after) / before) * 100)}%)` : ''
        console.log(
          `[convert-webp] ${APPLY ? 'convert' : 'would convert'} doc ${doc.id}: ${oldFilename} -> ${newFilename} ${(before / 1024).toFixed(0)}KB -> ${(after / 1024).toFixed(0)}KB${pct}`,
        )

        if (APPLY) {
          for (const w of writes) {
            await writeFile(w.filename, w.buffer, 'image/webp', doc, s3, cfg)
          }
          await payload.update({
            collection: 'media',
            id: doc.id,
            data: {
              filename: newFilename,
              url: doc.url ? String(doc.url).replace(oldFilename, newFilename) : undefined,
              mimeType: 'image/webp',
              filesize: main.data.length,
              width: newWidth,
              height: newHeight,
              sizes: newSizes,
            } as any,
            depth: 0,
            overrideAccess: true,
            // Stops the storage adapter from re-uploading files we just wrote.
            context: { skipCloudStorage: true },
          })
          for (const f of oldFilesToRemove) {
            if (f !== newFilename) await removeFile(f, doc, s3, cfg)
          }
        }
        converted += 1
      } catch (err: any) {
        failed += 1
        console.error(`[convert-webp] FAILED doc ${doc.id} (${oldFilename}): ${err?.message ?? err}`)
      }
    }
  }

  const savedKb = ((bytesBefore - bytesAfter) / 1024).toFixed(0)
  console.log(
    `[convert-webp] Done. scanned=${scanned} converted=${converted} skipped(already webp / not an image)=${skipped} missing=${missing} failed=${failed}`,
  )
  console.log(
    `[convert-webp] Storage: ${(bytesBefore / 1024 / 1024).toFixed(1)}MB -> ${(bytesAfter / 1024 / 1024).toFixed(1)}MB (saves ~${savedKb}KB)`,
  )
  clearTimeout(watchdog)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error('[convert-webp] fatal:', err)
  process.exit(1)
})
