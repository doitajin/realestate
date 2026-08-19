'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.message || 'Invalid email or password.')
        return
      }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card bg-base-100 shadow max-w-md mx-auto p-6">
      <h1>Log in</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Email</span>
          <input name="email" type="email" className="input input-bordered" required />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 font-semibold">Password</span>
          <input name="password" type="password" className="input input-bordered" required />
        </label>
        {error && <p className="text-error text-sm">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="muted mt-3">
        No account? <Link href="/register">Create one</Link>
      </p>
      <p className="muted mt-1">
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
    </div>
  )
}
