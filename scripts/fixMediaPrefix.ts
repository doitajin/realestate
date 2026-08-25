import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import fs from 'fs'
import path from 'path'

// One-time fix: the cloud-storage afterChange hook only persisted what
// `handleUpload` returned (`url`, `sizes`), so the `prefix` field was never
// saved. As a result every media doc had `prefix: null` and `buildMediaUrl`
// emitted a flat `/media/<file>` URL while the file actually lives in a
// subfolder (e.g. `media/documents/...`), causing 404s on the frontend.
//
// This sets `prefix` to match the file's real on-disk location. It does NOT
// move files. Flat files stay flat (`prefix: null`); files already in a
// subfolder get `prefix: 'media/<sub>'`.
async function main() {
  const payload = await getPayload({ config: await config })
  const mediaBase = path.join(process.cwd(), 'media')
  const subs = fs
    .readdirSync(mediaBase, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)

  const { docs } = await payload.find({
    collection: 'media',
    limit: 0,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })

  let updated = 0
  let flat = 0
  let subfolder = 0
  let missing = 0

  for (const doc of docs as any[]) {
    const filename = doc.filename
    if (!filename) continue
    let prefix: string | null = null
    if (fs.existsSync(path.join(mediaBase, filename))) {
      prefix = null
      flat++
    } else {
      const found = subs.find((sub) => fs.existsSync(path.join(mediaBase, sub, filename)))
      if (found) {
        prefix = `media/${found}`
        subfolder++
      } else {
        missing++
        console.warn(`No file on disk for: ${filename}`)
      }
    }
    if (doc.prefix !== prefix) {
      await payload.update({
        collection: 'media',
        id: doc.id,
        data: { prefix },
        depth: 0,
        overrideAccess: true,
      })
      updated++
      console.log(`updated ${filename} -> prefix=${prefix}`)
    }
  }

  console.log(`\nDone. flat=${flat} subfolder=${subfolder} missing=${missing} updated=${updated}`)
  await payload.destroy?.()
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
