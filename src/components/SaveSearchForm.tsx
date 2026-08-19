'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { saveSearchSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'

export const SaveSearchForm = () => {
  const router = useRouter()
  const [name, setName] = useState('')
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const getValues = () => ({ name: name.trim() })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    saveSearchSchema,
    getValues,
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const parsed = validateAll()
    if (parsed.errors) return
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
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setFieldError(data.field, data.error ?? 'Could not save search.')
        else setServerError(data?.error || 'Could not save search.')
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
          placeholder="e.g. 2BR villas in Al Mouj"
          maxLength={120}
          aria-invalid={!!err('name')}
          onBlur={() => { touch('name'); revalidate('name') }}
          onChange={(e) => { setName(e.target.value); revalidate('name') }}
        />
        <InlineError message={err('name')} />
      </label>
      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? 'Saving…' : 'Save this search'}
      </button>
      <InlineError message={err('_')} />
      {serverError && <p className="text-error text-sm">{serverError}</p>}
    </form>
  )
}
