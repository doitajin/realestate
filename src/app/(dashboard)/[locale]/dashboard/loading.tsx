import {
  LoadingRegion,
  PageHeaderSkeleton,
  StatGridSkeleton,
  TableSkeleton,
} from '@/components/Skeleton'
import { getLoadingLabel } from '@/i18n/loading'

/**
 * Loading boundary for every `/dashboard/**` route.
 *
 * All 27 dashboard pages are `force-dynamic` and fetch through Payload, so
 * without this boundary a nav between them leaves the previous page frozen.
 * `.dash-content` (the wrapper) is supplied by the layout above, so this only
 * fills the content region — the header, nav and footer stay put.
 *
 * Most dashboard pages are "page header → stat cards → a table or sections",
 * which is what this approximates.
 */
export default async function Loading() {
  const label = await getLoadingLabel()

  return (
    <LoadingRegion label={label} className="flex flex-col gap-8">
      <PageHeaderSkeleton />
      <StatGridSkeleton count={4} />
      <TableSkeleton rows={8} cols={4} />
    </LoadingRegion>
  )
}
