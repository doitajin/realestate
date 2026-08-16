import { getPayload } from 'payload'
import config from '@/payload.config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import React from 'react'

export default async function AgentDashboard() {
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  
  // Get authenticated user
  const { user } = await payload.auth({ headers: await headers() })

  // Restrict access
  if (!user || (user.role !== 'agent' && user.role !== 'admin' && user.role !== 'super_admin')) {
    redirect('/login')
  }

  // Get the agent profile
  const { docs: agents } = await payload.find({
    collection: 'agents',
    where: { user: { equals: user.id } },
    limit: 1,
  })
  const agent = agents[0]

  if (!agent) {
    return <div>Agent profile not found.</div>
  }

  // Fetch properties
  const { docs: properties } = await payload.find({
    collection: 'properties',
    where: { assignedAgent: { equals: agent.id } },
  })

  // Fetch enquiries
  const { docs: enquiries } = await payload.find({
    collection: 'enquiries',
    where: { assignedAgent: { equals: agent.id } },
  })

  return (
    <div className="agent-dashboard">
      <h1>Agent Dashboard</h1>
      <p>Welcome, {user.name}.</p>
      
      <h2>My Properties</h2>
      <ul>
        {properties.map((p) => <li key={p.id}>{p.title}</li>)}
      </ul>
      
      <h2>My Leads</h2>
      <ul>
        {enquiries.map((e) => <li key={e.id}>{e.message}</li>)}
      </ul>
    </div>
  )
}
