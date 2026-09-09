'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export type AgentOption = {
  id: number
  name: string
}

export const LeadAssignSelect = ({
  leadId,
  currentAgentId,
  agents,
}: {
  leadId: number
  currentAgentId?: number | null
  agents: AgentOption[]
}) => {
  const router = useRouter()
  const [agentId, setAgentId] = useState(String(currentAgentId ?? ''))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = async (value: string) => {
    setAgentId(value)
    if (!value) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/agent/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedAgent: Number(value) }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.error || 'Could not assign lead.')
        setAgentId(String(currentAgentId ?? ''))
        return
      }
      router.refresh()
    } catch {
      setError('Something went wrong.')
      setAgentId(String(currentAgentId ?? ''))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center gap-2">
      <select
        className="select select-bordered select-sm"
        value={agentId}
        disabled={loading}
        onChange={(e) => handleChange(e.target.value)}
      >
        <option value="">Unassigned</option>
        {agents.map((a) => (
          <option key={a.id} value={String(a.id)}>
            {a.name}
          </option>
        ))}
      </select>
      {loading && <span className="text-sm text-base-content/70">Saving…</span>}
      {error && <span className="text-sm text-error">{error}</span>}
    </div>
  )
}
