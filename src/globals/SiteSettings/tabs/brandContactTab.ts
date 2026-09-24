import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'
import { imageOnlyFilterOptions, validateImageOnly } from '@/lib/uploadConstraints'

export const brandContactTab: Tab = {
  label: labels['site-settings'].tabs['brand-contact'],
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'companyName',
          type: 'text',
          defaultValue: 'Real Estate',
          required: true,
          admin: { width: '50%' },
          label: labels['site-settings'].fields['companyName'],
        },
        {
          name: 'defaultLanguage',
          type: 'select',
          options: [
            { label: labels['site-settings'].options['defaultLanguage']['0'], value: 'en' },
            { label: labels['site-settings'].options['defaultLanguage']['1'], value: 'ar' },
          ],
          defaultValue: 'en',
          admin: { width: '50%' },
          label: labels['site-settings'].fields['defaultLanguage'],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'logo',
          type: 'upload',
          relationTo: 'media',
          filterOptions: imageOnlyFilterOptions,
          validate: validateImageOnly,
          admin: {
            width: '50%',
            description: labels['site-settings'].descriptions['logo'],
          },
          label: labels['site-settings'].fields['logo'],
        },
        {
          name: 'favicon',
          type: 'upload',
          relationTo: 'media',
          filterOptions: imageOnlyFilterOptions,
          validate: validateImageOnly,
          admin: {
            width: '50%',
            description: labels['site-settings'].descriptions['favicon'],
          },
          label: labels['site-settings'].fields['favicon'],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'logoLight',
          type: 'upload',
          relationTo: 'media',
          filterOptions: imageOnlyFilterOptions,
          validate: validateImageOnly,
          admin: {
            width: '50%',
            description:
              labels['site-settings'].descriptions[
                'logoLight.logo-shown-in-light-mode-empty-falls-bac'
              ],
          },
          label: labels['site-settings'].fields['logoLight'],
        },
        {
          name: 'logoDark',
          type: 'upload',
          relationTo: 'media',
          filterOptions: imageOnlyFilterOptions,
          validate: validateImageOnly,
          admin: {
            width: '50%',
            description:
              labels['site-settings'].descriptions[
                'logoDark.logo-shown-in-dark-mode-empty-falls-back'
              ],
          },
          label: labels['site-settings'].fields['logoDark'],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'pwaIcon',
          type: 'upload',
          relationTo: 'media',
          filterOptions: imageOnlyFilterOptions,
          validate: validateImageOnly,
          admin: {
            width: '50%',
            description:
              labels['site-settings'].descriptions[
                'pwaIcon.logo-used-as-the-installable-app-icon-au'
              ],
          },
          label: labels['site-settings'].fields['pwaIcon'],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'phone',
          type: 'text',
          admin: { width: '50%' },
          label: labels['site-settings'].fields['phone'],
        },
        {
          name: 'whatsapp',
          type: 'text',
          admin: { width: '50%' },
          label: labels['site-settings'].fields['whatsapp'],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'email',
          type: 'email',
          admin: { width: '50%' },
          label: labels['site-settings'].fields['email'],
        },
        {
          name: 'address',
          type: 'text',
          localized: true,
          admin: { width: '50%' },
          label: labels['site-settings'].fields['address'],
        },
      ],
    },
    {
      name: 'socialLinks',
      type: 'array',
      label: labels['site-settings'].fields['socialLinks'],
      fields: [
        {
          name: 'platform',
          type: 'text',
          label: labels['site-settings'].fields['socialLinks.platform'],
        },
        {
          name: 'url',
          type: 'text',
          label: labels['site-settings'].fields['socialLinks.url'],
        },
        {
          name: 'icon',
          type: 'text',
          label: labels['site-settings'].fields['socialLinks.icon'],
          admin: {
            description: labels['site-settings'].descriptions['socialLinks.icon'],
            components: {
              Field: '@/components/admin/IconPicker#IconPicker',
            },
          },
        },
      ],
    },
  ],
}
