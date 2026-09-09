/** Server-side URL resolution must remain runtime-configurable in Docker. */
export function getServerUrl(): string {
  const env = process.env
  const value = env.SERVER_URL || env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('SERVER_URL must be an HTTP(S) URL without credentials.')
  }
  return url.origin
}
