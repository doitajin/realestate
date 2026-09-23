import { DetailSkeleton, LoadingRegion } from '@/components/Skeleton'
import { getLoadingLabel } from '@/i18n/loading'

/** Loading boundary for `/projects/[slug]`. */
export default async function Loading() {
  const label = await getLoadingLabel()

  return (
    <LoadingRegion label={label}>
      <DetailSkeleton />
    </LoadingRegion>
  )
}
