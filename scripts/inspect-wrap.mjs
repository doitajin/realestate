import fs from 'fs'

const html = fs.readFileSync('scripts/seo-page.html', 'utf8')
const idx = html.indexOf('template-default__wrap')
console.log('Inside template-default__wrap:\n', html.slice(idx, idx + 3000))
