import {
  LoadingRegion,
  PropertyCardSkeleton,
  Skeleton,
  SkeletonGrid,
  SkeletonText,
} from '@/components/Skeleton'
import { getLoadingLabel } from '@/i18n/loading'

/**
 * Loading boundary for the property search / listing route.
 *
 * Mirrors `PropertySearchResults`: a `lg:w-80` filter rail beside the results
 * column, so the sidebar and the first row of cards hold their positions while
 * the search runs. The grid uses `xl:grid-cols-3` (not `lg:`) to match the real
 * component — the card width changes at `xl`, and a mismatch would reflow.
 */
export default async function Loading() {
  const label = await getLoadingLabel()

  return (
    <LoadingRegion label={label} className="bg-base-100">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          {/* Filter rail */}
          <aside className="lg:w-80 lg:shrink-0" aria-hidden>
            <div className="card bg-base-100 p-5 shadow-sm ring-1 ring-base-300/60">
              <Skeleton style={{ height: 18, width: 128, marginBottom: 16 }} />
              <SkeletonText lines={4} height={36} gap={14} lastWidth="100%" />
            </div>
          </aside>

          {/* Results */}
          <div className="min-w-0 flex-1">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div aria-hidden>
                <Skeleton style={{ height: 30, width: 224 }} />
                <Skeleton style={{ height: 14, width: 144, marginTop: 8 }} />
              </div>
              <Skeleton style={{ height: 38, width: 168, borderRadius: 8 }} />
            </div>

            <SkeletonGrid
              count={9}
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
              render={() => <PropertyCardSkeleton />}
            />
          </div>
        </div>
      </div>
    </LoadingRegion>
  )
}
