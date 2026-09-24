import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'
import { imageOnlyFilterOptions, validateImageOnly } from '@/lib/uploadConstraints'
import { validateUniquePageSeoKeys } from '@/lib/pageSeoValidation'

export const pageSeoTab: Tab = {
  label: labels['site-settings'].tabs['page-seo'],
  fields: [
    {
      name: 'pageSeo',
      type: 'array',
      label: labels['site-settings'].fields['page-seo.section'],
      admin: {
        description: labels['site-settings'].descriptions['pageSeo'],
      },
      fields: [
        {
          name: 'key',
          type: 'select',
          label: labels['site-settings'].fields['page-seo.key'],
          required: true,
          options: [
            { label: 'Home', value: 'home' },
            { label: 'About', value: 'about' },
            { label: 'Agents', value: 'agents' },
            { label: 'Become an Agent', value: 'become-agent' },
            { label: 'Contact', value: 'contact' },
            { label: 'Developers', value: 'developers' },
            { label: 'Favorites', value: 'favorites' },
            { label: 'Locations', value: 'locations' },
            { label: 'Privacy Policy', value: 'privacy' },
            { label: 'Projects', value: 'projects' },
            { label: 'Properties', value: 'properties' },
            { label: 'Property Search', value: 'properties-search' },
            { label: 'Terms of Service', value: 'terms' },
          ],
        },
        {
          name: 'title',
          type: 'text',
          localized: true,
          label: labels['site-settings'].fields['page-seo.title'],
        },
        {
          name: 'description',
          type: 'textarea',
          localized: true,
          label: labels['site-settings'].fields['page-seo.description'],
        },
        {
          name: 'ogImage',
          type: 'upload',
          relationTo: 'media',
          filterOptions: imageOnlyFilterOptions,
          validate: validateImageOnly,
          admin: {
            description: labels['site-settings'].descriptions['pageSeo.ogImage'],
          },
          label: labels['site-settings'].fields['page-seo.ogImage'],
        },
      ],
      validate: validateUniquePageSeoKeys,
    },
  ],
}
