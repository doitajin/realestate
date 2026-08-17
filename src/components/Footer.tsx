import React from 'react'
import Link from 'next/link'
import { getPayload } from 'payload'
import config from '@/payload.config'

export const Footer = async () => {
  const payload = await getPayload({ config: await config })
  const settings = (await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)) as any
  const company = settings?.companyName ?? 'Real Estate'
  const phone = settings?.phone
  const email = settings?.email
  const address = settings?.address

  return (
    <footer className="site-footer">
      <div className="container site-footer-grid">
        <div>
          <p className="footer-brand">
            RealEstate<span>.om</span>
          </p>
          <p className="muted">{company} — verified properties across Oman.</p>
        </div>

        <div>
          <h4>Properties</h4>
          <ul className="footer-links">
            <li>
              <Link href="/properties">All properties</Link>
            </li>
            <li>
              <Link href="/properties?purpose=rent">For rent</Link>
            </li>
            <li>
              <Link href="/projects">Projects</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4>Explore</h4>
          <ul className="footer-links">
            <li>
              <Link href="/locations">Locations</Link>
            </li>
            <li>
              <Link href="/developers">Developers</Link>
            </li>
            <li>
              <Link href="/agents">Agents</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4>Company</h4>
          <ul className="footer-links">
            <li>
              <Link href="/about">About</Link>
            </li>
            <li>
              <Link href="/contact">Contact</Link>
            </li>
            <li>
              <Link href="/privacy">Privacy</Link>
            </li>
            <li>
              <Link href="/terms">Terms</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4>Contact</h4>
          <ul className="footer-links">
            {phone && (
              <li>
                <a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a>
              </li>
            )}
            {email && (
              <li>
                <a href={`mailto:${email}`}>{email}</a>
              </li>
            )}
            {address && <li className="muted">{address}</li>}
          </ul>
        </div>
      </div>
      <div className="container footer-bottom">
        <p className="muted">
          &copy; {new Date().getFullYear()} {company}. All rights reserved.
        </p>
      </div>
    </footer>
  )
}