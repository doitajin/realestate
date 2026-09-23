import {
  LoadingRegion,
  LocationCardSkeleton,
  PageHeaderSkeleton,
  Skeleton,
  SkeletonGrid,
} from '@/components/Skeleton'
import { getLoadingLabel } from '@/i18n/loading'

/**
 * Loading boundary for `/locations`. The real page groups locations by type
 * (`for_sale` / `for_rent`) into separate sections, so this renders two
 * header + grid blocks rather than one.
 */
export default async function Loading() {
  const label = await getLoadingLabel()

  return (
    <LoadingRegion
      label={label}
      className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8"
    >
      <PageHeaderSkeleton />
      {[0, 1].map((group) => (
        <section key={group} className="flex flex-col gap-6">
          <Skeleton style={{ height: 22, width: 180 }} />
          <SkeletonGrid count={6} render={() => <LocationCardSkeleton />} />
        </section>
      ))}
    </LoadingRegion>
  )
}
