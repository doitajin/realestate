'use client'

export function ThemeInitRunner() {
  // No-op: ThemeInitScript now inlines the <script> directly in <head>,
  // so no client-side appendChild is needed. Kept for backwards compat.
  return null
}