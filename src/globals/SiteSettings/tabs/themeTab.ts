import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'

import { themeDarkPalette } from './themeDarkPalette'

export const themeTab: Tab = {
  label: labels['site-settings'].tabs['theme'],
  fields: [
    {
      name: 'theme',
      type: 'group',
      label: labels['site-settings'].fields['theme'],
      admin: {
        description:
          labels['site-settings'].descriptions[
            'theme.all-public-site-colors-and-fonts-are-dri'
          ],
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'primary',
              type: 'text',
              defaultValue: '#146356',
              required: true,
              label: labels['site-settings'].fields['theme.primary'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.primary.the-main-color-used-for-buttons-links-an'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'primaryDark',
              type: 'text',
              defaultValue: '#0f4d42',
              label: labels['site-settings'].fields['theme.primaryDark'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.primaryDark.a-darker-shade-of-the-brand-color-used-w'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'primaryLight',
              type: 'text',
              defaultValue: '#1f8473',
              label: labels['site-settings'].fields['theme.primaryLight'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.primaryLight.a-lighter-shade-of-the-brand-color-used-'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'primaryContent',
              type: 'text',
              defaultValue: '#ffffff',
              label: labels['site-settings'].fields['theme.primaryContent'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.primaryContent.the-color-of-text-and-icons-placed-on-to'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'base100',
              type: 'text',
              defaultValue: '#ffffff',
              label: labels['site-settings'].fields['theme.base100'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.base100.the-main-background-color-of-the-site-e-'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'base200',
              type: 'text',
              defaultValue: '#f5f7f7',
              label: labels['site-settings'].fields['theme.base200'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.base200.a-slightly-tinted-background-used-for-ca'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'base300',
              type: 'text',
              defaultValue: '#e7ecec',
              label: labels['site-settings'].fields['theme.base300'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.base300.the-color-of-lines-borders-and-dividers-'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'baseContent',
              type: 'text',
              defaultValue: '#1b2227',
              label: labels['site-settings'].fields['theme.baseContent'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.baseContent.the-default-color-of-reading-text-on-the'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'success',
              type: 'text',
              defaultValue: '#12815a',
              label: labels['site-settings'].fields['theme.success'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.success.color-for-confirmation-and-success-notic'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'warning',
              type: 'text',
              defaultValue: '#b45309',
              label: labels['site-settings'].fields['theme.warning'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.warning.color-for-caution-and-warning-notices'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'error',
              type: 'text',
              defaultValue: '#b42318',
              label: labels['site-settings'].fields['theme.error'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.error.color-for-errors-and-invalid-input'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'info',
              type: 'text',
              defaultValue: '#1f6feb',
              label: labels['site-settings'].fields['theme.info'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.info.color-for-neutral-information-and-links'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'secondary',
              type: 'text',
              defaultValue: '#1f8473',
              label: labels['site-settings'].fields['theme.secondary'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.secondary.secondary-accents-badges-highlights-empt'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'secondaryContent',
              type: 'text',
              defaultValue: '#ffffff',
              label: labels['site-settings'].fields['theme.secondaryContent'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.secondaryContent.text-and-icons-placed-on-top-of-the-seco'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'accent',
              type: 'text',
              defaultValue: '#146356',
              label: labels['site-settings'].fields['theme.accent'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.accent.accent-highlights-empty-follows-the-main'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'accentContent',
              type: 'text',
              defaultValue: '#ffffff',
              label: labels['site-settings'].fields['theme.accentContent'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.accentContent.text-and-icons-placed-on-top-of-the-acce'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'neutral',
              type: 'text',
              defaultValue: '#1b2127',
              label: labels['site-settings'].fields['theme.neutral'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.neutral.neutral-surfaces-footers-dark-sections'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'neutralContent',
              type: 'text',
              defaultValue: '#ffffff',
              label: labels['site-settings'].fields['theme.neutralContent'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.neutralContent.text-and-icons-placed-on-top-of-the-neut'
                  ],
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'successContent',
              type: 'text',
              defaultValue: '#ffffff',
              label: labels['site-settings'].fields['theme.successContent'],
              admin: {
                width: '50%',
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'warningContent',
              type: 'text',
              defaultValue: '#ffffff',
              label: labels['site-settings'].fields['theme.warningContent'],
              admin: {
                width: '50%',
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'errorContent',
              type: 'text',
              defaultValue: '#ffffff',
              label: labels['site-settings'].fields['theme.errorContent'],
              admin: {
                width: '50%',
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
            {
              name: 'infoContent',
              type: 'text',
              defaultValue: '#ffffff',
              label: labels['site-settings'].fields['theme.infoContent'],
              admin: {
                width: '50%',
                components: { Field: { path: '@/components/admin/ColorPicker#default' } },
              },
            },
          ],
        },
        themeDarkPalette,

        {
          type: 'row',
          fields: [
            {
              name: 'fontDisplay',
              type: 'select',
              defaultValue: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
              options: [
                {
                  label: labels['site-settings'].options['theme.fontDisplay']['0'],
                  value: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
                },
                {
                  label: labels['site-settings'].options['theme.fontDisplay']['1'],
                  value: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
                },
                {
                  label: labels['site-settings'].options['theme.fontDisplay']['2'],
                  value: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
                },
                {
                  label: labels['site-settings'].options['theme.fontDisplay']['3'],
                  value: "Georgia, 'Times New Roman', serif",
                },
              ],
              label: labels['site-settings'].fields['theme.fontDisplay'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.fontDisplay.font-used-for-page-titles-and-headings'
                  ],
              },
            },
            {
              name: 'fontBody',
              type: 'select',
              defaultValue: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
              options: [
                {
                  label: labels['site-settings'].options['theme.fontBody']['0'],
                  value: "'Noto Sans', ui-sans-serif, system-ui, sans-serif",
                },
                {
                  label: labels['site-settings'].options['theme.fontBody']['1'],
                  value: "'Google Sans', ui-sans-serif, system-ui, sans-serif",
                },
                {
                  label: labels['site-settings'].options['theme.fontBody']['2'],
                  value: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
                },
                {
                  label: labels['site-settings'].options['theme.fontBody']['3'],
                  value: "Georgia, 'Times New Roman', serif",
                },
              ],
              label: labels['site-settings'].fields['theme.fontBody'],
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'theme.fontBody.font-used-for-paragraphs-and-general-tex'
                  ],
              },
            },
          ],
        },
      ],
    },
  ],
}
