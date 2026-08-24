'use client'

import React, { useMemo, useState } from 'react'
import { useField } from '@payloadcms/ui'
import type { FieldClientComponent } from 'payload'
import type { IconType } from 'react-icons'
import { iconRegistry, getIconEntry } from '@/lib/icons/registry'
import { Icon } from '@/components/Icon'

/**
 * Searchable Font Awesome 6 icon picker for the Payload admin. Stores the
 * registry key (e.g. "swimming-pool") in the underlying text field so it can be
 * rendered anywhere via the shared <Icon> component.
 */
export const IconPicker: FieldClientComponent = ({ path, field, readOnly }) => {
  const fieldState = useField({ path: (path ?? '') as string }) as unknown as {
    value: unknown
    setValue: (val: unknown, disableModifyingForm?: boolean) => void
  }
  const currentValue = (typeof fieldState.value === 'string' ? fieldState.value : '') || ''
  const setValue = fieldState.setValue
  const [query, setQuery] = useState('')

  const label = (field as { label?: string })?.label || 'Icon'
  const description = (field as { admin?: { description?: string } })?.admin?.description

  const current = getIconEntry(currentValue)
  const q = query.trim().toLowerCase()

  const filtered = useMemo(() => {
    if (!q) return iconRegistry
    return iconRegistry.filter(
      (e) =>
        e.key.includes(q) ||
        e.label.toLowerCase().includes(q) ||
        e.keywords.some((k) => k.includes(q)),
    )
  }, [q])

  const select = (key: string) => setValue(key)

  const baseBorder = 'var(--border-color, #e5e7eb)'

  const gridButtonBase: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    padding: '6px 2px',
    border: `1px solid ${baseBorder}`,
    borderRadius: 8,
    background: 'var(--surface-1, #fff)',
    color: 'var(--text-base, #111827)',
    cursor: readOnly ? 'default' : 'pointer',
    fontSize: 10,
    lineHeight: 1.1,
    transition: 'background 0.12s ease, border-color 0.12s ease',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{ fontWeight: 600, fontSize: 13 }}>{label}</label>

      {/* Current selection */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '8px 12px',
          border: '1px solid var(--border-color, #e5e7eb)',
          borderRadius: 8,
          background: 'var(--surface-2, #f9fafb)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span style={{ fontSize: 24, display: 'inline-flex', color: 'var(--text-base, #111827)' }}>
            <Icon name={currentValue} fallback="circle-check" />
          </span>
          <span
            style={{
              fontFamily: 'monospace',
              fontSize: 13,
              color: 'var(--text-base, #111827)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {current ? current.key : currentValue || '—'}
          </span>
        </div>
        {!readOnly && currentValue ? (
          <button
            type="button"
            onClick={() => setValue('')}
            style={{
              border: '1px solid var(--border-color, #e5e7eb)',
              background: 'transparent',
              borderRadius: 6,
              padding: '4px 10px',
              fontSize: 12,
              cursor: 'pointer',
              color: 'var(--text-base, #111827)',
            }}
          >
            Clear
          </button>
        ) : null}
      </div>

      {/* Search */}
      {!readOnly && (
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search icons (e.g. pool, wifi, security)…"
          style={{
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid var(--border-color, #e5e7eb)',
            fontSize: 13,
            width: '100%',
            boxSizing: 'border-box',
          }}
        />
      )}

      {/* Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))',
          gap: 6,
          maxHeight: 280,
          overflowY: 'auto',
          padding: 2,
        }}
      >
        {filtered.map((entry) => {
          const isSelected = entry.key === (current?.key ?? currentValue)
          const Cmp: IconType = entry.component
          return (
            <button
              key={entry.key}
              type="button"
              title={entry.label}
              disabled={readOnly}
              onClick={() => select(entry.key)}
              style={{
                ...gridButtonBase,
                borderColor: isSelected ? 'var(--brand, #4f46e5)' : baseBorder,
                background: isSelected ? 'var(--brand-soft, #eef2ff)' : gridButtonBase.background,
                outline: isSelected ? '2px solid var(--brand, #4f46e5)' : 'none',
                outlineOffset: -2,
              }}
            >
              <span style={{ fontSize: 18, display: 'inline-flex' }}>
                <Cmp />
              </span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                {entry.label}
              </span>
            </button>
          )
        })}
        {filtered.length === 0 && (
          <div style={{ gridColumn: '1 / -1', padding: 12, color: 'var(--text-muted, #6b7280)', fontSize: 13 }}>
            No icons match “{query}”.
          </div>
        )}
      </div>

      {description && (
        <p style={{ fontSize: 12, color: 'var(--text-muted, #6b7280)', margin: 0 }}>{description}</p>
      )}
    </div>
  )
}

