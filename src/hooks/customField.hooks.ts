import type { CollectionAfterReadHook, CollectionBeforeValidateHook } from 'payload'
import { ValidationError } from 'payload'
import { canReadCustomField, isStaffRole, type CustomFieldDefinition } from '@/lib/customFields'
import { validateCustomFieldValues } from '@/lib/customFieldValidation'
import { relationshipId as relationId } from '@/lib/documentAccess'

const DEFINITIONS_CONTEXT_KEY = 'customFieldDefinitions'

/**
 * Every active definition, cached on `req.context`.
 *
 * Both hooks below need the definitions and `afterRead` runs once per document,
 * so a list query would otherwise issue one lookup per row. `overrideAccess` is
 * required: this is the policy lookup itself, so it must see definitions that
 * the read access being enforced would hide.
 */
function definitionsForRequest(req: any): Promise<CustomFieldDefinition[]> {
  const context = (req.context ??= {}) as Record<string, unknown>
  const cached = context[DEFINITIONS_CONTEXT_KEY]
  if (cached) return cached as Promise<CustomFieldDefinition[]>

  const pending = (async () => {
    const { docs } = await req.payload.find({
      collection: 'property-custom-fields',
      where: { status: { equals: 'active' } },
      depth: 0,
      pagination: false,
      limit: 0,
      overrideAccess: true,
      req,
    })
    return docs as CustomFieldDefinition[]
  })()

  context[DEFINITIONS_CONTEXT_KEY] = pending
  return pending
}

/**
 * `customFieldValues` is one JSON blob, so field-level access cannot scope it per
 * definition — `visibility` was only ever honoured by the fact-sheet renderer,
 * while `GET /api/properties` handed every key to anonymous callers.
 *
 * Staff keep the blob untouched. They are the only writers, and the admin editor
 * round-trips the JSON it was handed, so a redacted payload would be saved back
 * and destroy the very values it hid.
 */
export const redactCustomFieldValues: CollectionAfterReadHook = async ({ doc, req }) => {
  if (isStaffRole(req.user?.role)) return doc

  const values = doc?.customFieldValues
  if (!values || typeof values !== 'object' || Array.isArray(values)) return doc

  const definitions = await definitionsForRequest(req)
  const readable = new Set<string>()
  for (const definition of definitions) {
    if (definition.key && canReadCustomField(definition.visibility, req.user?.role)) {
      readable.add(definition.key)
    }
  }

  const redacted: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(values as Record<string, unknown>)) {
    if (readable.has(key)) redacted[key] = value
  }

  doc.customFieldValues = redacted
  return doc
}

/**
 * Makes `required`, `defaultValue` and `validationRules` on a definition real.
 * Payload cannot enforce them itself: they live inside one `json` field.
 *
 * Scope note: on update the rules are checked only when the payload actually
 * carries `customFieldValues`. A partial update that does not touch the blob
 * cannot make it less valid, and failing those would block unrelated edits
 * (status transitions, agent reassignment) on records that predate the rule.
 * On create the blob is always evaluated, so an omitted field cannot be used to
 * skip a `required` definition.
 */
export const validatePropertyCustomFieldValues: CollectionBeforeValidateHook = async ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  if (!data) return data

  const submitted = data.customFieldValues
  const isObject = submitted !== undefined && submitted !== null &&
    typeof submitted === 'object' && !Array.isArray(submitted)

  if (!isObject && operation === 'update') return data

  const values = isObject ? (submitted as Record<string, unknown>) : {}

  // On update the payload may omit `propertyType`, so fall back to the stored one.
  const propertyTypeIdRaw = relationId(data.propertyType ?? originalDoc?.propertyType)
  const propertyTypeId = propertyTypeIdRaw === null ? null : String(propertyTypeIdRaw)

  const definitions = await definitionsForRequest(req)
  const { values: seeded, errors } = validateCustomFieldValues(values, definitions, {
    locale: typeof req.locale === 'string' ? req.locale : 'en',
    propertyTypeId,
    seedDefaults: operation === 'create',
  })

  if (errors.length) {
    throw new ValidationError({ errors, collection: 'properties' }, (req as any)?.t)
  }

  if (isObject) data.customFieldValues = seeded
  return data
}
