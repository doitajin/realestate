import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ search: vi.fn(), locale: vi.fn() }))
vi.mock('next-intl/server', () => ({ getLocale: mocks.locale, getTranslations: async () => (key: string) => key }))
vi.mock('@/services/property.service', () => ({ searchProperties: mocks.search }))
vi.mock('@/lib/format', () => ({ formatPrice: () => '' }))
vi.mock('@/components/primitives/Breadcrumbs', () => ({ Breadcrumbs: () => null }))
vi.mock('@/components/primitives/Eyebrow', () => ({ Eyebrow: () => null }))
vi.mock('@/components/primitives/ShareBox', () => ({ ShareBox: () => null }))
vi.mock('@/components/primitives/PropertyGrid', () => ({ PropertyGrid: () => null }))
vi.mock('@/components/ProjectGallery', () => ({ ProjectGallery: () => null }))
vi.mock('@/components/ProjectTimeline', () => ({ ProjectTimeline: () => null }))
vi.mock('@/components/ProjectEnquiryCard', () => ({ ProjectEnquiryCard: () => null }))
vi.mock('@/components/ProjectMobileBar', () => ({ ProjectMobileBar: () => null }))
vi.mock('@/components/project/OffPlanDisclosure', () => ({ OffPlanDisclosure: () => null }))
vi.mock('@/components/property/FloorPlanList', () => ({ FloorPlanList: () => null }))
vi.mock('@/components/property/MediaEmbedList', () => ({ MediaEmbedList: () => null }))
vi.mock('@/components/property/AmenityFeatureBadges', () => ({ AmenityFeatureBadges: () => null }))
vi.mock('@/components/property/PropertyLocationSection', () => ({ PropertyLocationSection: () => null }))
vi.mock('@/components/project/ProjectHeader', () => ({ ProjectHeader: () => null }))
vi.mock('@/components/project/ProjectStatStrip', () => ({ ProjectStatStrip: () => null }))
vi.mock('@/components/project/ProjectOverviewSection', () => ({ ProjectOverviewSection: () => null }))
vi.mock('@/components/project/ProjectSitePlanSection', () => ({ ProjectSitePlanSection: () => null }))
vi.mock('@/components/project/ProjectFactSheet', () => ({ ProjectFactSheet: () => null }))
vi.mock('@/components/project/ProjectDeveloperCard', () => ({ ProjectDeveloperCard: () => null }))
vi.mock('@/components/reviews/ReviewSection', () => ({ ReviewSection: () => null }))

import { ProjectDetail } from '../../src/components/project/ProjectDetail'

beforeEach(() => {
  vi.clearAllMocks()
  mocks.locale.mockResolvedValue('ar')
})

it('queries project listings in the request locale with a bounded limit', async () => {
  const payload = {}
  mocks.search.mockResolvedValue({ docs: [] })
  await ProjectDetail({ project: { id: 42 }, slug: 'project', payload, mapSettings: {} as any })
  expect(mocks.search).toHaveBeenCalledWith(payload, { project: 42, sort: 'newest', limit: 12 }, 'ar')
})

it('does not turn project listing database errors into an empty listing section', async () => {
  mocks.search.mockRejectedValue(new Error('Database unavailable'))
  await expect(ProjectDetail({ project: { id: 42 }, slug: 'project', payload: {}, mapSettings: {} as any })).rejects.toThrow('Database unavailable')
})
