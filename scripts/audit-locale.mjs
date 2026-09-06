/**
 * Audits every payload.find / payload.findByID call under a given directory and
 * reports the ones that do NOT pass an explicit `locale`.
 *
 * Usage: node scratch/audit-locale.mjs [rootDir]
 */
import { readdirSync, readFileSync, statSync } from 'fs'
import { join } from 'path'

const ROOT = process.argv[2] ?? 'src/app/(dashboard)'
const out = []

function walk(dir) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    if (statSync(p).isDirectory()) walk(p)
    else if (p.endsWith('.tsx') || p.endsWith('.ts')) scan(p)
  }
}

function scan(p) {
  const src = readFileSync(p, 'utf8')
  const re = /payload\s*\n?\s*\.find(?:ByID)?\(\s*\{|(?:await\s+)?payload\.find(?:ByID)?\(\{/g
  let m
  while ((m = re.exec(src))) {
    let i = m.index + m[0].length - 1
    let depth = 0
    let end = i
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++
      else if (src[i] === '}') {
        depth--
        if (depth === 0) {
          end = i
          break
        }
      }
    }
    const block = src.slice(m.index, end + 1)
    const coll = (block.match(/collection:\s*'([^']+)'/) || [])[1] ?? '?'
    const line = src.slice(0, m.index).split('\n').length
    const hasLocale = /\blocale\s*:/.test(block)
    if (!hasLocale) out.push(`${p}:${line}  [${coll}]`)
  }
}

walk(ROOT)
console.log(out.length ? out.join('\n') : 'none')
