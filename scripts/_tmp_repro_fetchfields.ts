import 'dotenv/config'
import { getPayload } from 'payload'
import configPromise from '../src/payload.config.js'

async function main() {
  const payload = await getPayload({ config: configPromise })
  try {
    const res = await payload.find({
      collection: 'plugin-ai-instructions',
      pagination: false,
      overrideAccess: true,
    })
    console.log('FIND OK — docs:', res.docs.length)
  } catch (e: any) {
    console.error('FIND ERROR MESSAGE:', e?.message)
    console.error('---STACK---')
    console.error((e?.stack || '').split('\n').slice(0, 20).join('\n'))
  }
  process.exit(0)
}
main()
