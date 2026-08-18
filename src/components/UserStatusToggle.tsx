'use client'

import { useTransition } from 'react'

export const UserStatusToggle = ({
  userId,
  currentStatus,
  onToggle,
}: {
  userId: number
  currentStatus: string
  onToggle: (id: number, next: 'active' | 'suspended') => Promise<void>
}) => {
  const [pending, startTransition] = useTransition()
  const isSuspended = currentStatus === 'suspended' || currentStatus === 'disabled'
  const next: 'active' | 'suspended' = isSuspended ? 'active' : 'suspended'

  return (
    <button
      type="button"
      className={`btn btn-xs ${isSuspended ? 'btn-success' : 'btn-warning'}`}
      disabled={pending}
      onClick={() => startTransition(() => onToggle(userId, next))}
    >
      {pending ? '…' : isSuspended ? 'Reactivate' : 'Suspend'}
    </button>
  )
}
