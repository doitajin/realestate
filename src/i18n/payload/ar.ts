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
    permissions: {
      labels: { plural: 'الصلاحيات', singular: 'صلاحية' },
      fields: {
        name: { label: 'اسم الصلاحية', placeholder: 'مثال: العقارات – تصدير' },
        permissionFeature: { label: 'الميزة', placeholder: 'اختر ميزة' },
        permissionAction: { label: 'الإجراء', placeholder: 'اختر إجراءً' },
        sortOrder: { label: 'ترتيب العرض', placeholder: 'أدخل ترتيب العرض' },
        status: {
          label: 'الحالة',
          placeholder: 'اختر الحالة',
          activeLabel: 'نشط',
          inactiveLabel: 'غير نشط',
        },
      },
    },
    permissionActions: {
      labels: { plural: 'إجراءات الصلاحيات', singular: 'إجراء صلاحية' },
      fields: {
        code: { label: 'رمز الإجراء', placeholder: 'مثال: export' },
        type: {
          label: 'نوع الإجراء',
          placeholder: 'اختر النوع',
          mainLabel: 'إجراء رئيسي',
          subLabel: 'إجراء ثانوي',
        },
        sortOrder: { label: 'ترتيب العرض', placeholder: 'أدخل ترتيب العرض' },
        status: {
          label: 'الحالة',
          placeholder: 'اختر الحالة',
          activeLabel: 'نشط',
          inactiveLabel: 'غير نشط',
        },
      },
    },
    permissionFeatures: {
      labels: { plural: 'ميزات الصلاحيات', singular: 'ميزة صلاحية' },
      fields: {
        code: { label: 'رمز الميزة', placeholder: 'مثال: properties' },
        sortOrder: { label: 'ترتيب العرض', placeholder: 'أدخل ترتيب العرض' },
        status: {
          label: 'الحالة',
          placeholder: 'اختر الحالة',
          activeLabel: 'نشط',
          inactiveLabel: 'غير نشط',
        },
      },
    },
    auditLogs: {
      labels: { plural: 'سجلات التدقيق', singular: 'سجل تدقيق' },
    },
    featureFlags: {
      labels: { plural: 'أعلام الميزات', singular: 'علم ميزة' },
    },
  },
}

export default ar
