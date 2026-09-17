import { describe, expect, it } from 'vitest'
import { toPublicAgent, toPublicMedia, toPublicProperty } from '@/lib/publicDto'

const baseProperty = {
  id: 1,
  slug: 'villa-al-mouj',
  title: { en: 'Villa Al Mouj', ar: 'فيلا الموج' },
  description: { en: 'A fine villa', ar: 'فيلا جميلة' },
  purpose: 'sale',
  price: 250000,
  currency: 'OMR',
  status: 'published',
  featured: true,
  internalNotes: 'OWNER IS MOTIVATED — internal only',
  commissionAmount: 5000,
  assignedAgent: { id: 9, name: 'Agent', email: 'agent@example.com' },
  // Populated user relation must never leak through the DTO.
  createdBy: { id: 3, email: 'admin@example.com', password: 'hash' },
  location: { id: 4, name: { en: 'Al Mouj', ar: 'الموج' }, slug: 'al-mouj', internalCode: 'X1' },
  propertyType: { id: 5, name: { en: 'Villa' }, slug: 'villa' },
  propertyMedia: [
    {
      id: 11,
      isPrimary: true,
      sortOrder: 0,
      altText: 'front',
      caption: 'Front view',
      media: { id: 21, url: '/media/a.jpg', alt: 'a', adminNotes: 'x' },
    },
  ],
  propertyDocuments: [
    { id: 31, accessLevel: 'public', documentType: { id: 41, name: { en: 'Title' } }, file: { id: 51, url: '/media/t.pdf' } },
    { id: 32, accessLevel: 'agent', documentType: { id: 42, name: { en: 'Contract' } }, file: { id: 52, url: '/media/c.pdf' } },
  ],
  ratingSummary: { average: 4.5, count: 2, value: 5, location: 4, condition: 5, accuracy: 4, distribution: { '4': 1, '5': 1 } },
  meta: { title: { en: 'SEO title' }, description: { en: 'SEO desc' }, image: { id: 61, url: '/media/seo.jpg' } },
}

describe('toPublicProperty', () => {
  it('exposes public scalar and localized fields', () => {
    const dto = toPublicProperty(baseProperty, undefined)
    expect(dto.slug).toBe('villa-al-mouj')
    expect(dto.price).toBe(250000)
    expect(dto.title).toEqual({ en: 'Villa Al Mouj', ar: 'فيلا الموج' })
  })

  it('never leaks admin-only fields regardless of viewer role', () => {
    for (const role of [undefined, 'customer', 'agent', 'admin', 'super_admin']) {
      const dto = toPublicProperty(baseProperty, role) as Record<string, unknown>
      expect(dto).not.toHaveProperty('internalNotes')
      expect(dto).not.toHaveProperty('commissionAmount')
      expect(dto).not.toHaveProperty('createdBy')
    }
  })

  it('reduces relations to a whitelist (id/name/slug/icon)', () => {
    const dto = toPublicProperty(baseProperty, undefined)
    expect(dto.location).toEqual({ id: 4, name: { en: 'Al Mouj', ar: 'الموج' }, slug: 'al-mouj' })
    expect(dto.propertyType).toEqual({ id: 5, name: { en: 'Villa' }, slug: 'villa' })
  })

  it('filters property documents by the viewer rank (anonymous sees public only)', () => {
    const anon = toPublicProperty(baseProperty, undefined) as any
    expect(anon.propertyDocuments.map((d: any) => d.id)).toEqual([31])
  })

  it('shows higher-tier documents to staff but still strips file internals', () => {
    const staff = toPublicProperty(baseProperty, 'admin') as any
    expect(staff.propertyDocuments.map((d: any) => d.id)).toEqual([31, 32])
    expect(staff.propertyDocuments[0].file).toEqual(
      expect.objectContaining({ id: 51, url: '/media/t.pdf' }),
    )
  })

  it('keeps the rating summary public fields including distribution', () => {
    const dto = toPublicProperty(baseProperty, undefined) as any
    expect(dto.ratingSummary).toMatchObject({ average: 4.5, count: 2 })
    expect(dto.ratingSummary.distribution['5']).toBe(1)
  })
})

describe('toPublicMedia', () => {
  it('copies only whitelisted media fields plus known sizes', () => {
    const media = {
      id: 1,
      url: '/media/x.jpg',
      alt: 'x',
      filename: 'secret-name.jpg',
      storageBucket: 'private',
      sizes: { large: { url: '/media/xl.jpg', width: 1600, height: 900, mimeType: 'image/jpeg' } },
    }
    const dto = toPublicMedia(media) as any
    expect(dto).toMatchObject({ id: 1, url: '/media/x.jpg' })
    expect(dto).not.toHaveProperty('filename')
    expect(dto).not.toHaveProperty('storageBucket')
    expect(dto.sizes.large).toEqual({ url: '/media/xl.jpg', width: 1600, height: 900, mimeType: 'image/jpeg' })
  })

  it('returns null for missing media', () => {
    expect(toPublicMedia(null)).toBeNull()
    expect(toPublicMedia(undefined)).toBeNull()
  })
})

describe('toPublicAgent', () => {
  it('exposes contact/licence fields but not internal ones', () => {
    const agent = {
      name: 'Salim',
      phone: '+96890001111',
      licenseNumber: 'LIC-1',
      licenseExpiryDate: '2027-01-01T00:00:00.000Z',
      commissionRate: 2.5,
      internalRating: 3,
      user: { id: 9, email: 'x@example.com' },
      photo: { id: 2, url: '/media/p.jpg' },
    }
    const dto = toPublicAgent(agent) as any
    expect(dto).toMatchObject({ name: 'Salim', phone: '+96890001111', licenseNumber: 'LIC-1' })
    expect(dto).not.toHaveProperty('commissionRate')
    expect(dto).not.toHaveProperty('internalRating')
    expect(dto).not.toHaveProperty('user')
    expect(dto.avatar).toMatchObject({ id: 2, url: '/media/p.jpg' })
  })

  it('returns null for a missing agent profile', () => {
    expect(toPublicAgent(null)).toBeNull()
  })
})
