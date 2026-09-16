import type { FactRow } from '@/components/property/PropertyFactSheet'
import { roleRank } from '@/lib/documentAccess'

export type CustomFieldDefinition = {
  id?: number | string
  name: string
  key: string
  description?: string | null
  fieldType?: string | null
  status: 'active' | 'inactive'
  required?: boolean | null
  unit?: string | null
  visibility?: ('public' | 'agent' | 'internal') | null
  options?: Array<{ label: string; value: string }> | null
  sortOrder?: number | null
  defaultValue?: string | null
  validationRules?: Record<string, unknown> | null
  propertyTypes?: Array<number | string | { id: number | string }> | null
}

/**
 * Minimum viewer rank required to see a definition and its value, per the
 * definition's `visibility` option.
 *
 * This is the single source of truth. The collection's read access, the
 * Properties `afterRead` redaction and the fact-sheet renderer all defer to
 * `canReadCustomField`, so the three can no longer drift apart.
 */
const CUSTOM_FIELD_VISIBILITY_RANK: Record<string, number> = {
  public: 0,
  agent: 2,
  internal: 4,
}

export const CUSTOM_FIELD_VISIBILITIES = ['public', 'agent', 'internal'] as const

export type CustomFieldVisibility = (typeof CUSTOM_FIELD_VISIBILITIES)[number]

const STAFF_ROLES = new Set(['agent', 'admin', 'super_admin'])

/** Staff read every definition and every stored value, whatever its visibility. */
export function isStaffRole(role?: string | null): boolean {
  return role !== null && role !== undefined && STAFF_ROLES.has(role)
}

/**
 * A missing `visibility` means "not configured": the field defaults to `public`,
 * so it stays visible rather than silently disappearing from a live listing.
 * An unrecognised value fails closed.
 */
export function canReadCustomField(visibility: unknown, role?: string | null): boolean {
  if (visibility === null || visibility === undefined) return true
  const required = typeof visibility === 'string' ? CUSTOM_FIELD_VISIBILITY_RANK[visibility] : undefined
  return required !== undefined && roleRank(role) >= required
}

/**
 * Payload `where` fragment for the definitions a viewer may read, mirroring
 * `canReadCustomField`. Returns `null` when the viewer may read everything.
 */
export function customFieldVisibilityWhere(role?: string | null): Record<string, unknown> | null {
  const allowed = CUSTOM_FIELD_VISIBILITIES.filter((value) => canReadCustomField(value, role))
  if (allowed.length === CUSTOM_FIELD_VISIBILITIES.length) return null
  return {
    or: [
      { visibility: { in: [...allowed] } },
      // Unconfigured rows count as public, exactly as canReadCustomField does.
      { visibility: { exists: false } },
    ],
  }
}

export type CustomFieldBooleanLabels = { yes: string; no: string }

export type FormatCustomFieldOptions = {
  /** Locale used to resolve localized definition copy (name, unit, option labels). */
  locale?: string
  /** Viewer role, used for `visibility` filtering. */
  role?: string | null
  /**
   * Localized words for boolean / checkbox values. Required: the renderer must not
   * invent copy. Resolve `common.yes` / `common.no` from the frontend catalogue.
   */
  booleanLabels: CustomFieldBooleanLabels
}

/**
 * Transforms raw customFieldValues JSON from a property into formatted FactRows
 * matching active definitions from PropertyCustomFields collection.
 */
export function formatPublicCustomFields(
  values: Record<string, unknown> | null | undefined,
  definitions: CustomFieldDefinition[],
  { locale = 'en', role, booleanLabels }: FormatCustomFieldOptions,
): FactRow[] {
  if (!values || typeof values !== 'object') return []

  return definitions
    .filter((def) => def.status === 'active' && canReadCustomField(def.visibility, role))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((def) => {
      const raw = values[def.key]
      if (raw === undefined || raw === null || raw === '') return null
      if (Array.isArray(raw) && raw.length === 0) return null

      let labelText = ''
      if (typeof def.name === 'object' && def.name !== null) {
        labelText = (def.name as Record<string, string>)[locale] || (def.name as Record<string, string>).en || def.key
      } else {
        labelText = def.name || def.key
      }

      let formattedValue = ''

      const getOptionLabel = (optVal: unknown): string => {
        const matching = def.options?.find((opt) => String(opt.value) === String(optVal))
        if (!matching) return String(optVal)
        if (typeof matching.label === 'object' && matching.label !== null) {
          return (matching.label as Record<string, string>)[locale] || (matching.label as Record<string, string>).en || String(optVal)
        }
        return matching.label || String(optVal)
      }

      if (def.fieldType === 'boolean' || def.fieldType === 'checkbox') {
        const isTrue = raw === true || raw === 'true' || raw === 1 || raw === '1'
        formattedValue = isTrue ? booleanLabels.yes : booleanLabels.no
      } else if (def.fieldType === 'select' || def.fieldType === 'radio') {
        formattedValue = getOptionLabel(raw)
      } else if (def.fieldType === 'multi_select' && Array.isArray(raw)) {
        formattedValue = raw
          .map((v) => getOptionLabel(v))
          .filter(Boolean)
          .join(', ')
      } else {
        formattedValue = String(raw)
      }

      let unitText = ''
      if (def.unit) {
        if (typeof def.unit === 'object' && def.unit !== null) {
          unitText = (def.unit as Record<string, string>)[locale] || (def.unit as Record<string, string>).en || ''
        } else {
          unitText = String(def.unit)
        }
      }

      if (unitText && formattedValue) {
        formattedValue = `${formattedValue} ${unitText}`
      }

      return {
        label: labelText,
        value: formattedValue,
      }
    })
    .filter((row): row is FactRow => row !== null && Boolean(row.value))
}
