/**
 * Plugin that binds the multi-provider S3 adapter onto the `media` collection
 * while keeping LOCAL STORAGE ENABLED.
 *
 * Per PHASED_PLAN_S3_STORAGE.md (Option A): the cloud-storage plugin defaults
 * `disableLocalStorage` to `true` once an adapter is present — which would turn
 * OFF the local disk fallback. We explicitly pass `disableLocalStorage: false`
 * so Payload keeps writing files to disk AND passes buffers to our adapter,
 * which decides per-request whether to also push to S3 (provider configured) or
 * leave the local url (provider not configured).
 */

import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { multiProviderS3Adapter } from '@/storage/multiProviderS3Adapter'

export const multiProviderS3Plugin = cloudStoragePlugin({
  collections: {
    media: {
      adapter: multiProviderS3Adapter,
      disableLocalStorage: false,
      prefix: 'media',
    },
  },
})
