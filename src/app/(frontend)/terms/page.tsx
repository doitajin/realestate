import { buildPageMetadata } from '@/lib/siteSettings'

export const metadata = await buildPageMetadata({
  title: 'Terms of Service',
})

export default function TermsPage() {
  return (
    <div className="static-page">
      <h1>Terms of Service</h1>
      <p className="muted">Last updated: August 2026</p>

      <h2>About this portal</h2>
      <p>
        This website is a listing portal operated by a single real estate company in Oman. Listings
        are published after an internal review.
      </p>

      <h2>Accuracy</h2>
      <p>
        We make every effort to keep listing information accurate, but prices, availability and
        details may change. Always confirm details with our team before making decisions.
      </p>

      <h2>Enquiries and viewings</h2>
      <p>
        Submitting an enquiry or booking a viewing does not create a binding agreement. All
        transactions are handled separately and in writing.
      </p>

      <h2>Use of the site</h2>
      <p>
        You agree not to misuse the site, scrape content at scale, or attempt to access accounts or
        data that are not yours.
      </p>

      <h2>Liability</h2>
      <p>
        We are not liable for decisions made based on listing information alone. Always verify the
        details with our agents.
      </p>
    </div>
  )
}