import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const wd = setTimeout(() => {
  console.error('TIMEOUT: getPayload hung')
  process.exit(1)
}, 30000)

console.log('init getPayload...')
const p = await getPayload({ config: await config })
console.log('getPayload OK')
clearTimeout(wd)
process.exit(0)
