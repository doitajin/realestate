import fs from 'fs'

const html = fs.readFileSync('scripts/seo-page.html', 'utf8')

// Find all elements with class starting with template-default
const matches = html.match(/class="template-default[^"]*"/g)
console.log('Template classes found:', matches)

// Find where template-default ends or what follows template-default
const idx = html.indexOf('template-default')
console.log('Context around template-default:\n', html.slice(idx - 100, idx + 1000))
