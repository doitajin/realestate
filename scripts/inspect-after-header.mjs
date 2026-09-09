import fs from 'fs'

const html = fs.readFileSync('scripts/seo-page.html', 'utf8')
const idx = html.indexOf('app-header__account')
console.log('After app-header__account:\n', html.slice(idx, idx + 4000))
