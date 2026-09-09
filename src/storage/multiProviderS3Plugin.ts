/**
 * Plugin that binds the multi-provider S3 adapter onto the `media` collection.
 *
 * `disableLocalStorage` is `false`: Payload writes the file to the local
 * `media/` static dir AND passes the buffer to our adapter, which decides
 * per-request whether to also push to S3 (provider configured) or leave the
 * local url (provider not configured). Media is stored FLAT under `media/`
 * (the cloud-storage plugin injects `prefix` as a readOnly field, so a
 * dynamic subfolder prefix cannot persist — flat is reliable).
 */

import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { multiProviderS3Adapter, buildMediaUrl } from '@/storage/multiProviderS3Adapter'

export const multiProviderS3Plugin = cloudStoragePlugin({
  collections: {
    media: {
      adapter: multiProviderS3Adapter,
      disableLocalStorage: false,
      prefix: 'media',
      // Use access-controlled same-origin URLs for both local and cloud files.
      generateFileURL: async ({ filename, prefix }) => buildMediaUrl(filename, prefix),
    },
  },
})
