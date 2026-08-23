import { buildPageMetadata } from '@/lib/siteSettings'

export const metadata = await buildPageMetadata({
  title: 'Privacy Policy',
})

export default function PrivacyPage() {
  return (
    <div className="static-page">
      <h1>Privacy Policy</h1>
      <p className="muted">Last updated: August 2026</p>

      <h2>What we collect</h2>
      <p>
        We collect information you provide when you register, submit an enquiry or request a viewing,
        such as your name, email address and phone number.
      </p>

      <h2>How we use it</h2>
      <p>
        We use your details to respond to enquiries, schedule viewings, and keep you informed about
        properties you have expressed interest in. We do not sell your personal data.
      </p>

      <h2>Cookies</h2>
      <p>
        We use cookies for authentication and to keep you signed in. You can clear cookies in your
        browser at any time.
      </p>

      <h2>Data retention</h2>
      <p>
        We keep personal information only as long as needed for the purposes above or as required by
        law.
      </p>

      <h2>Contact</h2>
      <p>Questions about this policy can be sent through our contact page.</p>
    </div>
  )
}