'use client'

import React, { useEffect, useState } from 'react'
import type { FieldClientComponent } from 'payload'
import { useLocale } from '@payloadcms/ui'
import { toLabelString } from '@/lib/adminLabel'

/**
 * Masked API-key field for the central AI configuration (docs §5 / rule #7).
 *
 * - Never renders the stored ciphertext/plaintext in the DOM as an editable value.
 * - Shows a mask when a key already exists ("keep existing").
 * - Detects the .env backup: when no key is stored but AI_API_KEY (or the
 *   provider-specific <PROVIDER>_API_KEY) is set, it explains that the .env key
 *   is the active backup and switches the default mode to "replace".
 * - Modes: Keep existing (default) | Replace (enter new) | Clear (empty).
 * - On save, only the chosen value is submitted; the server `beforeChange`
 *   encrypts it before persistence. The client never sees the plaintext key.
 */
const AISecretField: FieldClientComponent = ({ field, path }) => {
  const fieldPath = (path || (field as any)?.name || 'aiApiKey') as string
  // label/description arrive as StaticLabel (string OR { en, ar }) — resolve
  // via toLabelString; rendering the object directly crashes React.
  const locale = useLocale()
  const localeCode = (locale as { code?: string } | undefined)?.code
  const label = toLabelString((field as any)?.label, localeCode) || 'API Key'
  const description =
    toLabelString((field as any)?.admin?.description, localeCode) ||
    'Central AI provider API key. Stored encrypted. Never exposed to the browser or clients.'

  const [mode, setMode] = useState<'keep' | 'replace' | 'clear'>('keep')
  const [value, setValue] = useState('')
  const [dbKeyPresent, setDbKeyPresent] = useState<boolean | null>(null)
  const [envBackup, setEnvBackup] = useState(false)
  const [loadingStatus, setLoadingStatus] = useState(true)

  useEffect(() => {
    let cancelled = false
    // Super-admin status endpoint: tells us whether a DB key is stored and
    // whether the .env key is currently the active backup (keySource 'env').
    fetch('/api/ai/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return
        const hasDb = data?.keySource === 'db'
        setDbKeyPresent(hasDb)
        setEnvBackup(data?.keySource === 'env')
        // No stored DB key → "keep existing" is meaningless; default to replace.
        if (!hasDb) {
          setMode('replace')
        }
      })
      .catch(() => {
        if (!cancelled) setDbKeyPresent(true)
      })
      .finally(() => {
        if (!cancelled) setLoadingStatus(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    // Register the field value with Payload's form state. When "keep", submit
    // an empty string (the beforeChange hook preserves the existing key);
    // when "clear", submit the sentinel "__CLEAR__"; otherwise the new value.
    const form = (window as any).__payloadAdmin?.form
    if (!form) return
    try {
      const next = mode === 'clear' ? '__CLEAR__' : mode === 'keep' ? '' : value
      form.setFieldValue?.(fieldPath, next)
    } catch {
      /* form API may vary across versions */
    }
  }, [mode, value, fieldPath])

  return (
    <fieldset className="fieldset gap-2">
      <legend className="fieldset-legend">{label}</legend>

      {envBackup && !dbKeyPresent && (
        <div role="alert" className="alert alert-info text-sm">
          No key stored — the <strong>.env</strong> file is the backup API key in use. Enter a key here
          to override it.
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <label className="label cursor-pointer gap-2">
          <input
            type="radio"
            name={`${fieldPath}-mode`}
            className="radio radio-sm radio-primary"
            checked={mode === 'keep'}
            onChange={() => setMode('keep')}
          />
          <span className="label-text">Keep existing key</span>
        </label>
        <label className="label cursor-pointer gap-2">
          <input
            type="radio"
            name={`${fieldPath}-mode`}
            className="radio radio-sm radio-primary"
            checked={mode === 'replace'}
            onChange={() => setMode('replace')}
          />
          <span className="label-text">Replace key</span>
        </label>
        <label className="label cursor-pointer gap-2">
          <input
            type="radio"
            name={`${fieldPath}-mode`}
            className="radio radio-sm radio-primary"
            checked={mode === 'clear'}
            onChange={() => setMode('clear')}
          />
          <span className="label-text">Clear key</span>
        </label>
      </div>

      {mode === 'keep' && (
        <div className="rounded-box border border-base-300 bg-base-200 p-3 font-mono text-sm">
          {loadingStatus || dbKeyPresent
            ? '•••••••••••••••••• (stored encrypted)'
            : envBackup
              ? '(no key stored — using the .env backup)'
              : '(no key stored)'}
        </div>
      )}

      {mode === 'replace' && (
        <input
          type="password"
          autoComplete="new-password"
          placeholder="Enter new API key"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="input input-bordered w-full max-w-md"
        />
      )}

      {mode === 'clear' && (
        <p className="text-sm text-error">
          The stored API key will be removed. If the .env file has a key, it becomes the active backup;
          otherwise AI features will stop working until a new key is set.
        </p>
      )}

      {description && (
        <p className="label-text-alt text-base-content/60">{description}</p>
      )}
    </fieldset>
  )
}

export default AISecretField
