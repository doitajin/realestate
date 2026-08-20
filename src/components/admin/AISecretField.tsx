'use client'

import React, { useEffect, useState } from 'react'
import type { FieldClientComponent } from 'payload'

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
  const label = ((field as any)?.label as string) || 'API Key'
  const description =
    ((field as any)?.admin?.description as string) ||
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
    <div className="ai-secret-field" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <label style={{ fontWeight: 600 }}>{label}</label>

      {envBackup && !dbKeyPresent && (
        <div
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: 'var(--radius, 8px)',
            background: 'var(--surface-2, #eef2ff)',
            border: '1px solid var(--border-color, #c7d2fe)',
            fontSize: '0.85rem',
            color: 'var(--text, #1e293b)',
          }}
        >
          No key stored — the <strong>.env</strong> file is the backup API key in use. Enter a key here
          to override it.
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <input type="radio" name={`${fieldPath}-mode`} checked={mode === 'keep'} onChange={() => setMode('keep')} />
          Keep existing key
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <input type="radio" name={`${fieldPath}-mode`} checked={mode === 'replace'} onChange={() => setMode('replace')} />
          Replace key
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <input type="radio" name={`${fieldPath}-mode`} checked={mode === 'clear'} onChange={() => setMode('clear')} />
          Clear key
        </label>
      </div>

      {mode === 'keep' && (
        <div
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: 'var(--radius, 8px)',
            background: 'var(--surface-2, #f3f4f6)',
            border: '1px solid var(--border-color, #e5e7eb)',
            fontFamily: 'monospace',
          }}
        >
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
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: 'var(--radius, 8px)',
            border: '1px solid var(--border-color, #e5e7eb)',
            maxWidth: 480,
          }}
        />
      )}

      {mode === 'clear' && (
        <div style={{ color: 'var(--error, #b91c1c)', fontSize: '0.85rem' }}>
          The stored API key will be removed. If the .env file has a key, it becomes the active backup;
          otherwise AI features will stop working until a new key is set.
        </div>
      )}

      {description && (
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted, #6b7280)', margin: 0 }}>{description}</p>
      )}
    </div>
  )
}

export default AISecretField