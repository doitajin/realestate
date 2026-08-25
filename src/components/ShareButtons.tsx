'use client'

import { useState } from 'react'
import {
  FaWhatsapp,
  FaFacebookF,
  FaXTwitter,
  FaEnvelope,
  FaLink,
} from 'react-icons/fa6'

const SHARE_TEXT = 'Check out this property on RealEstate Oman'

export const ShareButtons = ({ url, title }: { url: string; title: string }) => {
  const [copied, setCopied] = useState(false)

  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title || SHARE_TEXT)

  const items = [
    {
      key: 'whatsapp',
      label: 'Share on WhatsApp',
      href: `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`,
    },
    {
      key: 'facebook',
      label: 'Share on Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      key: 'x',
      label: 'Share on X',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    },
    {
      key: 'email',
      label: 'Share by Email',
      href: `mailto:?subject=${encodedTitle}&body=${encodedUrl}`,
    },
  ]

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Share this property">
      {items.map((item) => {
        const Icon =
          item.key === 'whatsapp'
            ? FaWhatsapp
            : item.key === 'facebook'
              ? FaFacebookF
              : item.key === 'x'
                ? FaXTwitter
                : FaEnvelope
        return (
          <a
            key={item.key}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost btn-circle btn-sm"
            aria-label={item.label}
            title={item.label}
          >
            <Icon />
          </a>
        )
      })}
      <button
        type="button"
        className={`btn btn-ghost btn-circle btn-sm ${copied ? 'text-success' : ''}`}
        onClick={copy}
        aria-label={copied ? 'Link copied' : 'Copy link'}
        title={copied ? 'Link copied!' : 'Copy link'}
      >
        <FaLink />
      </button>
    </div>
  )
}
