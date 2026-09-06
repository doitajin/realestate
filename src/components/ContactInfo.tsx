import React from 'react'
import { Icon } from '@/components/Icon'

function PhoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  )
}

function WhatsAppIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21l1.65-4.5A8 8 0 1 1 12 20a7.9 7.9 0 0 1-3.9-1l-4.5 1.5Z" />
      <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5.5 0 1-.5 1-1a1 1 0 0 0-1-1h-1a4 4 0 0 1-3-3V9a1 1 0 0 0-1-1 1 1 0 0 0-1 1.5Z" />
    </svg>
  )
}

function LocationIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

export type ContactDetail = {
  icon: 'phone' | 'mail' | 'whatsapp' | 'location'
  title: string
  value?: string
  href?: string
  external?: boolean
}

const ICONS = {
  phone: <PhoneIcon />,
  mail: <MailIcon />,
  whatsapp: <WhatsAppIcon />,
  location: <LocationIcon />,
}

export function ContactInfo({
  details,
  socialLinks,
}: {
  details: ContactDetail[]
  socialLinks: { platform: string; url: string; icon?: string | null }[]
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        {details.map((d) => (
          <div key={d.title} className="card bg-base-100 shadow-sm ring-1 ring-base-300/60">
            <div className="card-body gap-2">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                {ICONS[d.icon]}
              </span>
              <h3 className="card-title text-base">{d.title}</h3>
              {d.href ? (
                <a
                  href={d.href}
                  target={d.external ? '_blank' : undefined}
                  rel={d.external ? 'noopener noreferrer' : undefined}
                  className="link link-hover text-base-content/80"
                >
                  {d.value}
                </a>
              ) : (
                <p className="text-base-content/80">{d.value}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {socialLinks.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold">Follow us</h2>
          <div className="flex flex-wrap gap-2">
            {socialLinks.map((s, i) => (
              <a
                key={i}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm gap-1.5"
                aria-label={s.platform}
              >
                {s.icon ? <Icon name={s.icon} /> : null}
                {s.platform}
              </a>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
