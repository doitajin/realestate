import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

async function main() {
  const payload = await getPayload({ config: await config })
  console.log('--- Deleting All Data ---')

  // Delete properties first (they reference other collections)
  const props = await payload.find({ collection: 'properties', limit: 100 })
  for (const p of props.docs) {
    await payload.delete({ collection: 'properties', id: p.id })
  }
  console.log(`Deleted ${props.totalDocs} properties`)

  // Delete projects
  const projs = await payload.find({ collection: 'projects', limit: 100 })
  for (const p of projs.docs) {
    await payload.delete({ collection: 'projects', id: p.id })
  }
  console.log(`Deleted ${projs.totalDocs} projects`)

  // Delete developers
  const devs = await payload.find({ collection: 'developers', limit: 100 })
  for (const d of devs.docs) {
    await payload.delete({ collection: 'developers', id: d.id })
  }
  console.log(`Deleted ${devs.totalDocs} developers`)

  // Delete locations
  const locs = await payload.find({ collection: 'locations', limit: 100 })
  for (const l of locs.docs) {
    await payload.delete({ collection: 'locations', id: l.id })
  }
  console.log(`Deleted ${locs.totalDocs} locations`)

  // Delete agents
  const agents = await payload.find({ collection: 'agents', limit: 100 })
  for (const a of agents.docs) {
    await payload.delete({ collection: 'agents', id: a.id })
  }
  console.log(`Deleted ${agents.totalDocs} agents`)

  console.log('--- All Data Deleted ---')
  process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })
