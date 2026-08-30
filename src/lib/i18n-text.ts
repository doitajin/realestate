/**
 * Helpers for reading localized text fields.
 *
 * Payload localized fields are stored either as a plain string or as a
 * `{ en?: string, ar?: string }` object, and Lexical rich text is stored as
 * `{ root: { children: [...] } }`. These helpers normalise all of those shapes
 * into a plain string so page components don't each re-implement the same
 * extraction logic.
 */

export function extractLexicalText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  const n = node as { text?: unknown; children?: unknown; type?: unknown }
  if (typeof n.text === 'string') return n.text
  if (Array.isArray(n.children)) {
    return n.children
      .map(extractLexicalText)
      .join(n.type === 'paragraph' ? '\n' : '')
  }
  return ''
}

export function locText(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    const en = obj.en
    if (typeof en === 'string') return en
    if ('root' in obj) {
      try {
        return extractLexicalText(obj.root)
      } catch {
        return ''
      }
    }
  }
  return ''
}
