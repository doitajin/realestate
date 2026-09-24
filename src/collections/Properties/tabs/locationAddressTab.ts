import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'

export const locationAddressTab: Tab = {
  label: labels['properties'].tabs.locationAddress,
  fields: [
    {
      name: 'location',
      type: 'relationship',
      label: labels['properties'].fields['location'],
      relationTo: 'locations',
      required: true,
      index: true,
      admin: {
        description: labels['properties'].descriptions['location'],
      },
    },
    {
      type: 'collapsible',
      label: labels['properties'].tabs.fullAddressDetails,
      admin: { initCollapsed: false },
      fields: [
        {
          name: 'address',
          type: 'group',
          label: labels['properties'].fields['address'],
          fields: [
            { name: 'country', type: 'text', label: labels['properties'].fields['address.country'], admin: { description: labels['properties'].descriptions['address.country'] } },
            { name: 'governorate', type: 'text', label: labels['properties'].fields['address.governorate'], admin: { description: labels['properties'].descriptions['address.governorate'] } },
            { name: 'wilayat', type: 'text', label: labels['properties'].fields['address.wilayat'], admin: { description: labels['properties'].descriptions['address.wilayat'] } },
            { name: 'city', type: 'text', label: labels['properties'].fields['address.city'], admin: { description: labels['properties'].descriptions['address.city'] } },
            { name: 'area', type: 'text', label: labels['properties'].fields['address.area'], admin: { description: labels['properties'].descriptions['address.area'] } },
            { name: 'neighborhood', type: 'text', label: labels['properties'].fields['address.neighborhood'], admin: { description: labels['properties'].descriptions['address.neighborhood'] } },
            { name: 'street', type: 'text', label: labels['properties'].fields['address.street'], admin: { description: labels['properties'].descriptions['address.street'] } },
            { name: 'buildingName', type: 'text', label: labels['properties'].fields['address.buildingName'], admin: { description: labels['properties'].descriptions['address.buildingName'] } },
            { name: 'buildingNumber', type: 'text', label: labels['properties'].fields['address.buildingNumber'], admin: { description: labels['properties'].descriptions['address.buildingNumber'] } },
            { name: 'floorNumber', type: 'text', label: labels['properties'].fields['address.floorNumber'], admin: { description: labels['properties'].descriptions['address.floorNumber'] } },
            { name: 'unitNumber', type: 'text', label: labels['properties'].fields['address.unitNumber'], admin: { description: labels['properties'].descriptions['address.unitNumber'] } },
            { name: 'postalCode', type: 'text', label: labels['properties'].fields['address.postalCode'], admin: { description: labels['properties'].descriptions['address.postalCode'] } },
            { name: 'landmark', type: 'text', label: labels['properties'].fields['address.landmark'], localized: true, admin: { description: labels['properties'].descriptions['address.landmark'] } },
            { name: 'addressLine', type: 'text', label: labels['properties'].fields['address.addressLine'], localized: true, admin: { description: labels['properties'].descriptions['address.addressLine'] } },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'latitude',
          type: 'number',
          label: labels['properties'].fields['latitude'],
          min: -90,
          max: 90,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['latitude'],
          },
        },
        {
          name: 'longitude',
          type: 'number',
          label: labels['properties'].fields['longitude'],
          min: -180,
          max: 180,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['longitude'],
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'mapZoom',
          type: 'number',
          label: labels['properties'].fields['mapZoom'],
          min: 0,
          max: 22,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['mapZoom'],
          },
        },
        {
          name: 'locationPrecision',
          type: 'select',
          label: labels['properties'].fields['locationPrecision'],
          options: [
            { label: labels['properties'].options['locationPrecision']['exact'], value: 'exact' },
            { label: labels['properties'].options['locationPrecision']['approximate'], value: 'approximate' },
            { label: labels['properties'].options['locationPrecision']['hidden'], value: 'hidden' },
          ],
          defaultValue: 'exact',
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['locationPrecision'],
          },
        },
      ],
    },
    {
      name: 'locationPicker',
      type: 'ui',
      admin: {
        components: {
          Field: {
            path: '@/components/admin/PropertyLocationPicker#PropertyLocationPicker',
          },
        },
      },
    },
  ],
}
