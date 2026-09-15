import type { GlobalConfig } from 'payload'
import { collections as labels } from '@/i18n'
import { imageOnlyFilterOptions, validateImageOnly } from '@/lib/uploadConstraints'

/**
 * Admin copy comes from the catalogue, never from an inline `{ en, ar }` literal.
 *
 * Inline literals look harmless but bypass the single source of truth: the
 * catalogue cannot see them, `applyCatalogLabels()` in `payload.config.ts` only
 * patches *plain-string* labels so it skips them, and `verify-collection-labels.ts`
 * only inspects `labels['<slug>'].…` accessors so it never checks them. The result
 * is two copies of the same string that drift silently — this file had three
 * Arabic values that disagreed with the catalogue before they were reconciled.
 */
export const SeoSettings: GlobalConfig = {
  slug: 'seo-settings',
  label: labels['seo-settings'].labels.singular,
  admin: {
    group: labels['seo-settings'].group,
  },
  access: {
    read: () => true,
    update: ({ req: { user } }) => !!user && (user.role === 'admin' || user.role === 'super_admin'),
  },
  fields: [
    {
      name: 'defaultTitle',
      type: 'text',
      localized: true,
      label: labels['seo-settings'].fields['defaultTitle'],
    },
    {
      name: 'defaultDescription',
      type: 'textarea',
      localized: true,
      label: labels['seo-settings'].fields['defaultDescription'],
    },
    {
      name: 'defaultOGImage',
      type: 'upload',
      relationTo: 'media',
      filterOptions: imageOnlyFilterOptions,
      validate: validateImageOnly,
      admin: {
        description: labels['seo-settings'].descriptions['defaultOGImage'],
      },
      label: labels['seo-settings'].fields['defaultOGImage'],
    },
    {
      name: 'robots',
      type: 'text',
      defaultValue: 'index, follow',
      label: labels['seo-settings'].fields['robots'],
    },
  ],
}
