/**
 * Publishes runtime public env values to the browser.
 *
 * `NEXT_PUBLIC_*` is inlined at build time, so a Docker image deployed with a
 * different `SERVER_URL` would otherwise keep the build-time value inside every
 * client bundle. This server component re-publishes the live process
 * environment on `window.__ENV__`; `getPublicEnv()` / `getRuntimeServerUrl()`
 * read it back on the client.
 */
import { readRuntimePublicEnv } from '@/lib/runtimeEnv'

export function PublicEnvScript() {
  const env = readRuntimePublicEnv()
  // `\u003c` keeps a `</script>` sequence inside a value from closing the tag.
  const json = JSON.stringify(env).replace(/</g, '\\u003c')
  return (
    <script id="runtime-env" dangerouslySetInnerHTML={{ __html: `window.__ENV__=${json}` }} />
  )
}

export default PublicEnvScript
