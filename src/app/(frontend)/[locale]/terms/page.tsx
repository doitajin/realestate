import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/siteSettings'
import { ContentPage } from '@/components/ContentPage'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Terms of Service',
  })
}

const sections = [
  {
    title: 'About this portal',
    body: 'This website is a listing portal operated by a single real estate company in Oman. Listings are published after an internal review.',
  },
  {
    title: 'Accuracy',
    body: 'We make every effort to keep listing information accurate, but prices, availability and details may change. Always confirm details with our team before making decisions.',
  },
  {
    title: 'Enquiries and viewings',
    body: 'Submitting an enquiry or booking a viewing does not create a binding agreement. All transactions are handled separately and in writing.',
  },
  {
    title: 'Use of the site',
    body: 'You agree not to misuse the site, scrape content at scale, or attempt to access accounts or data that are not yours.',
  },
  {
    title: 'Liability',
    body: 'We are not liable for decisions made based on listing information alone. Always verify the details with our agents.',
  },
]

export default function TermsPage() {
  return <ContentPage title="Terms of Service" badge="Last updated: August 2026" sections={sections} />
}
