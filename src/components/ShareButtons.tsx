'use client'

import { useState } from 'react'
import {
  FaWhatsapp,
  FaFacebookF,
  FaXTwitter,
  FaEnvelope,
  FaLink,
} from 'react-icons/fa6'
import { useTranslations } from 'next-intl'

export const ShareButtons = ({ url, title }: { url: string; title: string }) => {
  const t = useTranslations('forms')
  const [copied, setCopied] = useState(false)

  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  const items = [
    {
      key: 'whatsapp',
      label: t('shareOn', { network: 'WhatsApp' }),
      href: `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`,
    },
    {
      key: 'facebook',
      label: t('shareOn', { network: 'Facebook' }),
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      key: 'x',
      label: t('shareOn', { network: 'X' }),
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    },
    {
      key: 'email',
      label: t('shareEmail'),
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
    <div className="flex flex-wrap items-center gap-2" aria-label={t('shareTitle')}>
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
        aria-label={copied ? t('shareCopied') : t('shareCopy')}
        title={copied ? t('shareCopied') : t('shareCopy')}
      >
        <FaLink />
      </button>
    </div>
  )
}