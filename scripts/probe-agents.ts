import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const run = async () => {
  const payload = await getPayload({ config: await config })

  for (const locale of ['en', 'ar'] as const) {
    const res = await payload.find({
      collection: 'agents' as any,
      limit: 3,
      depth: 1,
      locale,
      overrideAccess: true,
    })
    console.log(`\n=== locale=${locale} total=${res.totalDocs} ===`)
    for (const a of res.docs as any[]) {
      console.log(
        ` id=${a.id} name=${JSON.stringify(a.name)} phone=${JSON.stringify(a.phone)} ` +
          `email=${JSON.stringify(a.email)} license=${JSON.stringify(a.licenseNumber)} ` +
          `bio=${JSON.stringify((a.bio ?? '').toString().slice(0, 30))} user=${JSON.stringify(a.user?.id ?? a.user)}`,
      )
    }
  }

  const single = await payload
    .findByID({ collection: 'agents' as any, id: '2', depth: 1, locale: 'en', overrideAccess: true })
    .catch((e: any) => ({ __err: e?.message }))
  console.log('\n=== findByID id=2 ===')
  console.log(JSON.stringify(single, null, 2).slice(0, 900))

  process.exit(0)
}

run().catch((e) => {
  console.error('FATAL', e)
  process.exit(1)
})
