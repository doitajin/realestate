/**
 * Publishes runtime public env values to the browser.
 *
 * `NEXT_PUBLIC_*` is inlined at build time, so a Docker image deployed with a
 * different `SERVER_URL` would otherwise keep the build-time value inside every
 * client bundle. This server component publishes the live process environment
 * via a `<meta name="runtime-env">` tag; `getPublicEnv()` / `getRuntimeServerUrl()`
 * read it back on the client without emitting `<script>` tags inside React JSX.
 */
import { readRuntimePublicEnv } from '@/lib/runtimeEnv'

export function PublicEnvScript() {
  const env = readRuntimePublicEnv()
  const json = JSON.stringify(env)
  return <meta name="runtime-env" content={json} />
}

export default PublicEnvScript
