import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import React from 'react'

export default async function CustomerDashboard() {
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  
  const { user } = await payload.auth({ headers: await headers() })

  if (!user || user.role !== 'customer') {
    redirect('/login')
  }

  // Fetch data: Enquiries, Viewing Requests, Favorites
  const [enquiries, viewings, favorites] = await Promise.all([
    payload.find({ collection: 'enquiries', where: { customer: { equals: user.id } } }),
    payload.find({ collection: 'viewing-requests', where: { customer: { equals: user.id } } }),
    payload.find({ collection: 'favorites', where: { customer: { equals: user.id } }, depth: 2 }),
  ])

  return (
    <div className="customer-dashboard">
      <h1>My Account</h1>
      <h2>My Enquiries</h2>
      {/* List enquiries */}
      <h2>My Viewing Requests</h2>
      {/* List viewings */}
      <h2>My Favorites</h2>
      {/* List favorites */}
    </div>
  )
}
