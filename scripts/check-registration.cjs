const fs = require('fs')
const path = require('path')

const dir = 'src/collections'
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts')).sort()
const cfg = fs.readFileSync('src/payload.config.ts', 'utf8')

console.log('file'.padEnd(26) + 'imported  inArray  slug')
console.log('-'.repeat(70))

let bad = 0
const slugs = []

for (const f of files) {
  const base = f.replace('.ts', '')
  const src = fs.readFileSync(path.join(dir, f), 'utf8')

  const m = src.match(/slug:\s*['"]([^'"]+)['"]/)
  const slug = m ? m[1] : null

  // import { Base } from './collections/Base'
  const imported = new RegExp(
    'import\\s*\\{[^}]*\\b' + base + '\\b[^}]*\\}\\s*from\\s*[\'"][^\'"]*collections/' + base + '[\'"]',
  ).test(cfg)

  // listed in the collections: [ ... ] array
  const inArray = new RegExp('^\\s*' + base + ',\\s*$', 'm').test(cfg)

  const ok = imported && inArray && slug
  if (!ok) bad++
  if (slug) slugs.push(slug)

  console.log(
    (ok ? '  ' : 'X ') +
      base.padEnd(24) +
      '  ' +
      (imported ? 'yes' : 'NO ').padEnd(8) +
      ' ' +
      (inArray ? 'yes' : 'NO ').padEnd(7) +
      ' ' +
      (slug || '-'),
  )
}

console.log('-'.repeat(70))
console.log('total collection files: ' + files.length + '    issues: ' + bad)
console.log('slugs: ' + slugs.join(', '))
