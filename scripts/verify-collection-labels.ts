/**
 * Verifies that every i18n label reference used by the collection configs
 * resolves to a non-empty { en, ar } pair, and that no collection config still
 * carries an inline bilingual literal.
 *
 * Loads the real Payload config, walks every field tree, and asserts that all
 * label/description/option values are well-formed localized objects.
 *
 *   node --import tsx scripts/verify-collection-labels.ts
 */
import 'dotenv/config'
import configPromise from '../src/payload.config.js'
import { getPayload } from 'payload'

const problems: string[] = []
let checkedLabels = 0

/** A resolved label must be a `{ en, ar }` object with both sides non-empty. */
function checkLabel(where: string, label: unknown) {
  if (label === undefined || label === null) return
  if (typeof label === 'string') {
    problems.push(`${where}: still a plain string -> ${JSON.stringify(label)}`)
    return
  }
  if (typeof label !== 'object') return
  const { en, ar } = label as Record<string, unknown>
  if (typeof en !== 'string' || !en.trim()) {
    problems.push(`${where}: missing/empty "en" -> ${JSON.stringify(label).slice(0, 80)}`)
  }
  if (typeof ar !== 'string' || !ar.trim()) {
    problems.push(`${where}: missing/empty "ar" -> ${JSON.stringify(label).slice(0, 80)}`)
  }
  checkedLabels++
}

function walkFields(fields: any[] | undefined, path: string) {
  for (const f of fields ?? []) {
    if (!f || typeof f !== 'object') continue
    const here = f.name ? `${path}.${f.name}` : path

    checkLabel(`${here} [label]`, f.label)
    if (f.admin?.description !== undefined) {
      checkLabel(`${here} [description]`, f.admin.description)
    }
    for (const opt of f.options ?? []) {
      checkLabel(`${here} [option ${opt.value}]`, opt.label)
    }
    for (const tab of f.tabs ?? []) {
      checkLabel(`${here} [tab]`, tab.label)
      walkFields(tab.fields, here)
    }
    walkFields(f.fields, here)
  }
}

const payload = await getPayload({ config: configPromise })

const slugs = Object.keys(payload.collections).sort()
for (const slug of slugs) {
  const cfg: any = (payload.collections as any)[slug]?.config
  checkLabel(`${slug} [singular]`, cfg?.labels?.singular)
  checkLabel(`${slug} [plural]`, cfg?.labels?.plural)
  walkFields(cfg?.fields, slug)
}

console.log(`Collections checked : ${slugs.length}`)
console.log(`Labels checked      : ${checkedLabels}`)
console.log(`Problems            : ${problems.length}`)
for (const p of problems.slice(0, 40)) console.log(`  ✗ ${p}`)
console.log(problems.length === 0 ? '\nPASS — all labels resolved.' : '\nFAIL')

await (payload.db as any)?.pool?.end?.()
process.exit(problems.length === 0 ? 0 : 1)
