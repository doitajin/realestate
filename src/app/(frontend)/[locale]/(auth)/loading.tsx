import { LoadingRegion } from '@/components/Skeleton'
import { getLoadingLabel } from '@/i18n/loading'

/**
 * Overrides `(frontend)/[locale]/loading.tsx` for the auth subtree
 * (`/login`, `/register`, `/forgot-password`, `/reset-password`,
 * `/verify-email`).
 *
 * The auth pages are small and already wrap their content in `<Suspense
 * fallback={<spinner/>}>`, so a centred spinner — not the content skeleton
 * that the ancestor boundary would otherwise inject — is the right shape.
 */
export default async function Loading() {
  const label = await getLoadingLabel()

  return (
    <LoadingRegion
      label={label}
      className="flex min-h-[60vh] items-center justify-center p-6"
    >
      <span className="loading loading-spinner loading-md" aria-hidden />
    </LoadingRegion>
  )
}
