import type { Tab, FieldAccess } from 'payload'
import { collections as labels } from '@/i18n'
import { STORAGE_PROVIDER_OPTIONS } from '@/lib/storageProviders'

// Field-level: only super_admin (and admin) may read the storage credentials.
const storageSecretRead: FieldAccess = ({ req: { user } }) =>
  !!user && (user.role === 'super_admin' || user.role === 'admin')

export const storageTab: Tab = {
  label: labels['site-settings'].tabs['storage'],
  fields: [
    {
      name: 'storage',
      type: 'group',
      label: labels['site-settings'].fields['storage'],
      admin: {
        description:
          labels['site-settings'].descriptions[
            'storage.choose-where-uploaded-media-is-stored-le'
          ],
      },
      fields: [
        {
          name: 'provider',
          type: 'select',
          defaultValue: '',
          label: labels['site-settings'].fields['storage.provider'],
          options: STORAGE_PROVIDER_OPTIONS,
          admin: {
            description:
              labels['site-settings'].descriptions[
                'storage.provider.select-an-s3-compatible-provider-local-d'
              ],
          },
        },
        {
          name: 'bucket',
          type: 'text',
          label: labels['site-settings'].fields['storage.bucket'],
          required: true,
          admin: {
            width: '50%',
            condition: (data: any) => !!data?.storage?.provider,
          },
        },
        {
          name: 'region',
          type: 'text',
          label: labels['site-settings'].fields['storage.region'],
          defaultValue: 'us-east-1',
          admin: {
            width: '50%',
            condition: (data: any) => !!data?.storage?.provider,
          },
        },
        {
          name: 'endpoint',
          type: 'text',
          label: labels['site-settings'].fields['storage.endpoint'],
          admin: {
            width: '100%',
            condition: (data: any) =>
              [
                'minio',
                'custom',
                'cloudflare-r2',
                'digitalocean',
                'wasabi',
                'backblaze-b2',
                'linode',
              ].includes(data?.storage?.provider),
            description:
              labels['site-settings'].descriptions[
                'storage.endpoint.auto-derived-from-the-provider-region-wh'
              ],
          },
        },
        {
          name: 'accessKeyId',
          type: 'text',
          label: labels['site-settings'].fields['storage.accessKeyId'],
          access: { read: storageSecretRead },
          admin: {
            width: '50%',
            condition: (data: any) => !!data?.storage?.provider,
          },
        },
        {
          name: 'secretAccessKey',
          type: 'text',
          label: labels['site-settings'].fields['storage.secretAccessKey'],
          access: { read: storageSecretRead },
          admin: {
            width: '50%',
            condition: (data: any) => !!data?.storage?.provider,
            description:
              labels['site-settings'].descriptions[
                'storage.secretAccessKey.stored-in-the-database-restricted-to-sup'
              ],
          },
        },
        {
          name: 'forcePathStyle',
          type: 'checkbox',
          label: labels['site-settings'].fields['storage.forcePathStyle'],
          defaultValue: true,
          admin: {
            condition: (data: any) => !!data?.storage?.provider,
            description:
              labels['site-settings'].descriptions[
                'storage.forcePathStyle.required-for-most-s3-compatible-provider'
              ],
          },
        },
        {
          name: 'publicBaseUrl',
          type: 'text',
          label: labels['site-settings'].fields['storage.publicBaseUrl'],
          admin: {
            width: '100%',
            condition: (data: any) => !!data?.storage?.provider,
            description:
              labels['site-settings'].descriptions[
                'storage.publicBaseUrl.optional-cdn-cname-in-front-of-the-bucke'
              ],
          },
        },
        {
          name: 'acl',
          type: 'select',
          label: labels['site-settings'].fields['storage.acl'],
          defaultValue: 'public-read',
          options: [
            {
              label: labels['site-settings'].options['storage.acl']['0'],
              value: 'public-read',
            },
            {
              label: labels['site-settings'].options['storage.acl']['1'],
              value: 'private',
            },
          ],
          admin: {
            condition: (data: any) => !!data?.storage?.provider,
            description:
              labels['site-settings'].descriptions[
                'storage.acl.private-files-are-served-via-short-lived'
              ],
          },
        },
      ],
    },
  ],
}
