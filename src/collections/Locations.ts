import { CollectionConfig } from 'payload'

export const Locations: CollectionConfig = {
  slug: 'locations',
  admin: {
    useAsTitle: 'name',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'Governorate', value: 'governorate' },
        { label: 'City', value: 'city' },
        { label: 'Area', value: 'area' },
        { label: 'Neighborhood', value: 'neighborhood' },
      ],
      required: true,
    },
    {
      name: 'parentLocation',
      type: 'relationship',
      relationTo: 'locations',
    },
  ],
}
