import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { s3Storage } from '@payloadcms/storage-s3'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { PropertyTypes } from './collections/PropertyTypes'
import { Locations } from './collections/Locations'
import { Amenities } from './collections/Amenities'
import { Agents } from './collections/Agents'
import { Developers } from './collections/Developers'
import { Projects } from './collections/Projects'
import { Properties } from './collections/Properties'
import { Enquiries } from './collections/Enquiries'
import { ViewingRequests } from './collections/ViewingRequests'
import { Favorites } from './collections/Favorites'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users, 
    Media, 
    PropertyTypes, 
    Locations, 
    Amenities, 
    Agents, 
    Developers, 
    Projects, 
    Properties, 
    Enquiries, 
    ViewingRequests, 
    Favorites
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  plugins: [
    seoPlugin({
      collections: ['properties', 'projects', 'developers'],
      generateTitle: ({ doc }) => `Real Estate | ${doc.title}`,
    }),
    s3Storage({
      collections: {
        media: {
          bucket: process.env.S3_BUCKET || '',
          config: {
            credentials: {
              accessKeyId: process.env.S3_ACCESS_KEY || '',
              secretAccessKey: process.env.S3_SECRET_KEY || '',
            },
            endpoint: process.env.S3_ENDPOINT || '',
            region: process.env.S3_REGION || 'us-east-1',
          },
        },
      },
    }),
  ],
})
