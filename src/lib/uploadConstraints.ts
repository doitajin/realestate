import type { FilterOptions, Validate } from 'payload'

import { pickLocalized } from '@/i18n/localized'

/**
 * Validation copy for upload fields.
 *
 * These are **server-side** `Validate` messages: Payload renders them inside the
 * admin panel in the locale of the current request, so they must carry both
 * languages. They are resolved through the shared `pickLocalized()` helper
 * rather than a `req.locale === 'ar' ? … : …` ternary, which had duplicated the
 * same two sentences across four call sites.
 *
 * They deliberately do **not** live in `src/i18n/collections.{en,ar}.json`: that
 * catalogue is keyed by collection slug and feeds *field labels*, whereas these
 * are validation messages attached to a field type, not to one field.
 */
const UPLOAD_MESSAGES = {
  imageOnly: {
    en: 'Only image files (JPEG, PNG, WebP, SVG, GIF, ICO) are allowed for this field.',
    ar: 'يُسمح فقط بملفات الصور (JPEG, PNG, WebP, SVG, GIF, ICO).',
  },
  imageOrPdf: {
    en: 'Only image files (JPEG, PNG, WebP, SVG) or PDF documents are allowed for this field.',
    ar: 'يُسمح فقط بملفات الصور (JPEG, PNG, WebP) أو مستندات PDF لهذا الحقل.',
  },
} as const

/**
 * Filter options for upload fields that should only display image files
 * in the Admin UI relationship / media drawer.
 */
export const imageOnlyFilterOptions: FilterOptions = {
  mimeType: {
    contains: 'image/',
  },
}

/**
 * Field validator that ensures only image MIME types can be saved.
 * Returns an error message if a PDF, video, or other non-image file is attached.
 */
export const validateImageOnly: Validate = async (value, { req }) => {
  if (!value) return true

  // If the object already contains mimeType (populated or in-memory)
  if (typeof value === 'object' && value !== null && 'mimeType' in value) {
    const mimeType = (value as { mimeType?: unknown }).mimeType
    if (typeof mimeType === 'string' && !mimeType.startsWith('image/')) {
      return pickLocalized(UPLOAD_MESSAGES.imageOnly, req.locale ?? 'en')
    }
  }

  // Extract media ID
  const id = typeof value === 'object' && value !== null && 'id' in value ? (value as { id: unknown }).id : value
  if (!id) return true

  try {
    const media = await req.payload.findByID({
      collection: 'media',
      id: typeof id === 'string' || typeof id === 'number' ? id : String(id),
      depth: 0,
      overrideAccess: true,
      req,
    })

    if (media && typeof media.mimeType === 'string' && !media.mimeType.startsWith('image/')) {
      return pickLocalized(UPLOAD_MESSAGES.imageOnly, req.locale ?? 'en')
    }
  } catch {
    // If lookup fails or doc doesn't exist, allow built-in relation validator to handle it
  }

  return true
}

/**
 * Filter options for upload fields that allow both images and PDFs (e.g. floor plans, legal documents),
 * while filtering out video and other non-document MIME types.
 */
export const imageOrPdfFilterOptions: FilterOptions = {
  or: [
    {
      mimeType: {
        contains: 'image/',
      },
    },
    {
      mimeType: {
        equals: 'application/pdf',
      },
    },
  ],
}

/**
 * Field validator that ensures only image or PDF MIME types can be saved.
 */
export const validateImageOrPdf: Validate = async (value, { req }) => {
  if (!value) return true

  // If the object already contains mimeType (populated or in-memory)
  if (typeof value === 'object' && value !== null && 'mimeType' in value) {
    const mimeType = (value as { mimeType?: unknown }).mimeType
    if (typeof mimeType === 'string' && !mimeType.startsWith('image/') && mimeType !== 'application/pdf') {
      return pickLocalized(UPLOAD_MESSAGES.imageOrPdf, req.locale ?? 'en')
    }
  }

  // Extract media ID
  const id = typeof value === 'object' && value !== null && 'id' in value ? (value as { id: unknown }).id : value
  if (!id) return true

  try {
    const media = await req.payload.findByID({
      collection: 'media',
      id: typeof id === 'string' || typeof id === 'number' ? id : String(id),
      depth: 0,
      overrideAccess: true,
      req,
    })

    if (media && typeof media.mimeType === 'string' && !media.mimeType.startsWith('image/') && media.mimeType !== 'application/pdf') {
      return pickLocalized(UPLOAD_MESSAGES.imageOrPdf, req.locale ?? 'en')
    }
  } catch {
    // If lookup fails or doc doesn't exist, allow built-in relation validator to handle it
  }

  return true
}

