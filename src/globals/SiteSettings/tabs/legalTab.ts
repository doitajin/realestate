import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'

export const legalTab: Tab = {
  // Oman PDPL + Royal Decree 79/2025 disclosure data. Rendered on the
  // public privacy policy page (see docs/oman-regulatory-compliance-audit.md).
  label: labels['site-settings'].tabs['legal'],
  fields: [
    {
      type: 'group',
      name: 'legal',
      label: labels['site-settings'].fields['legalSection'],
      admin: {
        description:
          labels['site-settings'].descriptions[
            'legalSection.oman-pdpl-requires-the-controller-ident'
          ],
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'companyCrNumber',
              type: 'text',
              admin: { width: '50%' },
              label: labels['site-settings'].fields['companyCrNumber'],
            },
            {
              name: 'registeredAddress',
              type: 'text',
              localized: true,
              admin: { width: '50%' },
              label: labels['site-settings'].fields['registeredAddress'],
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'dpoName',
              type: 'text',
              localized: true,
              admin: { width: '33.333%' },
              label: labels['site-settings'].fields['dpoName'],
            },
            {
              name: 'dpoEmail',
              type: 'email',
              admin: { width: '33.333%' },
              label: labels['site-settings'].fields['dpoEmail'],
            },
            {
              name: 'dpoPhone',
              type: 'text',
              admin: { width: '33.333%' },
              label: labels['site-settings'].fields['dpoPhone'],
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'privacyPolicyVersion',
              type: 'text',
              defaultValue: '1.0',
              admin: {
                width: '50%',
                description:
                  labels['site-settings'].descriptions[
                    'privacyPolicyVersion.bumped-whenever-the-privacy-not'
                  ],
              },
              label: labels['site-settings'].fields['privacyPolicyVersion'],
            },
            {
              name: 'privacyPolicyUpdatedAt',
              type: 'date',
              admin: { width: '50%', date: { pickerAppearance: 'dayOnly' } },
              label: labels['site-settings'].fields['privacyPolicyUpdatedAt'],
            },
          ],
        },
      ],
    },
  ],
}
