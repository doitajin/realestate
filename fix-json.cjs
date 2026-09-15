/**
 * Repairs the malformed insertion: the block was spliced in after a line that
 * already ended with a comma, producing a stray `,` line and a missing comma
 * before the following key.
 */
const fs = require('node:fs')

const FILES = ['messages/en.json', 'messages/ar.json']

for (const file of FILES) {
  const lines = fs.readFileSync(file, 'utf8').split('\n')

  const markerIdx = lines.findIndex((l) => l.includes('"lifestyleCombinedHeading":'))
  if (markerIdx === -1) throw new Error(`marker not found in ${file}`)

  // Drop the stray comma-only line that follows the marker.
  let removed = false
  if (lines[markerIdx + 1]?.trim() === ',') {
    lines.splice(markerIdx + 1, 1)
    removed = true
  }

  // The last inserted key must be terminated with a comma.
  const lastIdx = lines.findIndex((l) => l.includes('"shareLabel":'))
  if (lastIdx === -1) throw new Error(`shareLabel not found in ${file}`)
  if (!lines[lastIdx].trimEnd().endsWith(',')) {
    lines[lastIdx] = lines[lastIdx].trimEnd() + ','
  }

  fs.writeFileSync(file, lines.join('\n'), 'utf8')
  console.log(`${file}: stray-comma removed=${removed}, comma added after shareLabel`)
}

const en = JSON.parse(fs.readFileSync('messages/en.json', 'utf8'))
const ar = JSON.parse(fs.readFileSync('messages/ar.json', 'utf8'))
const ek = Object.keys(en.projects).sort()
const ak = Object.keys(ar.projects).sort()
console.log(`\nvalid JSON ✓  projects keys: en=${ek.length} ar=${ak.length}`)
console.log('missing in ar:', ek.filter((k) => !ak.includes(k)).join(', ') || 'none')
console.log('missing in en:', ak.filter((k) => !ek.includes(k)).join(', ') || 'none')
console.log('empty values en:', Object.entries(en.projects).filter(([, v]) => !v).map(([k]) => k).join(', ') || 'none')
console.log('empty values ar:', Object.entries(ar.projects).filter(([, v]) => !v).map(([k]) => k).join(', ') || 'none')
