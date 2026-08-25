import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { coerceRichText } from '../src/lib/richtext'

async function main() {
  const payload = await getPayload({ config: (await config) as any })
  const id = 8
  const before = await payload.findByID({ collection: 'properties', id, locale: 'en', depth: 0 })
  console.log('BEFORE(en):', JSON.stringify(before.description).slice(0, 200))
  const fixed = coerceRichText(before.description)
  await payload.update({ collection: 'properties', id, locale: 'en', data: { description: fixed } as any })
  const after = await payload.findByID({ collection: 'properties', id, locale: 'en', depth: 0 })
  console.log('AFTER(en) :', JSON.stringify(after.description).slice(0, 200))
  console.log('EQUAL :', JSON.stringify(fixed) === JSON.stringify(after.description))
  process.exit(0)
}
main().catch((e) => { console.error(e); process.exit(1) })
