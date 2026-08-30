import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/primitives/Breadcrumbs'
import { PageHeader } from '@/components/primitives/PageHeader'
import { BecomeAgentForm } from '@/components/BecomeAgentForm'
import { buildPageMetadata } from '@/lib/siteSettings'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Become an Agent',
    description: 'Expand your portfolio, connect with qualified buyers and investors, and showcase luxury listings across Oman.',
  })
}

export default function BecomeAnAgentPage() {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6 md:py-12">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Agents', href: '/agents' },
          { label: 'Become an Agent' },
        ]}
      />

      <PageHeader
        eyebrow="Professional Partnership"
        title="Join Our Advisory Network"
        description="Expand your portfolio, connect with qualified buyers and investors, and showcase luxury listings across Oman."
      />

      <BecomeAgentForm />
    </article>
  )
}
