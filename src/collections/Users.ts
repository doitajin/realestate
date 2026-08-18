import type { CollectionConfig } from 'payload'
import {
  readOwnOrAdmin,
  permCreate,
  updateOwnOrAdmin,
  deleteSuperAdminOnly,
  fieldAdminOnly,
  canAssignRole,
} from '@/access'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7, // 7 days
    cookies: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
    },
  },
  admin: {
    useAsTitle: 'name',
    group: 'System',
  },
  access: {
    read: readOwnOrAdmin,
    create: permCreate('users'),
    update: updateOwnOrAdmin,
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      options: [
        { label: 'Super Admin', value: 'super_admin' },
        { label: 'Admin', value: 'admin' },
        { label: 'Agent', value: 'agent' },
        { label: 'Customer', value: 'customer' },
      ],
      defaultValue: 'customer',
      required: true,
      index: true,
      saveToJWT: true,
      access: {
        create: canAssignRole,
        update: canAssignRole,
      },
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Active', value: 'active' },
        { label: 'Suspended', value: 'suspended' },
        { label: 'Disabled', value: 'disabled' },
      ],
      defaultValue: 'active',
      required: true,
      index: true,
      access: {
        update: fieldAdminOnly,
      },
    },
    {
      name: 'phone',
      type: 'text',
    },
    {
      name: 'preferredLanguage',
      type: 'select',
      options: [
        { label: 'English', value: 'en' },
        { label: 'Arabic', value: 'ar' },
      ],
      defaultValue: 'en',
    },
    {
      name: 'timezone',
      type: 'text',
      defaultValue: 'Asia/Muscat',
    },
    {
      name: 'avatar',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'lastLoginAt',
      type: 'date',
      admin: { readOnly: true },
      access: { update: fieldAdminOnly },
    },
  ],
  hooks: {
    beforeLogin: [
      ({ user }) => {
        if (user && (user.status === 'suspended' || user.status === 'disabled')) {
          throw new Error('Your account is not active. Please contact support.')
        }
        return user
      },
    ],
  },
}
