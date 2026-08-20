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
      type: 'tabs',
      tabs: [
        {
          label: 'Brand & Contact',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'companyName', type: 'text', defaultValue: 'Real Estate', required: true, admin: { width: '50%' } },
                { name: 'defaultLanguage', type: 'select',
                  options: [
                    { label: 'English', value: 'en' },
                    { label: 'Arabic', value: 'ar' },
                  ],
                  defaultValue: 'en',
                  admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'logo', type: 'upload', relationTo: 'media', admin: { width: '50%' } },
                { name: 'favicon', type: 'upload', relationTo: 'media', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'phone', type: 'text', admin: { width: '50%' } },
                { name: 'whatsapp', type: 'text', admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'email', type: 'email', admin: { width: '50%' } },
                { name: 'address', type: 'text', admin: { width: '50%' } },
              ],
            },
            { name: 'socialLinks', type: 'array',
              fields: [
                { name: 'platform', type: 'text' },
                { name: 'url', type: 'text' },
              ] },
          ],
        },
        {
          label: 'Maintenance',
          fields: [
            { name: 'maintenanceMode', type: 'checkbox', defaultValue: false, label: 'Maintenance Mode',
              admin: {
                description: 'When enabled, the public site shows a maintenance page and non-admin access is blocked.',
              } },
            { name: 'maintenanceMessage', type: 'textarea',
              admin: {
                condition: (data) => data?.maintenanceMode === true,
              } },
          ],
        },
        {
          label: 'Map',
          fields: [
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
          ],
        },
        {
          label: 'Currency',
          fields: [
            {
              name: 'currency',
              type: 'group',
              label: 'Currency Settings',
              admin: {
                description:
                  'Global platform currency. Property prices are stored as numeric values and rendered using this configuration (spec §17). Changing this affects all displayed prices.',
              },
              fields: [
                { name: 'defaultCurrencyCode', type: 'text', defaultValue: 'OMR', required: true },
                { name: 'defaultCurrencyName', type: 'text', defaultValue: 'Omani Rial' },
                { name: 'defaultCurrencySymbol', type: 'text', defaultValue: 'ر.ع.' },
                {
                  name: 'currencyPosition',
                  type: 'select',
                  options: [
                    { label: 'Before', value: 'before' },
                    { label: 'After', value: 'after' },
                  ],
                  defaultValue: 'before',
                },
                { name: 'currencyDecimalPlaces', type: 'number', defaultValue: 3, min: 0, max: 6 },
                { name: 'currencyThousandSeparator', type: 'text', defaultValue: ',' },
                { name: 'currencyDecimalSeparator', type: 'text', defaultValue: '.' },
              ],
            },
          ],
        },
        {
          label: 'Theme',
          fields: [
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
                  type: 'row',
                  fields: [
                    { name: 'primary', type: 'text', defaultValue: '#146356', required: true, label: 'Primary (brand accent)', admin: { width: '50%' } },
                    { name: 'primaryDark', type: 'text', defaultValue: '#0f4d42', label: 'Primary — dark variant (hover/active)', admin: { width: '50%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'primaryLight', type: 'text', defaultValue: '#1f8473', label: 'Primary — light variant (focus rings)', admin: { width: '50%' } },
                    { name: 'primaryContent', type: 'text', defaultValue: '#ffffff', label: 'Text on primary', admin: { width: '50%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'base100', type: 'text', defaultValue: '#ffffff', label: 'Surface (base 100)', admin: { width: '50%' } },
                    { name: 'base200', type: 'text', defaultValue: '#f5f7f7', label: 'Subtle surface (base 200)', admin: { width: '50%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'base300', type: 'text', defaultValue: '#e7ecec', label: 'Border / divider (base 300)', admin: { width: '50%' } },
                    { name: 'baseContent', type: 'text', defaultValue: '#1b2227', label: 'Body text (base content)', admin: { width: '50%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'success', type: 'text', defaultValue: '#12815a', label: 'Success', admin: { width: '50%' } },
                    { name: 'warning', type: 'text', defaultValue: '#b45309', label: 'Warning', admin: { width: '50%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'error', type: 'text', defaultValue: '#b42318', label: 'Error', admin: { width: '50%' } },
                    { name: 'info', type: 'text', defaultValue: '#1f6feb', label: 'Info', admin: { width: '50%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'radiusField', type: 'text', defaultValue: '0.5rem', label: 'Field radius (8px)', admin: { width: '50%' } },
                    { name: 'radiusCard', type: 'text', defaultValue: '0.75rem', label: 'Card radius (12px)', admin: { width: '50%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'fontDisplay', type: 'text', defaultValue: "'Google Sans', ui-sans-serif, system-ui, sans-serif", label: 'Display font stack', admin: { width: '50%' } },
                    { name: 'fontBody', type: 'text', defaultValue: "'Noto Sans', ui-sans-serif, system-ui, sans-serif", label: 'Body font stack', admin: { width: '50%' } },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
