'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

type Initial = {
  name: string
  email: string
  phone: string
  preferredLanguage: string
}

export const ProfileForm = ({ initial }: { initial: Initial }) => {
  const router = useRouter()
  const [name, setName] = useState(initial.name)
  const [phone, setPhone] = useState(initial.phone)
  const [preferredLanguage, setPreferredLanguage] = useState(initial.preferredLanguage)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(false)

    const body: Record<string, string> = { name, phone, preferredLanguage }
    if (password) body.password = password

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.error || 'Could not update profile.')
        return
      }
      setSuccess(true)
      setPassword('')
      router.refresh()
    } catch {
      setError('Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md">
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Name</span>
        <input
          className="input input-bordered"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={120}
        />
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Email</span>
        <input className="input input-bordered" value={initial.email} disabled />
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Phone</span>
        <input className="input input-bordered" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Preferred language</span>
        <select
          className="select select-bordered"
          value={preferredLanguage}
          onChange={(e) => setPreferredLanguage(e.target.value)}
        >
          <option value="en">English</option>
          <option value="ar">Arabic</option>
        </select>
      </label>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">New password (optional)</span>
        <input
          className="input input-bordered"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Leave blank to keep current"
          minLength={8}
        />
      </label>
      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? 'Saving…' : 'Save changes'}
      </button>
      {error && <p className="text-error text-sm">{error}</p>}
      {success && <p className="text-success text-sm">Profile updated.</p>}
    </form>
  )
}
