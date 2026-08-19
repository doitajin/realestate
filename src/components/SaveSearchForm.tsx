'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { saveSearchSchema } from '@/lib/schemas'
import { parseForm, fieldError, type FieldError } from '@/lib/validation'

export const SaveSearchForm = () => {
  const router = useRouter()
  const [name, setName] = useState('')
  const [errors, setErrors] = useState<FieldError[] | null>(null)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const parsed = parseForm(saveSearchSchema, { name: name.trim() })
    if (parsed.errors) {
      setErrors(parsed.errors)
      return
    }
    setErrors(null)
    setLoading(true)
    const params = new URLSearchParams(window.location.search)
    const payload: Record<string, string> = { name: parsed.data.name }
    const purpose = params.get('purpose')
    const location = params.get('location')
    const minPrice = params.get('minPrice')
    const maxPrice = params.get('maxPrice')
    const bedrooms = params.get('bedrooms')
    if (purpose) payload.purpose = purpose
    if (location) payload.location = location
    if (minPrice) payload.minPrice = minPrice
    if (maxPrice) payload.maxPrice = maxPrice
    if (bedrooms) payload.bedrooms = bedrooms

    try {
      const res = await fetch('/api/saved-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setServerError(data?.error || 'Could not save search.')
        return
      }
      setName('')
      router.refresh()
    } catch {
      setServerError('Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 max-w-md" noValidate>
      <label className="form-control">
        <span className="label-text mb-1 font-semibold">Search name</span>
        <input
          className="input input-bordered"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. 2BR villas in Al Mouj"
          maxLength={120}
          aria-invalid={!!fieldError(errors, 'name')}
        />
        {fieldError(errors, 'name') && (
          <span className="text-error text-xs mt-1">{fieldError(errors, 'name')}</span>
        )}
      </label>
      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? 'Saving…' : 'Save this search'}
      </button>
      {serverError && <p className="text-error text-sm">{serverError}</p>}
    </form>
  )
}
