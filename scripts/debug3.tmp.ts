import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const wd = setTimeout(() => {
  console.error('TIMEOUT: getPayload hung')
  process.exit(1)
}, 30000)

console.log('calling getPayload...')
const p = await getPayload({ config: await config })
console.log('getPayload OK, collections:', p.collections.map(c => c.slug).join(', '))
clearTimeout(wd)
process.exit(0)
