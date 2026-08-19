import type { GlobalConfig } from 'payload'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site Settings',
  access: {
    read: () => true,
    update: ({ req: { user } }) => !!user && (user.role === 'super_admin' || user.role === 'admin'),
  },
  fields: [
    {
      name: 'companyName',
      type: 'text',
      defaultValue: 'Real Estate',
      required: true,
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'favicon',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'defaultLanguage',
      type: 'select',
      options: [
        { label: 'English', value: 'en' },
        { label: 'Arabic', value: 'ar' },
      ],
      defaultValue: 'en',
    },
    {
      name: 'phone',
      type: 'text',
    },
    {
      name: 'whatsapp',
      type: 'text',
    },
    {
      name: 'email',
      type: 'email',
    },
    {
      name: 'address',
      type: 'text',
    },
    {
      name: 'socialLinks',
      type: 'array',
      fields: [
        { name: 'platform', type: 'text' },
        { name: 'url', type: 'text' },
      ],
    },
    {
      name: 'maintenanceMode',
      type: 'checkbox',
      defaultValue: false,
      label: 'Maintenance Mode',
      admin: {
        description: 'When enabled, the public site shows a maintenance page and non-admin access is blocked.',
      },
    },
    {
      name: 'maintenanceMessage',
      type: 'textarea',
      admin: {
        condition: (data) => data?.maintenanceMode === true,
      },
    },
    {
      name: 'currency',
      type: 'group',
      label: 'Currency Settings',
      admin: {
        description:
          'Global platform currency. Property prices are stored as numeric values and rendered using this configuration (spec §17). Changing this affects all displayed prices.',
      },
      fields: [
        {
          name: 'defaultCurrencyCode',
          type: 'text',
          defaultValue: 'OMR',
          required: true,
        },
        {
          name: 'defaultCurrencyName',
          type: 'text',
          defaultValue: 'Omani Rial',
        },
        {
          name: 'defaultCurrencySymbol',
          type: 'text',
          defaultValue: 'ر.ع.',
        },
        {
          name: 'currencyPosition',
          type: 'select',
          options: [
            { label: 'Before', value: 'before' },
            { label: 'After', value: 'after' },
          ],
          defaultValue: 'before',
        },
        {
          name: 'currencyDecimalPlaces',
          type: 'number',
          defaultValue: 3,
          min: 0,
          max: 6,
        },
        {
          name: 'currencyThousandSeparator',
          type: 'text',
          defaultValue: ',',
        },
        {
          name: 'currencyDecimalSeparator',
          type: 'text',
          defaultValue: '.',
        },
      ],
    },
  ],
}
