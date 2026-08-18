// English translations for Payload Admin (RBAC plugin + custom admin UI).
// Per-locale file: import into payload.config.ts and pass to both
// payloadPluginRBAC({ translations }) and Payload's i18n.translations.

export const en = {
  components: {
    rolePermissionMatrix: {
      title: 'Permission Matrix',
      featuresLabel: 'Features',
      actionsLabel: 'Actions',
      viewInUpdateScreenOnly: { label: 'View only on update screen' },
      search: { placeholder: 'Search features…', noResults: 'No matching features' },
      loading: { placeholder: 'Loading…' },
      error: { placeholder: 'Failed to load permission matrix' },
      actions: {
        create: 'Create',
        read: 'Read',
        update: 'Update',
        delete: 'Delete',
        publish: 'Publish',
        assign: 'Assign',
        export: 'Export',
      },
      features: {
        properties: 'Properties',
        projects: 'Projects',
        developers: 'Developers',
        locations: 'Locations',
        amenities: 'Amenities',
        agents: 'Agents',
        media: 'Media',
        users: 'Users',
        customers: 'Customers',
        leads: 'Leads',
        viewings: 'Viewings',
        enquiries: 'Enquiries',
        favorites: 'Favorites',
        'saved-searches': 'Saved Searches',
        notifications: 'Notifications',
        'agent-applications': 'Agent Applications',
        settings: 'Settings',
        roles: 'Roles',
        permissions: 'Permissions',
      },
    },
  },
  collections: {
    roles: { labels: { plural: 'Roles', singular: 'Role' } },
    permissions: { labels: { plural: 'Permissions', singular: 'Permission' } },
    permissionFeatures: { labels: { plural: 'Permission Features', singular: 'Permission Feature' } },
    permissionActions: { labels: { plural: 'Permission Actions', singular: 'Permission Action' } },
  },
}

export default en
