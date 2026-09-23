import { AgentCardSkeleton, LoadingRegion, PageHeaderSkeleton, SkeletonGrid } from '@/components/Skeleton'
import { getLoadingLabel } from '@/i18n/loading'

/** Loading boundary for `/agents` — matches the real 3-column agent grid. */
export default async function Loading() {
  const label = await getLoadingLabel()

  return (
    <LoadingRegion
      label={label}
      className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8"
    >
      <PageHeaderSkeleton />
      <SkeletonGrid count={6} render={() => <AgentCardSkeleton />} />
    </LoadingRegion>
  )
}
