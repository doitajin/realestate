import type { GlobalConfig } from 'payload'
import { validateTheme } from '@/lib/themeValidation'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site Settings',
  access: {
    read: () => true,
    update: ({ req: { user } }) => !!user && (user.role === 'super_admin' || user.role === 'admin'),
  },
  hooks: {
    // Enforce brand guardrails (hex, saturation <=80%, no AI-purple, radius scale).
    beforeChange: [({ data }) => {
      validateTheme(data?.theme)
      return data
    }],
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
      name: 'maps',
      type: 'group',
      label: 'Map Integration',
      admin: {
        description:
          'Select the map engine used on the public site and the admin location picker defaults. OpenStreetMap works without any key; Google / MapLibre require their credentials.',
      },
      fields: [
        {
          name: 'provider',
          type: 'select',
          defaultValue: 'osm',
          required: true,
          label: 'Public Map Provider',
          options: [
            { label: 'OpenStreetMap (Leaflet)', value: 'osm' },
            { label: 'Google Maps', value: 'google' },
            { label: 'MapLibre GL', value: 'maplibre' },
          ],
        },
        {
          name: 'googleMapsApiKey',
          type: 'text',
          label: 'Google Maps API Key',
          admin: {
            condition: (data: any) => data?.maps?.provider === 'google',
            description: 'Required for the Google Maps public provider.',
          },
        },
        {
          name: 'maplibreStyleUrl',
          type: 'text',
          label: 'MapLibre Style URL',
          admin: {
            condition: (data: any) => data?.maps?.provider === 'maplibre',
            description: 'A MapLibre style JSON URL (e.g. a free demo style). Falls back to OSM raster if empty.',
          },
        },
        {
          name: 'defaultCenterLat',
          type: 'number',
          label: 'Default Center Latitude',
          defaultValue: 23.588,
          min: -90,
          max: 90,
        },
        {
          name: 'defaultCenterLng',
          type: 'number',
          label: 'Default Center Longitude',
          defaultValue: 58.405,
          min: -180,
          max: 180,
        },
        {
          name: 'defaultZoom',
          type: 'number',
          label: 'Default Zoom',
          defaultValue: 12,
          min: 0,
          max: 22,
        },
      ],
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
    {
      name: 'theme',
      type: 'group',
      label: 'Frontend Theme',
      admin: {
        description:
          'All public-site colors, radii, and fonts are driven from here. Changes apply without a code deploy. Brand rules (single muted green accent, no AI-purple, 8/12/16px radii) are enforced on save.',
      },
      fields: [
        {
          name: 'primary',
          type: 'text',
          defaultValue: '#146356',
          required: true,
          label: 'Primary (brand accent)',
        },
        {
          name: 'primaryDark',
          type: 'text',
          defaultValue: '#0f4d42',
          label: 'Primary — dark variant (hover/active)',
        },
        {
          name: 'primaryLight',
          type: 'text',
          defaultValue: '#1f8473',
          label: 'Primary — light variant (focus rings)',
        },
        {
          name: 'primaryContent',
          type: 'text',
          defaultValue: '#ffffff',
          label: 'Text on primary',
        },
        { name: 'base100', type: 'text', defaultValue: '#ffffff', label: 'Surface (base 100)' },
        { name: 'base200', type: 'text', defaultValue: '#f5f7f7', label: 'Subtle surface (base 200)' },
        { name: 'base300', type: 'text', defaultValue: '#e7ecec', label: 'Border / divider (base 300)' },
        { name: 'baseContent', type: 'text', defaultValue: '#1b2227', label: 'Body text (base content)' },
        { name: 'success', type: 'text', defaultValue: '#12815a', label: 'Success' },
        { name: 'warning', type: 'text', defaultValue: '#b45309', label: 'Warning' },
        { name: 'error', type: 'text', defaultValue: '#b42318', label: 'Error' },
        { name: 'info', type: 'text', defaultValue: '#1f6feb', label: 'Info' },
        {
          name: 'radiusField',
          type: 'text',
          defaultValue: '0.5rem',
          label: 'Field radius (8px)',
        },
        {
          name: 'radiusCard',
          type: 'text',
          defaultValue: '0.75rem',
          label: 'Card radius (12px)',
        },
        {
          name: 'fontDisplay',
          type: 'text',
          defaultValue: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
          label: 'Display font stack',
        },
        {
          name: 'fontBody',
          type: 'text',
          defaultValue: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
          label: 'Body font stack',
        },
      ],
    },
  ],
}
