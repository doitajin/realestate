import { LoadingRegion, PageHeaderSkeleton, Skeleton, SkeletonText } from '@/components/Skeleton'
import { getLoadingLabel } from '@/i18n/loading'

/**
 * Generic fallback for the public routes that have no more specific boundary:
 * the home page, `/about`, `/contact`, `/become-an-agent`.
 *
 * Deliberately content-shaped (header → hero band → two text blocks) rather
 * than a listing grid, so it reads correctly on the text pages. It also works
 * for the home page, which opens with a hero and content sections.
 *
 * It is intentionally NOT a blanket fix for the whole group: an
 * `(auth)/loading.tsx` overrides this for `/login`, `/register`, etc., where a
 * content skeleton would be the wrong shape.
 */
export default async function Loading() {
  const label = await getLoadingLabel()

  return (
    <LoadingRegion
      label={label}
      className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-8 md:py-12 sm:px-6 lg:px-8"
    >
      <PageHeaderSkeleton />
      <div aria-hidden>
        <Skeleton style={{ height: 220, width: '100%', borderRadius: 16 }} />
      </div>
      <div className="flex flex-col gap-3" aria-hidden>
        <SkeletonText lines={5} height={14} gap={12} />
      </div>
      <div className="flex flex-col gap-3" aria-hidden>
        <SkeletonText lines={4} height={14} gap={12} lastWidth="70%" />
      </div>
    </LoadingRegion>
  )
}
