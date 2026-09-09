import { withPayload } from '@payloadcms/next/withPayload'
import createNextIntlPlugin from 'next-intl/plugin'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    optimizePackageImports: ['react-icons', 'daisyui'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2592000, // 30 days
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        // Local disk media served by Payload (used when S3 is not configured)
        pathname: '/media/**',
      },
      {
        // Static public assets under /public/images (e.g. hero-villa.png)
        pathname: '/images/**',
      },
    ],
    remotePatterns: (() => {
      const patterns: Array<{
        protocol?: 'http' | 'https'
        hostname: string
        port?: string
        pathname?: string
      }> = [
        {
          protocol: 'http',
          hostname: 'localhost',
        },
        {
          protocol: 'https',
          hostname: 'localhost',
        },
        {
          protocol: 'http',
          hostname: '127.0.0.1',
        },
        {
          protocol: 'https',
          hostname: '127.0.0.1',
        },
      ]

      // `SERVER_URL` is the runtime knob (see src/lib/runtimeEnv.ts); accept it
      // as well so a deployment built without NEXT_PUBLIC_SERVER_URL still
      // allows its own host for next/image.
      const serverUrlRaw = process.env.NEXT_PUBLIC_SERVER_URL || process.env.SERVER_URL
      if (serverUrlRaw) {
        try {
          const serverUrl = new URL(serverUrlRaw)
          patterns.push({
            protocol: (serverUrl.protocol.replace(':', '') as 'http' | 'https') || 'http',
            hostname: serverUrl.hostname,
            ...(serverUrl.port ? { port: serverUrl.port } : {}),
          })
        } catch {
          /* ignore malformed URL */
        }
      }

      // Extra external media hosts (CDN / legacy absolute URLs) that next/image
      // must be allowed to optimize. Comma-separated, e.g.
      //   MEDIA_HOSTS="cdn.example.com,media.example.com:8443"
      // Media uploaded through Payload is served same-origin (`/api/media/file/**`,
      // already covered by localPatterns), so this is only needed when an admin
      // points storage at an external CDN host.
      for (const raw of (process.env.MEDIA_HOSTS || '')
        .split(',')
        .map((h) => h.trim())
        .filter(Boolean)) {
        try {
          const host = new URL(raw.includes('://') ? raw : `https://${raw}`)
          patterns.push({
            protocol: (host.protocol.replace(':', '') as 'http' | 'https') || 'https',
            hostname: host.hostname,
            ...(host.port ? { port: host.port } : {}),
          })
        } catch {
          /* ignore malformed host */
        }
      }

      // When S3 is configured, allow next/image to optimize absolute S3 URLs.
      // Custom endpoint (MinIO/R2/Wasabi) uses its host; AWS S3 uses the bucket host.
      if (process.env.S3_BUCKET) {
        if (process.env.S3_ENDPOINT) {
          try {
            const endpointUrl = new URL(process.env.S3_ENDPOINT)
            patterns.push({
              protocol: (endpointUrl.protocol.replace(':', '') as 'http' | 'https') || 'https',
              hostname: endpointUrl.hostname,
              ...(endpointUrl.port ? { port: endpointUrl.port } : {}),
            })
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

export default withPayload(withNextIntl(nextConfig), { devBundleServerPackages: false })
