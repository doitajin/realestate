import 'dotenv/config'
console.log('before import config')
import config from '../src/payload.config'
console.log('config imported')
void config
process.exit(0)
