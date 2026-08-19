import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const p = await getPayload({ config: await config })
console.log('PAYLOAD READY; collections:', Object.keys(p.collections).length)
await p.destroy?.()
process.exit(0)
