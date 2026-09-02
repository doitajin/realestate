'use client'

import React, { useMemo, useState } from 'react'
import { useField, useLocale } from '@payloadcms/ui'
import type { FieldClientComponent } from 'payload'
import type { IconType } from 'react-icons'
import { iconRegistry, getIconEntry } from '@/lib/icons/registry'
import { Icon } from '@/components/Icon'
import { toLabelString } from '@/lib/adminLabel'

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

  // `label` / `admin.description` are StaticLabels: a string OR a localized
  // { en, ar } object. Rendering the object directly throws a React child error.
  const locale = useLocale()
  const localeCode = (locale as { code?: string } | undefined)?.code
  const label = toLabelString((field as { label?: unknown })?.label, localeCode) || 'Icon'
  const description = toLabelString(
    (field as { admin?: { description?: unknown } })?.admin?.description,
    localeCode,
  )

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

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-base-content">{label}</label>

      {/* Current selection */}
      <div className="flex items-center justify-between gap-3 rounded-box border border-base-300 bg-base-200 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex text-2xl text-base-content">
            <Icon name={currentValue} fallback="circle-check" />
          </span>
          <span className="overflow-hidden text-ellipsis whitespace-nowrap font-mono text-sm text-base-content">
            {current ? current.key : currentValue || '—'}
          </span>
        </div>
        {!readOnly && currentValue ? (
          <button
            type="button"
            onClick={() => setValue('')}
            className="btn btn-outline btn-sm"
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
          className="input input-bordered w-full"
        />
      )}

      {/* Grid */}
      <div className="grid max-h-[280px] grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-1.5 overflow-y-auto p-0.5">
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
              className={
                'flex flex-col items-center justify-center gap-0.5 rounded-box border p-1.5 text-[10px] leading-tight transition-colors ' +
                (isSelected
                  ? 'border-primary bg-primary/10 text-base-content outline outline-2 outline-primary -outline-offset-2'
                  : 'border-base-300 bg-base-100 text-base-content hover:bg-base-200')
              }
            >
              <span className="inline-flex text-lg">
                <Cmp />
              </span>
              <span className="w-full overflow-hidden text-ellipsis whitespace-nowrap">
                {entry.label}
              </span>
            </button>
          )
        })}
        {filtered.length === 0 && (
          <div className="col-span-full p-3 text-sm text-base-content/60">
            No icons match “{query}”.
          </div>
        )}
      </div>

      {description && (
        <p className="text-xs text-base-content/60">{description}</p>
      )}
    </div>
  )
}
