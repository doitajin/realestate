import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'

export const maintenanceTab: Tab = {
  label: labels['site-settings'].tabs['maintenance'],
  fields: [
    {
      name: 'maintenanceMode',
      type: 'checkbox',
      defaultValue: false,
      label: labels['site-settings'].fields['maintenanceMode'],
      admin: {
        description:
          labels['site-settings'].descriptions[
            'maintenanceMode.when-enabled-the-public-site-shows-a-mai'
          ],
      },
    },
    {
      name: 'maintenanceMessage',
      type: 'textarea',
      localized: true,
      label: labels['site-settings'].fields['maintenanceMessage'],
      admin: {
        condition: (data) => data?.maintenanceMode === true,
      },
    },
  ],
}
