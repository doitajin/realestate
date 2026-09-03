'use client'

export function ThemeInitRunner() {
  // No-op: ThemeInitScript now injects the <script> via useServerInsertedHTML,
  // so no client-side appendChild is needed. Kept for backwards compat.
  return null
}