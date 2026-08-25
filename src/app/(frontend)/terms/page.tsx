import { buildPageMetadata } from '@/lib/siteSettings'

export const metadata = await buildPageMetadata({
  title: 'Terms of Service',
})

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
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <header className="space-y-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Terms of Service
        </h1>
        <span className="badge badge-soft">Last updated: August 2026</span>
      </header>

      <div className="mt-8 space-y-8">
        {sections.map((section) => (
          <section key={section.title} className="space-y-2">
            <h2 className="font-display text-xl font-semibold">{section.title}</h2>
            <p className="leading-relaxed text-base-content/75">{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  )
}
