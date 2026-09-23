import {
  LoadingRegion,
  ProjectCardSkeleton,
  Skeleton,
  SkeletonGrid,
} from '@/components/Skeleton'
import { getLoadingLabel } from '@/i18n/loading'

/**
 * Loading boundary for `/projects`. The real page is a hero band above a
 * `max-w-7xl` grid section, so both are mirrored here to keep the hero's
 * border and spacing from jumping on arrival.
 */
export default async function Loading() {
  const label = await getLoadingLabel()

  return (
    <LoadingRegion label={label}>
      <section className="border-b border-base-200">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <Skeleton style={{ height: 36, width: '50%', maxWidth: 480 }} />
          <Skeleton style={{ height: 16, width: '70%', maxWidth: 640, marginTop: 14 }} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <SkeletonGrid count={6} render={() => <ProjectCardSkeleton />} />
      </section>
    </LoadingRegion>
  )
}
