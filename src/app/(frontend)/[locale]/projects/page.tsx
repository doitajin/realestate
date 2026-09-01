import { getPayload } from 'payload'
import config from '@/payload.config'
import { ProjectGrid } from '@/components/primitives/ProjectGrid'
import { EmptyState } from '@/components/EmptyState'
import { Pagination } from '@/components/Pagination'
import { buildPageMetadata } from '@/lib/siteSettings'
import { getLocale } from 'next-intl/server'

import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 12

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Projects',
    description: 'Discover residential and commercial projects across Oman.',
  })
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [payload, locale] = await Promise.all([
    getPayload({ config: await config }),
    getLocale(),
  ])

  const sp = await searchParams
  const page = typeof sp.page === 'string' ? Math.max(1, Number(sp.page) || 1) : 1

  const result = await payload
    .find({
      collection: 'projects',
      where: { status: { equals: 'active' } },
      sort: '-featured,-publishedAt',
      limit: PAGE_SIZE,
      page,
      depth: 1,
      locale: locale as any,
    })
    .catch(() => ({ docs: [] as any[], totalPages: 0, page: 1 }))

  return (
    <div className="bg-base-100">
      <section className="border-b border-base-200">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            <span className="h-px w-6 bg-primary/60" />
            Developments in Oman
          </span>
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Projects &amp; Master Communities
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-base-content/70">
            Explore new developments and communities across Oman.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <ProjectGrid
          projects={result.docs}
          empty={
            <EmptyState
              title="No projects published yet"
              description="Check back soon for the latest developments across Oman."
            />
          }
        />

        <div className="mt-8 flex justify-center">
          <Pagination
            page={result.page ?? 1}
            totalPages={result.totalPages}
            basePath="/projects"
            params={sp as Record<string, string>}
          />
        </div>
      </section>
    </div>
  )
}
