import { buildPageMetadata } from '@/lib/siteSettings'

export const metadata = await buildPageMetadata({
  title: 'Privacy Policy',
})

const sections = [
  {
    title: 'What we collect',
    body: 'We collect information you provide when you register, submit an enquiry or request a viewing, such as your name, email address and phone number.',
  },
  {
    title: 'How we use it',
    body: 'We use your details to respond to enquiries, schedule viewings, and keep you informed about properties you have expressed interest in. We do not sell your personal data.',
  },
  {
    title: 'Cookies',
    body: 'We use cookies for authentication and to keep you signed in. You can clear cookies in your browser at any time.',
  },
  {
    title: 'Data retention',
    body: 'We keep personal information only as long as needed for the purposes above or as required by law.',
  },
  {
    title: 'Contact',
    body: 'Questions about this policy can be sent through our contact page.',
  },
]

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <header className="space-y-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Privacy Policy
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
