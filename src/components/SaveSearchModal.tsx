'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { makeSaveSearchSchema } from '@/lib/schemas'
import { useInlineForm } from '@/lib/useInlineForm'
import { InlineError } from '@/lib/useInlineForm'
import { FormField } from './FormField'

export const SaveSearchModal = ({ onClose }: { onClose: () => void }) => {
  const t = useTranslations('forms')
  const tValidation = useTranslations('validation')
  const router = useRouter()
  const [name, setName] = useState('')
  const [alerts, setAlerts] = useState(false)
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const getValues = () => ({ name: name.trim() })
  const { err, validateAll, touch, revalidate, setServerError: setFieldError } = useInlineForm(
    makeSaveSearchSchema(tValidation),
    getValues,
  )

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setServerError('')
    const parsed = validateAll()
    if (parsed.errors) return
    setLoading(true)
    const params = new URLSearchParams(window.location.search)
    const payload: Record<string, string | boolean> = {
      name: parsed.data.name,
      alertsEnabled: alerts,
    }
    const fields = ['purpose', 'location', 'propertyType', 'minPrice', 'maxPrice', 'bedrooms', 'bathrooms', 'minArea', 'furnished']
    fields.forEach((k) => {
      const v = params.get(k)
      if (v) payload[k === 'furnished' ? 'furnishing' : k] = v
    })

    try {
      const res = await fetch('/api/saved-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.field) setFieldError(data.field, data.error ?? t('errorBody'))
        else setServerError(data?.error || t('errorBody'))
        return
      }
      setDone(true)
      router.refresh()
    } catch {
      setServerError(t('errorBody'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="card bg-base-100 w-full max-w-md shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-body">
          {done ? (
            <div className="flex flex-col items-center gap-3 text-center py-4">
              <div className="text-success">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold">{t('saved')}</h3>
              <p className="text-sm text-base-content/70">{t('searchSavedDesc')}</p>
              <button type="button" className="btn btn-sm btn-primary mt-2" onClick={onClose}>
                {t('done')}
              </button>
            </div>
          ) : (
            <>
              <h3 className="card-title text-base">{t('saveSearch')}</h3>
              <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
                <FormField label={t('searchName')} error={err('name')} required>
                  <input
                    className="input input-sm input-bordered"
                    value={name}
                    placeholder={t('searchNamePlaceholder')}
                    maxLength={120}
                    aria-invalid={!!err('name')}
                    onBlur={() => { touch('name'); revalidate('name') }}
                    onChange={(e) => { setName(e.target.value); revalidate('name') }}
                  />
                </FormField>
                <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm checkbox-primary"
                    checked={alerts}
                    onChange={(e) => setAlerts(e.target.checked)}
                  />
                  {t('alertsOptIn')}
                </label>
                <div className="flex gap-2 mt-1">
                  <button type="button" className="btn btn-sm btn-ghost flex-1" onClick={onClose} disabled={loading}>
                    {t('cancel')}
                  </button>
                  <button type="submit" className="btn btn-sm btn-primary flex-1" disabled={loading}>
                    {loading ? t('submitting') : t('save')}
                  </button>
                </div>
                <InlineError message={err('_')} />
                {serverError && <p className="text-error text-sm">{serverError}</p>}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
