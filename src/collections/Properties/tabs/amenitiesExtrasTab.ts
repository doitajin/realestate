import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'

export const amenitiesExtrasTab: Tab = {
  label: labels['properties'].tabs.amenitiesExtras,
  fields: [
    {
      name: 'amenities',
      type: 'relationship',
      label: labels['properties'].fields['amenities'],
      relationTo: 'amenities',
      hasMany: true,
      admin: { description: labels['properties'].descriptions['amenities'] },
    },
    {
      name: 'features',
      type: 'relationship',
      label: labels['properties'].fields['features'],
      relationTo: 'features',
      hasMany: true,
      admin: { description: labels['properties'].descriptions['features'] },
    },
    {
      type: 'collapsible',
      label: labels['properties'].tabs.utilityConnections,
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'utilities',
          type: 'array',
          label: labels['properties'].fields['utilities'],
          admin: { description: labels['properties'].descriptions['utilities'] },
          fields: [
            { name: 'utility', type: 'relationship', label: labels['properties'].fields['utilities.utility'], relationTo: 'utilities', required: true, admin: { description: labels['properties'].descriptions['utilities.utility'] } },
            {
              name: 'availability',
              type: 'select',
              label: labels['properties'].fields['utilities.availability'],
              options: [
                { label: labels['properties'].options['utilities.availability']['available'], value: 'available' },
                { label: labels['properties'].options['utilities.availability']['not_available'], value: 'not_available' },
                { label: labels['properties'].options['utilities.availability']['unknown'], value: 'unknown' },
              ],
              defaultValue: 'unknown',
              admin: { description: labels['properties'].descriptions['utilities.availability'] },
            },
            { name: 'details', type: 'text', label: labels['properties'].fields['utilities.details'], admin: { description: labels['properties'].descriptions['utilities.details'] } },
          ],
        },
      ],
    },
  ],
}
