import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'

export const mapTab: Tab = {
  label: labels['site-settings'].tabs['map'],
  fields: [
    {
      name: 'maps',
      type: 'group',
      label: labels['site-settings'].fields['maps'],
      admin: {
        description:
          labels['site-settings'].descriptions[
            'maps.select-the-map-engine-used-on-the-public'
          ],
      },
      fields: [
        {
          name: 'provider',
          type: 'select',
          defaultValue: 'osm',
          required: true,
          label: labels['site-settings'].fields['maps.provider'],
          options: [
            {
              label: labels['site-settings'].options['maps.provider']['0'],
              value: 'osm',
            },
            {
              label: labels['site-settings'].options['maps.provider']['1'],
              value: 'google',
            },
            {
              label: labels['site-settings'].options['maps.provider']['2'],
              value: 'maplibre',
            },
          ],
        },
        {
          name: 'googleMapsApiKey',
          type: 'text',
          label: labels['site-settings'].fields['maps.googleMapsApiKey'],
          admin: {
            condition: (data: any) => data?.maps?.provider === 'google',
            description:
              labels['site-settings'].descriptions[
                'maps.googleMapsApiKey.required-for-the-google-maps-public-prov'
              ],
          },
        },
        {
          name: 'maplibreStyleUrl',
          type: 'text',
          label: labels['site-settings'].fields['maps.maplibreStyleUrl'],
          admin: {
            condition: (data: any) => data?.maps?.provider === 'maplibre',
            description:
              labels['site-settings'].descriptions[
                'maps.maplibreStyleUrl.a-maplibre-style-json-url-e-g-a-free-dem'
              ],
          },
        },
        {
          name: 'defaultCenterLat',
          type: 'number',
          label: labels['site-settings'].fields['maps.defaultCenterLat'],
          defaultValue: 23.588,
          min: -90,
          max: 90,
        },
        {
          name: 'defaultCenterLng',
          type: 'number',
          label: labels['site-settings'].fields['maps.defaultCenterLng'],
          defaultValue: 58.405,
          min: -180,
          max: 180,
        },
        {
          name: 'defaultZoom',
          type: 'number',
          label: labels['site-settings'].fields['maps.defaultZoom'],
          defaultValue: 12,
          min: 0,
          max: 22,
        },
      ],
    },
  ],
}
