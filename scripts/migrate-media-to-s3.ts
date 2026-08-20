/**
 * Migrate existing LOCAL media to the configured S3 provider.
 *
 * Behaviour (PHASED_PLAN_S3_STORAGE.md, Phase 6):
 *  - If no S3 provider is configured (provider empty / incomplete), this is a NO-OP:
 *    it prints a message and exits 0. The project keeps using local disk.
 *  - Otherwise it finds media docs whose `url` starts with `/` (local, per
 *    payload/dist/uploads/generateFileData.js), uploads the original + every image
 *    size to S3 (same `media/<filename>` key), and rewrites `url`/`sizes.*.url` to
 *    absolute S3 URLs. Idempotent — safe to re-run.
 *  - Uses `context: { skipCloudStorage: true }` so the collection's afterChange hook
 *    does not re-upload in a loop.
 *  - `--prune-local` (off by default) deletes the local `media/<filename>` files
 *    after a successful upload (disk no longer needed once S3 is verified).
 *
 * Run: `npm run migrate:media`  (or `npx tsx scripts/migrate-media-to-s3.ts`)
 */

import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { getActiveStorageConfig } from '@/lib/storageConfig'
import { getS3Client } from '@/storage/s3Client'
import { PutObjectCommand } from '@aws-sdk/client-s3'

const MEDIA_DIR = path.resolve(process.cwd(), 'media')
const PRUNE_LOCAL = process.argv.includes('--prune-local')

const watchdog = setTimeout(() => {
  console.error('Migration timed out.')
  process.exit(1)
}, 600000)

async function main() {
  const payload = await getPayload({ config: (await config) as any })

  const cfg = await getActiveStorageConfig()
  if (!cfg) {
    console.log('[migrate-media] No S3 provider configured — using local storage. Nothing to do. Exiting.')
    process.exit(0)
  }
  console.log(`[migrate-media] Provider=${cfg.provider} bucket=${cfg.bucket} region=${cfg.region} prune=${PRUNE_LOCAL}`)

  const client = getS3Client(cfg)
  const imageSizes = ((payload.collections.media as any)?.upload?.imageSizes as any[]) ?? []

  let total = 0
  let migrated = 0
  let skipped = 0
  let failed = 0

  // Paginate through all media docs.
  const pageLimit = 100
  let page = 1
  let hasMore = true

  while (hasMore) {
    const { docs, totalDocs } = await payload.find({
      collection: 'media',
      limit: pageLimit,
      page,
      depth: 0,
      sort: 'id',
    })
    total = totalDocs
    hasMore = docs.length === pageLimit
    page += 1

    for (const doc of docs as any[]) {
      const url: string | undefined = doc.url
      // Only migrate docs still pointing at local disk.
      if (!url || !url.startsWith('/')) {
        skipped += 1
        continue
      }
      try {
        const prefix: string | undefined = doc.prefix
        const keyFor = (filename: string) => (prefix ? `${prefix.replace(/\/+$/, '')}/${filename.replace(/^\/+/, '')}` : `media/${filename.replace(/^\/+/, '')}`)

        // Upload original
        const originalPath = path.join(MEDIA_DIR, doc.filename)
        const originalBuf = fs.readFileSync(originalPath)
        await client.send(
          new PutObjectCommand({
            Bucket: cfg.bucket,
            Key: keyFor(doc.filename),
            Body: originalBuf,
            ContentType: doc.mimeType,
            ACL: cfg.acl === 'private' ? undefined : 'public-read',
          }),
        )

        // Upload sized variants (if the local files exist)
        const sizes: Record<string, any> = { ...(doc.sizes ?? {}) }
        for (const size of imageSizes) {
          const sizeData = sizes[size.name]
          if (!sizeData?.filename) continue
          const sizePath = path.join(MEDIA_DIR, sizeData.filename)
          if (!fs.existsSync(sizePath)) continue
          const sizeBuf = fs.readFileSync(sizePath)
          await client.send(
            new PutObjectCommand({
              Bucket: cfg.bucket,
              Key: keyFor(sizeData.filename),
              Body: sizeBuf,
              ContentType: sizeData.mimeType ?? doc.mimeType,
              ACL: cfg.acl === 'private' ? undefined : 'public-read',
            }),
          )
          const base = cfg.publicBaseUrl
            ? `${cfg.publicBaseUrl.replace(/\/+$/, '')}/${keyFor(sizeData.filename)}`
            : cfg.endpoint
              ? `${cfg.endpoint.replace(/\/+$/, '')}/${cfg.bucket}/${keyFor(sizeData.filename)}`
              : `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com/${keyFor(sizeData.filename)}`
          sizes[size.name] = { ...sizeData, url: base }
        }

        const baseUrl = cfg.publicBaseUrl
          ? `${cfg.publicBaseUrl.replace(/\/+$/, '')}/${keyFor(doc.filename)}`
          : cfg.endpoint
            ? `${cfg.endpoint.replace(/\/+$/, '')}/${cfg.bucket}/${keyFor(doc.filename)}`
            : `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com/${keyFor(doc.filename)}`

        await payload.update({
          collection: 'media',
          id: doc.id,
          data: { url: baseUrl, sizes } as any,
          depth: 0,
          context: { skipCloudStorage: true },
        })

        if (PRUNE_LOCAL) {
          const toPrune = [originalPath, ...imageSizes.map((s: any) => sizes[s.name]?.filename).filter(Boolean).map((f: string) => path.join(MEDIA_DIR, f))]
          for (const p of toPrune) {
            try {
              fs.unlinkSync(p)
            } catch {
              /* ignore */
            }
          }
        }
        migrated += 1
      } catch (err) {
        failed += 1
        console.error(`[migrate-media] FAILED doc ${doc.id} (${doc.filename}):`, (err as Error).message)
      }
    }
  }

  console.log(`[migrate-media] Done. total=${total} migrated=${migrated} skipped(local-or-remote=${skipped}) failed=${failed}`)
  process.exit(failed > 0 ? 1 : 0)
}

main()
  .catch((err) => {
    console.error('[migrate-media] fatal:', err)
    process.exit(1)
  })
  .finally(() => clearTimeout(watchdog))
