import 'dotenv/config'

async function main() {
  const { getPayload } = await import('payload')
  const config = (await import('../src/payload.config')).default
  const payload = await getPayload({ config: await config })

  const t0 = Date.now()
  const customer = await payload.create({
    collection: 'users',
    data: {
      name: 'Timing Cust',
      email: `timing-${Date.now()}@test.local`,
      password: 'Timing-Pass-123!',
      role: 'customer',
      status: 'active',
    },
    overrideAccess: true,
  })
  console.log('user create:', Date.now() - t0, 'ms')

  const t1 = Date.now()
  const enquiry = await payload.create({
    collection: 'enquiries',
    data: {
      message: `Timing enquiry ${Date.now()}`,
      customer: customer.id,
      status: 'viewing_scheduled',
    },
    overrideAccess: true,
  })
  console.log('enquiry create:', Date.now() - t1, 'ms')

  const t2 = Date.now()
  await payload.delete({ collection: 'enquiries', id: enquiry.id, overrideAccess: true })
  console.log('enquiry delete:', Date.now() - t2, 'ms')

  const t3 = Date.now()
  await payload.delete({ collection: 'users', id: customer.id, overrideAccess: true })
  console.log('user delete:', Date.now() - t3, 'ms')

  process.exit(0)
}

main().catch((e) => {
  console.error('FAILED:', e?.message || e)
  process.exit(1)
})
