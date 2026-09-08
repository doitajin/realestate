'use client'

import { useId, useState } from 'react'

/**
 * Footer link column.
 * Collapsed behind a toggle button below `md`; always expanded from `md` up
 * (see `.site-footer__body` in globals.css — the CSS is unlayered so it wins
 * over daisyUI/Tailwind utilities).
 */
export function FooterSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const id = useId()

  return (
    <section className="site-footer__section">
      <button
        type="button"
        className="site-footer__head"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="site-footer__head-text">{title}</span>
        <svg
          className="site-footer__chev"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div id={id} className="site-footer__body" data-open={open ? 'true' : 'false'}>
        <ul className="site-footer__list">{children}</ul>
      </div>
    </section>
  )
}

export default FooterSection
