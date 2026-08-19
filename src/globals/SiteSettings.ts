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
  ],
}
