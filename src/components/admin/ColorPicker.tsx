'use client'

import { useField, TextInput } from '@payloadcms/ui'
import './ColorPicker.css'

const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

const ColorPicker = ({
  field: { label, required = false },
  path,
}: {
  field: { label: string; required?: boolean }
  path: string
}) => {
  const { value, setValue } = useField<string>({ path })

  const current = typeof value === 'string' && value ? value : '#000000'

  return (
    <div className="color-picker-field">
      <label className="color-picker-label">
        {label}
        {required && <span className="color-picker-required">*</span>}
      </label>
      <div className="color-picker-row">
        <input
          type="color"
          className="color-picker-swatch"
          value={HEX_RE.test(current) ? current : '#000000'}
          onChange={(e) => setValue(e.target.value)}
          aria-label={`${label} color swatch`}
        />
        <TextInput
          label=""
          path={path}
          value={value ?? ''}
          onChange={(e: { target: { value: string } }) => setValue(e.target.value)}
        />
      </div>
    </div>
  )
}

export default ColorPicker
