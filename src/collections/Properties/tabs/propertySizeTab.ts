import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'

export const propertySizeTab: Tab = {
  label: labels['properties'].tabs.propertySize,
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'area',
          type: 'number',
          label: labels['properties'].fields['area'],
          min: 0,
          index: true,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['area'],
          },
        },
        {
          name: 'builtUpArea',
          type: 'number',
          label: labels['properties'].fields['builtUpArea'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['builtUpArea'],
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'carpetArea',
          type: 'number',
          label: labels['properties'].fields['carpetArea'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['carpetArea'],
          },
        },
        {
          name: 'saleableArea',
          type: 'number',
          label: labels['properties'].fields['saleableArea'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['saleableArea'],
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'plotArea',
          type: 'number',
          label: labels['properties'].fields['plotArea'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['plotArea'],
          },
        },
        {
          name: 'balconyArea',
          type: 'number',
          label: labels['properties'].fields['balconyArea'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['balconyArea'],
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'terraceArea',
          type: 'number',
          label: labels['properties'].fields['terraceArea'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['terraceArea'],
          },
        },
        {
          name: 'areaUnit',
          type: 'select',
          label: labels['properties'].fields['areaUnit'],
          options: [
            { label: labels['properties'].options['areaUnit']['sqm'], value: 'sqm' },
            { label: labels['properties'].options['areaUnit']['sqft'], value: 'sqft' },
          ],
          defaultValue: 'sqm',
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['areaUnit'],
          },
        },
      ],
    },
  ],
}
