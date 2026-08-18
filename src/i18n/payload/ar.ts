// Arabic translations for Payload Admin (RBAC plugin + custom admin UI).
// Per-locale file: import into payload.config.ts and pass to both
// payloadPluginRBAC({ translations }) and Payload's i18n.translations.

export const ar = {
  components: {
    rolePermissionMatrix: {
      title: 'مصفوفة الصلاحيات',
      featuresLabel: 'الميزات',
      actionsLabel: 'الإجراءات',
      viewInUpdateScreenOnly: { label: 'عرض فقط في شاشة التحديث' },
      search: { placeholder: 'ابحث عن الميزات…', noResults: 'لا توجد ميزات مطابقة' },
      loading: { placeholder: 'جارٍ التحميل…' },
      error: { placeholder: 'تعذر تحميل مصفوفة الصلاحيات' },
      actions: {
        create: 'إنشاء',
        read: 'قراءة',
        update: 'تحديث',
        delete: 'حذف',
        publish: 'نشر',
        assign: 'تعيين',
        export: 'تصدير',
      },
      features: {
        properties: 'العقارات',
        projects: 'المشاريع',
        developers: 'المطورون',
        locations: 'المواقع',
        amenities: 'المرافق',
        agents: 'الوكلاء',
        media: 'الوسائط',
        users: 'المستخدمون',
        customers: 'العملاء',
        leads: 'العملاء المحتملون',
        viewings: 'المعاينات',
        enquiries: 'الاستفسارات',
        favorites: 'المفضلة',
        'saved-searches': 'عمليات البحث المحفوظة',
        notifications: 'الإشعارات',
        'agent-applications': 'طلبات الوكالة',
        settings: 'الإعدادات',
        roles: 'الأدوار',
        permissions: 'الصلاحيات',
      },
    },
  },
  collections: {
    roles: { labels: { plural: 'الأدوار', singular: 'دور' } },
    permissions: { labels: { plural: 'الصلاحيات', singular: 'صلاحية' } },
    permissionFeatures: { labels: { plural: 'ميزات الصلاحيات', singular: 'ميزة صلاحية' } },
    permissionActions: { labels: { plural: 'إجراءات الصلاحيات', singular: 'إجراء صلاحية' } },
  },
}

export default ar
