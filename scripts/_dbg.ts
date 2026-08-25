import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'
import { coerceRichText } from '../src/lib/richtext'

async function main() {
  const payload = await getPayload({ config: (await config) as any })
  const id = 8
  const before = await payload.findByID({ collection: 'properties', id, locale: 'all', depth: 0 })
  console.log('BEFORE:', JSON.stringify(before.description).slice(0, 240))
  const fixed = coerceRichText(before.description)
  await payload.update({ collection: 'properties', id, locale: 'all', data: { description: fixed } as any })
  const after = await payload.findByID({ collection: 'properties', id, locale: 'all', depth: 0 })
  console.log('AFTER :', JSON.stringify(after.description).slice(0, 240))
  console.log('EQUAL :', JSON.stringify(fixed) === JSON.stringify(after.description))
}
main().catch((e) => { console.error(e); process.exit(1) })
