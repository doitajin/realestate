import {
  LoadingRegion,
  PageHeaderSkeleton,
  PropertyCardSkeleton,
  SkeletonGrid,
} from '@/components/Skeleton'
import { getLoadingLabel } from '@/i18n/loading'

/** Loading boundary for `/favorites` — `max-w-6xl`, narrower than the listing pages. */
export default async function Loading() {
  const label = await getLoadingLabel()

  return (
    <LoadingRegion label={label} className="mx-auto my-12 max-w-6xl px-4 sm:py-16">
      <PageHeaderSkeleton />
      <div className="mt-8">
        <SkeletonGrid count={6} render={() => <PropertyCardSkeleton />} />
      </div>
    </LoadingRegion>
  )
}
