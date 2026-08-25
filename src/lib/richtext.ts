/**
 * Helpers to keep Lexical rich-text fields valid.
 *
 * Payload's Lexical editor expects a serialized editor-state object
 * (`{ root: { children: [...] } }`), never a plain string. When plain
 * strings are written (e.g. by seed scripts or legacy data) the admin
 * editor throws:
 *   "The value passed to the Lexical editor is not an object..."
 *
 * These helpers normalize a string (or an already-valid state) into the
 * shape Lexical expects, handling both single-locale and localized
 * (`{ en: ..., ar: ... }`) values.
 */

export function paragraphNode(text: string) {
  return {
    type: 'paragraph',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    textFormat: 0,
    textStyle: '',
    children: [
      {
        type: 'text',
        text: text ?? '',
        format: 0,
        detail: 0,
        style: '',
        mode: 'normal',
        version: 1,
      },
    ],
  }
}

export function lexicalStateFromText(text: string) {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      children: [paragraphNode(text)],
    },
  }
}

function isLexicalState(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'root' in (value as Record<string, unknown>)
  )
}

/**
 * Coerce an incoming rich-text value into a valid Lexical editor-state
 * object. Handles:
 *  - plain strings            -> single paragraph
 *  - localized objects        -> each locale string converted
 *  - already-valid states     -> passed through untouched
 */
export function coerceRichText(value: unknown): unknown {
  if (value == null) return value

  if (typeof value === 'string') {
    return lexicalStateFromText(value)
  }

  if (isLexicalState(value)) {
    return value
  }

  if (typeof value === 'object' && !Array.isArray(value)) {
    const out: Record<string, unknown> = {}
    let changed = false
    for (const [locale, v] of Object.entries(value as Record<string, unknown>)) {
      if (typeof v === 'string') {
        out[locale] = lexicalStateFromText(v)
        changed = true
      } else if (v == null) {
        out[locale] = v
      } else {
        out[locale] = v
      }
    }
    return changed ? out : value
  }

  return value
}
