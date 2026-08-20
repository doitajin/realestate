'use client'

import React, { useEffect, useState } from 'react'
import type { FieldClientComponent } from 'payload'

/**
 * Masked API-key field for the central AI configuration (docs §5 / rule #7).
 *
 * - Never renders the stored ciphertext/plaintext in the DOM as an editable value.
 * - Shows a mask when a key already exists ("keep existing").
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
          •••••••••••••••••• (stored encrypted)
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
          The API key will be removed. AI features will stop working until a new key is set.
        </div>
      )}

      {description && (
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted, #6b7280)', margin: 0 }}>{description}</p>
      )}
    </div>
  )
}

export default AISecretField
