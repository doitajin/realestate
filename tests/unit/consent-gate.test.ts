import { describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => {
    const t = ((key: string) => key) as ((key: string) => string) & { rich: (key: string) => string }
    t.rich = (key: string) => key
    return t
  },
}))

vi.mock('next/link', () => ({
  default: ({ children, ...rest }: { children?: unknown }) => createElement('a', rest, children as never),
}))

import { ConsentFields, emptyConsent } from '../../src/components/consent/ConsentFields'

const render = (error?: string | null) =>
  renderToStaticMarkup(createElement(ConsentFields, { values: emptyConsent, onChange: () => {}, error }))

/** The mandatory privacy checkbox markup. */
const privacyInput = (html: string) => html.match(/<input[^>]*name="privacyAccepted"[^>]*>/)?.[0] ?? ''
const alertTag = (html: string) => html.match(/<p[^>]*role="alert"[^>]*>/)?.[0] ?? ''
const attr = (tag: string, name: string) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1]

describe('ConsentFields — mandatory privacy consent', () => {
  it('is unchecked by default (opt-in, never pre-ticked)', () => {
    expect(emptyConsent.privacyAccepted).toBe(false)
    expect(privacyInput(render())).not.toContain('checked')
  })

  // Regression: the native `required` attribute made the browser's constraint
  // validation run *before* React's onSubmit. On every form that did not set
  // `noValidate` (contact, project enquiry) the submit was blocked and the styled
  // consent error never rendered — only an untranslated browser bubble appeared.
  it('never relies on native constraint validation for the mandatory box', () => {
    const tag = privacyInput(render('Please accept the Privacy Policy to continue.'))
    expect(tag).not.toMatch(/\srequired(=|>|\s)/)
    expect(attr(tag, 'aria-required')).toBe('true')
  })

  it('renders the mandatory error as an accessible inline message', () => {
    const message = 'Please accept the Privacy Policy to continue.'
    const html = render(message)
    const alert = alertTag(html)

    expect(html).toContain(message)
    expect(alert).toContain('field-error')
    expect(attr(privacyInput(html), 'aria-invalid')).toBe('true')
    // The message must be programmatically associated with the control.
    expect(attr(privacyInput(html), 'aria-describedby')).toBe(attr(alert, 'id'))
    expect(attr(alert, 'id')).toBeTruthy()
  })

  it('renders no error state once consent is accepted', () => {
    const html = render(null)
    expect(alertTag(html)).toBe('')
    expect(attr(privacyInput(html), 'aria-invalid')).toBe('false')
    expect(attr(privacyInput(html), 'aria-describedby')).toBeUndefined()
  })
})
