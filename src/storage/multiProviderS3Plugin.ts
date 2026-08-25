/**
 * Plugin that binds the multi-provider S3 adapter onto the `media` collection.
 *
 * `disableLocalStorage` is `true`: the adapter fully owns local disk writes so
 * that files can be placed into type-based subfolders (`media/photos`,
 * `media/documents`, `media/videos`, …) via the per-document `prefix`. When an
 * S3 provider is configured the adapter uploads there instead; otherwise it
 * serves the local subfolder files via `staticHandler`.
 */

import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { multiProviderS3Adapter, buildMediaUrl } from '@/storage/multiProviderS3Adapter'

export const multiProviderS3Plugin = cloudStoragePlugin({
  collections: {
    media: {
      adapter: multiProviderS3Adapter,
      disableLocalStorage: true,
      prefix: 'media',
      // Override the `url` field at read time so every media doc (including
      // legacy ones that persisted `/api/media/file/...` URLs) resolves to the
      // folder-style `/media/<sub>/<file>` URL.
      generateFileURL: async ({ filename, prefix }) => buildMediaUrl(filename, prefix),
    },
  },
})
