import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'
import { fieldAdminOnly } from '@/access'

export const priceCostsTab: Tab = {
  label: labels['properties'].tabs.priceCosts,
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'price',
          type: 'number',
          label: labels['properties'].fields['price'],
          required: true,
          index: true,
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['price'],
          },
        },
        {
          name: 'priceType',
          type: 'select',
          label: labels['properties'].fields['priceType'],
          options: [
            { label: labels['properties'].options['priceType']['fixed'], value: 'fixed' },
            { label: labels['properties'].options['priceType']['negotiable'], value: 'negotiable' },
            { label: labels['properties'].options['priceType']['on_request'], value: 'on_request' },
          ],
          defaultValue: 'fixed',
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['priceType'],
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'pricePeriod',
          type: 'select',
          label: labels['properties'].fields['pricePeriod'],
          options: [
            { label: labels['properties'].options['pricePeriod']['total'], value: 'total' },
            { label: labels['properties'].options['pricePeriod']['daily'], value: 'daily' },
            { label: labels['properties'].options['pricePeriod']['weekly'], value: 'weekly' },
            { label: labels['properties'].options['pricePeriod']['monthly'], value: 'monthly' },
            { label: labels['properties'].options['pricePeriod']['quarterly'], value: 'quarterly' },
            { label: labels['properties'].options['pricePeriod']['half_yearly'], value: 'half_yearly' },
            { label: labels['properties'].options['pricePeriod']['yearly'], value: 'yearly' },
          ],
          defaultValue: 'total',
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['pricePeriod'],
          },
        },
        {
          name: 'originalPrice',
          type: 'number',
          label: labels['properties'].fields['originalPrice'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['originalPrice'],
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'minimumPrice',
          type: 'number',
          label: labels['properties'].fields['minimumPrice'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['minimumPrice'],
          },
        },
        {
          name: 'depositAmount',
          type: 'number',
          label: labels['properties'].fields['depositAmount'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['depositAmount'],
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'serviceCharge',
          type: 'number',
          label: labels['properties'].fields['serviceCharge'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['serviceCharge'],
          },
        },
        {
          name: 'maintenanceFee',
          type: 'number',
          label: labels['properties'].fields['maintenanceFee'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['maintenanceFee'],
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'hoaFee',
          type: 'number',
          label: labels['properties'].fields['hoaFee'],
          min: 0,
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['hoaFee'],
          },
        },
        {
          name: 'commissionAmount',
          type: 'number',
          label: labels['properties'].fields['commissionAmount'],
          min: 0,
          access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
          admin: {
            width: '50%',
            description: labels['properties'].descriptions['commissionAmount'],
          },
        },
      ],
    },
    {
      name: 'commissionType',
      type: 'select',
      label: labels['properties'].fields['commissionType'],
      options: [
        { label: labels['properties'].options['commissionType']['fixed'], value: 'fixed' },
        { label: labels['properties'].options['commissionType']['percent'], value: 'percent' },
      ],
      defaultValue: 'fixed',
      access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
      admin: {
        width: '50%',
        description: labels['properties'].descriptions['commissionType'],
      },
    },
  ],
}
