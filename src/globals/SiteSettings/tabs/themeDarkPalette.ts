import type { Field } from 'payload'
import { collections as labels } from '@/i18n'

export const themeDarkPalette: Field = {
  type: 'collapsible',
  label: labels['site-settings'].fields['theme.dark-mode-colors'],
  admin: {
    description:
      labels['site-settings'].descriptions[
        'theme.applied-when-dark-mode-is-active-data-th'
      ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'darkPrimary',
          type: 'text',
          defaultValue: '#19b3a6',
          label: labels['site-settings'].fields['theme.darkPrimary'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
        {
          name: 'darkPrimaryContent',
          type: 'text',
          defaultValue: '#05201d',
          label: labels['site-settings'].fields['theme.darkPrimaryContent'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'darkSecondary',
          type: 'text',
          defaultValue: '#1f8473',
          label: labels['site-settings'].fields['theme.darkSecondary'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
        {
          name: 'darkSecondaryContent',
          type: 'text',
          defaultValue: '#eafffb',
          label: labels['site-settings'].fields['theme.darkSecondaryContent'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'darkAccent',
          type: 'text',
          defaultValue: '#19b3a6',
          label: labels['site-settings'].fields['theme.darkAccent'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
        {
          name: 'darkAccentContent',
          type: 'text',
          defaultValue: '#05201d',
          label: labels['site-settings'].fields['theme.darkAccentContent'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'darkNeutral',
          type: 'text',
          defaultValue: '#1b2127',
          label: labels['site-settings'].fields['theme.darkNeutral'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
        {
          name: 'darkNeutralContent',
          type: 'text',
          defaultValue: '#e2e8f0',
          label: labels['site-settings'].fields['theme.darkNeutralContent'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'darkBase100',
          type: 'text',
          defaultValue: '#0e1416',
          label: labels['site-settings'].fields['theme.darkBase100'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
        {
          name: 'darkBase200',
          type: 'text',
          defaultValue: '#162023',
          label: labels['site-settings'].fields['theme.darkBase200'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'darkBase300',
          type: 'text',
          defaultValue: '#1d282c',
          label: labels['site-settings'].fields['theme.darkBase300'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
        {
          name: 'darkBaseContent',
          type: 'text',
          defaultValue: '#e2e8f0',
          label: labels['site-settings'].fields['theme.darkBaseContent'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'darkSuccess',
          type: 'text',
          defaultValue: '#2fae7e',
          label: labels['site-settings'].fields['theme.darkSuccess'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
        {
          name: 'darkSuccessContent',
          type: 'text',
          defaultValue: '#04140d',
          label: labels['site-settings'].fields['theme.darkSuccessContent'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'darkWarning',
          type: 'text',
          defaultValue: '#f59e0b',
          label: labels['site-settings'].fields['theme.darkWarning'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
        {
          name: 'darkWarningContent',
          type: 'text',
          defaultValue: '#1a1205',
          label: labels['site-settings'].fields['theme.darkWarningContent'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'darkError',
          type: 'text',
          defaultValue: '#f0533f',
          label: labels['site-settings'].fields['theme.darkError'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
        {
          name: 'darkErrorContent',
          type: 'text',
          defaultValue: '#1a0603',
          label: labels['site-settings'].fields['theme.darkErrorContent'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'darkInfo',
          type: 'text',
          defaultValue: '#4f9bff',
          label: labels['site-settings'].fields['theme.darkInfo'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
        {
          name: 'darkInfoContent',
          type: 'text',
          defaultValue: '#031020',
          label: labels['site-settings'].fields['theme.darkInfoContent'],
          admin: {
            width: '50%',
            components: {
              Field: { path: '@/components/admin/ColorPicker#default' },
            },
          },
        },
      ],
    },
  ],
}
