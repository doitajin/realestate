import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        // Local disk media served by Payload (used when S3 is not configured)
        pathname: '/media/**',
      },
    ],
    remotePatterns: (() => {
      const patterns: { protocol: 'https'; hostname: string }[] = []
      // When S3 is configured, allow next/image to optimize absolute S3 URLs.
      // Custom endpoint (MinIO/R2/Wasabi) uses its host; AWS S3 uses the bucket host.
      if (process.env.S3_BUCKET) {
        if (process.env.S3_ENDPOINT) {
          try {
            patterns.push({ protocol: 'https', hostname: new URL(process.env.S3_ENDPOINT).host })
          } catch {
            /* ignore malformed endpoint */
          }
        } else {
          const region = process.env.S3_REGION || 'us-east-1'
          patterns.push({
            protocol: 'https',
            hostname: `${process.env.S3_BUCKET}.s3.${region}.amazonaws.com`,
          })
        }
      }
      return patterns
    })(),
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
