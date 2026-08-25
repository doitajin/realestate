'use client'

import { useField, TextInput } from '@payloadcms/ui'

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
    <fieldset className="fieldset gap-2">
      <legend className="fieldset-legend">
        {label}
        {required && <span className="text-error">*</span>}
      </legend>
      <div className="flex items-center gap-2">
        <input
          type="color"
          className="h-10 w-12 cursor-pointer rounded-box border border-base-300 bg-base-100 p-1"
          value={HEX_RE.test(current) ? current : '#000000'}
          onChange={(e) => setValue(e.target.value)}
          aria-label={`${label} color swatch`}
        />
        <div className="w-full">
          <TextInput
            label=""
            path={path}
            value={value ?? ''}
            onChange={(e: { target: { value: string } }) => setValue(e.target.value)}
          />
        </div>
      </div>
    </fieldset>
  )
}

export default ColorPicker
