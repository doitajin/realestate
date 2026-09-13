import type { FilterOptions, Validate } from 'payload'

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
      return req.locale === 'ar'
        ? 'يُسمح فقط بملفات الصور (JPEG, PNG, WebP, SVG, GIF, ICO).'
        : 'Only image files (JPEG, PNG, WebP, SVG, GIF, ICO) are allowed for this field.'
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
      return req.locale === 'ar'
        ? 'يُسمح فقط بملفات الصور (JPEG, PNG, WebP, SVG, GIF, ICO).'
        : 'Only image files (JPEG, PNG, WebP, SVG, GIF, ICO) are allowed for this field.'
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
      return req.locale === 'ar'
        ? 'يُسمح فقط بملفات الصور (JPEG, PNG, WebP) أو مستندات PDF لهذا الحقل.'
        : 'Only image files (JPEG, PNG, WebP, SVG) or PDF documents are allowed for this field.'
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
      return req.locale === 'ar'
        ? 'يُسمح فقط بملفات الصور (JPEG, PNG, WebP) أو مستندات PDF لهذا الحقل.'
        : 'Only image files (JPEG, PNG, WebP, SVG) or PDF documents are allowed for this field.'
    }
  } catch {
    // If lookup fails or doc doesn't exist, allow built-in relation validator to handle it
  }

  return true
}

