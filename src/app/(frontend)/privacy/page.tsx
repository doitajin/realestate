import type { Metadata } from 'next'
import { buildPageMetadata } from '@/lib/siteSettings'
import { ContentPage } from '@/components/ContentPage'

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: 'Privacy Policy',
  })
}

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
  return <ContentPage title="Privacy Policy" badge="Last updated: August 2026" sections={sections} />
}
