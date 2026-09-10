import type { CollectionConfig } from 'payload'
import {
  agentOwnedRead,
  agentOwnedWrite,
  isAdminOrAgent,
  deleteSuperAdminOnly,
} from '@/access'
import {
  generateProjectSlug,
  setProjectReferenceAndDates,
  enforceProjectStatusTransition,
} from '@/hooks/project.hooks'
import { ratingSummaryField } from '@/lib/reviewFields'
import { REVIEW_CRITERIA } from '@/lib/reviewShared'
import { collections as labels } from '@/i18n'

export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: { singular: { en: labels["projects"].labels.singular.en, ar: labels["projects"].labels.singular.ar }, plural: { en: labels["projects"].labels.plural.en, ar: labels["projects"].labels.plural.ar } },
  admin: {
    useAsTitle: 'name',
    group: labels['projects'].group,
    defaultColumns: ['name', 'developer', 'assignedAgent', 'location', 'status', 'completionStatus', 'startingPrice'],
    components: {
      afterList: [
        {
          path: '@/components/admin/CollectionStatusChart#CollectionStatusChart',
          clientProps: { fieldName: 'status' },
        },
      ],
    },
  },
  access: {
    read: agentOwnedRead('assignedAgent'),
    create: isAdminOrAgent,
    update: agentOwnedWrite('assignedAgent'),
    delete: deleteSuperAdminOnly,
  },
  hooks: {
    beforeValidate: [generateProjectSlug],
    beforeChange: [
      ({ req, data, operation }) => {
        if (operation === 'create' && req.user && data.assignedAgent === undefined) {
          data.assignedAgent = req.user.id
        }
        return data
      },
      setProjectReferenceAndDates,
      enforceProjectStatusTransition,
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        // ---------- Tab 1: Details ----------
        {
          label: { en: 'Project Info', ar: 'معلومات المشروع' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'name',
                  type: 'text',
                  required: true,
                  localized: true,
                  admin: { width: '50%' },
                },
                {
                  name: 'slug',
                  type: 'text',
                  required: true,
                  unique: true,
                  index: true,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'reference',
                  type: 'text',
                  unique: true,
                  admin: { readOnly: true, width: '50%' },
                },
                {
                  name: 'developer',
                  type: 'relationship',
                  relationTo: 'developers',
                  index: true,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'assignedAgent',
                  type: 'relationship',
                  relationTo: 'users',
                  label: { en: 'Assigned Agent', ar: 'الوكيل المعيّن' },
                  index: true,
                  filterOptions: { role: { equals: 'agent' } },
                  admin: { width: '50%', description: { en: 'Agent who manages this project. Agents see only projects assigned to them (or unassigned "common" ones).', ar: 'الوكيل الذي يدير هذا المشروع. يرى الوكلاء فقط المشاريع المعينة لهم (أو غير المعينة "العامة").' } },
                },
                {
                  name: 'location',
                  type: 'relationship',
                  relationTo: 'locations',
                  required: true,
                  index: true,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'projectType',
                  type: 'select',
                  options: [
                    { label: { en: 'Residential Community', ar: 'مجتمع سكني' }, value: 'residential' },
                    { label: { en: 'Commercial Complex', ar: 'مجمع تجاري' }, value: 'commercial' },
                    { label: { en: 'Mixed-Use Development', ar: 'تطوير متعدد الاستخدامات' }, value: 'mixed_use' },
                    { label: { en: 'Resort & Hospitality', ar: 'منتجع وضيافة' }, value: 'resort_hospitality' },
                  ],
                  defaultValue: 'residential',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'shortDescription',
              type: 'textarea',
              localized: true,
            },
            {
              name: 'description',
              type: 'textarea',
              localized: true,
            },
          ],
        },

        // ---------- Tab 2: Pricing & Units ----------
        {
          label: { en: 'Price & Units', ar: 'السعر والوحدات' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'startingPrice',
                  type: 'number',
                  min: 0,
                  index: true,
                  admin: { width: '50%', description: { en: 'Minimum unit starting price in OMR', ar: 'أقل سعر بداية للوحدة بالريال العماني' } },
                },
                {
                  name: 'priceRangeMax',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%', description: { en: 'Maximum unit price', ar: 'أقصى سعر للوحدة' } },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'totalUnits',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%' },
                },
                {
                  name: 'availableUnits',
                  type: 'number',
                  min: 0,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'ownershipType',
                  type: 'select',
                  options: [
                    { label: { en: 'Freehold (All Nationalities)', ar: 'ملكية حرة (جميع الجنسيات)' }, value: 'freehold' },
                    { label: { en: 'GCC Nationals Only', ar: 'مواطنو دول الخليج فقط' }, value: 'gcc_only' },
                    { label: { en: 'Omani Nationals Only', ar: 'المواطنون العمانيون فقط' }, value: 'citizen_only' },
                    { label: { en: 'Leasehold (Usufruct)', ar: 'حق انتفاع (إحياء)' }, value: 'leasehold' },
                  ],
                  defaultValue: 'freehold',
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },

        // ---------- Tab 3: Timeline & Milestones ----------
        {
          label: { en: 'Milestones', ar: 'المراحل' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'status',
                  type: 'select',
                  options: [
                    { label: { en: 'Draft', ar: 'مسودة' }, value: 'draft' },
                    { label: { en: 'Planning', ar: 'تخطيط' }, value: 'planning' },
                    { label: { en: 'Active', ar: 'نشط' }, value: 'active' },
                    { label: { en: 'Completed', ar: 'مكتمل' }, value: 'completed' },
                    { label: { en: 'Archived', ar: 'مؤرشف' }, value: 'archived' },
                  ],
                  defaultValue: 'active',
                  required: true,
                  index: true,
                  admin: { width: '50%' },
                },
                {
                  name: 'completionStatus',
                  type: 'select',
                  options: [
                    { label: { en: 'Ready for Handover', ar: 'جاهز للتسليم' }, value: 'ready' },
                    { label: { en: 'Under Construction', ar: 'قيد البناء' }, value: 'under_construction' },
                    { label: { en: 'Off Plan Launch', ar: 'إطلاق على المخطط' }, value: 'off_plan' },
                  ],
                  defaultValue: 'under_construction',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'expectedCompletionDate',
                  type: 'text',
                  admin: { width: '50%', description: { en: 'e.g. Q4 2026 or December 2026', ar: 'مثل الربع الرابع 2026 أو ديسمبر 2026' } },
                },
                {
                  name: 'constructionProgress',
                  type: 'number',
                  min: 0,
                  max: 100,
                  admin: { width: '50%', description: { en: 'Completion percentage (0 to 100)', ar: 'نسبة الإكمال (0 إلى 100)' } },
                },
              ],
            },
            {
              // Royal Decree 79/2025: off-plan projects must be sold through a
              // registered escrow account. Stored admin-only and rendered on the
              // public project page for off-plan units.
              type: 'row',
              fields: [
                {
                  name: 'escrowBank',
                  type: 'text',
                  admin: { width: '33.333%', condition: (data: any) => data?.completionStatus === 'off_plan' },
                  access: { read: ({ req: { user } }) => Boolean(user) },
                  label: labels['projects'].fields['escrowBank'],
                },
                {
                  name: 'escrowAccountNumber',
                  type: 'text',
                  admin: {
                    width: '33.333%',
                    condition: (data: any) => data?.completionStatus === 'off_plan',
                    description:
                      labels['projects'].descriptions[
                        'escrowAccountNumber.required-for-off-plan-projects-under'
                      ],
                  },
                  access: { read: ({ req: { user } }) => Boolean(user) },
                  label: labels['projects'].fields['escrowAccountNumber'],
                },
                {
                  name: 'mohupRegistrationNumber',
                  type: 'text',
                  admin: { width: '33.333%', condition: (data: any) => data?.completionStatus === 'off_plan' },
                  label: labels['projects'].fields['mohupRegistrationNumber'],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'featured',
                  type: 'checkbox',
                  defaultValue: false,
                  admin: { width: '50%' },
                },
                {
                  name: 'publishedAt',
                  type: 'date',
                  admin: { readOnly: true, width: '50%' },
                },
              ],
            },
            {
              name: 'milestones',
              type: 'array',
              label: { en: 'Custom Construction Milestones', ar: 'مراحل البناء المخصصة' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'phase',
                      type: 'text',
                      admin: { width: '33%', description: { en: 'e.g. Phase 1', ar: 'مثل المرحلة 1' } },
                    },
                    {
                      name: 'title',
                      type: 'text',
                      required: true,
                      admin: { width: '33%', description: { en: 'e.g. Structural Superstructure', ar: 'مثل الهيكل الإنشائي' } },
                    },
                    {
                      name: 'status',
                      type: 'select',
                      options: [
                        { label: { en: 'Completed', ar: 'مكتمل' }, value: 'completed' },
                        { label: { en: 'In Progress', ar: 'قيد التنفيذ' }, value: 'in_progress' },
                        { label: { en: 'Upcoming', ar: 'قادم' }, value: 'upcoming' },
                      ],
                      defaultValue: 'upcoming',
                      admin: { width: '34%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'timeframe',
                      type: 'text',
                      admin: { width: '50%', description: { en: 'e.g. Completed Q1 2025', ar: 'مثل مكتمل الربع الأول 2025' } },
                    },
                    {
                      name: 'description',
                      type: 'textarea',
                      admin: { width: '50%' },
                    },
                  ],
                },
              ],
            },
          ],
        },

        // ---------- Tab 4: Media & Documents ----------
        {
          label: { en: 'Media & Assets', ar: 'الوسائط والأصول' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'heroImage',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { width: '50%' },
                },
                {
                  name: 'brochure',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { width: '50%', description: { en: 'Official PDF brochure for instant download', ar: 'نشرة PDF رسمية للتحميل الفوري' } },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'masterPlan',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { width: '50%', description: { en: 'Master site plan high-res image/document', ar: 'صورة/مستند المخطط الرئيسي للموقع عالي الدقة' } },
                },
                {
                  name: 'virtualTourUrl',
                  type: 'text',
                  admin: { width: '50%', description: { en: 'Matterport or 360 virtual tour URL', ar: 'رابط جولة Matterport أو افتراضية 360' } },
                },
              ],
            },
            {
              name: 'gallery',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
            },
          ],
        },

        // ---------- Tab 5: Floor Plans ----------
        {
          label: { en: 'Units & Floor Plans', ar: 'الوحدات والمخططات' },
          fields: [
            {
              name: 'floorPlans',
              type: 'array',
              label: { en: 'Unit Floor Plans', ar: 'مخططات طوابق الوحدات' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'title',
                      type: 'text',
                      required: true,
                      admin: { width: '50%', description: { en: 'e.g. 2-Bedroom Luxury Suite (Type A)', ar: 'مثل جناح فاخر من غرفتين (النوع A)' } },
                    },
                    {
                      name: 'planImage',
                      type: 'upload',
                      relationTo: 'media',
                      admin: { width: '50%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'bedrooms',
                      type: 'number',
                      min: 0,
                      admin: { width: '25%' },
                    },
                    {
                      name: 'bathrooms',
                      type: 'number',
                      min: 0,
                      admin: { width: '25%' },
                    },
                    {
                      name: 'builtUpArea',
                      type: 'number',
                      min: 0,
                      admin: { width: '25%', description: { en: 'Area in sqm', ar: 'المساحة بالمتر المربع' } },
                    },
                    {
                      name: 'startingPrice',
                      type: 'number',
                      min: 0,
                      admin: { width: '25%', description: { en: 'Starting price in OMR', ar: 'سعر البداية بالريال العماني' } },
                    },
                  ],
                },
              ],
            },
          ],
        },

        // ---------- Tab 6: Amenities & Highlights ----------
        {
          label: { en: 'Amenities & Features', ar: 'المرافق والمزايا' },
          fields: [
            {
              name: 'amenities',
              type: 'relationship',
              relationTo: 'amenities',
              hasMany: true,
              index: true,
            },
            {
              name: 'features',
              type: 'relationship',
              relationTo: 'features',
              hasMany: true,
              index: true,
            },
            {
              name: 'customHighlights',
              type: 'array',
              label: { en: 'Custom Lifestyle Highlights', ar: 'نقاط نمط الحياة المخصصة' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'title',
                      type: 'text',
                      required: true,
                      admin: { width: '40%' },
                    },
                    {
                      name: 'icon',
                      type: 'text',
                      admin: {
                        width: '20%',
                        description: { en: 'Pick an icon from the picker', ar: 'اختر أيقونة من المحدد' },
                        components: {
                          Field: '@/components/admin/IconPicker#IconPicker',
                        },
                      },
                    },
                    {
                      name: 'description',
                      type: 'text',
                      admin: { width: '40%' },
                    },
                  ],
                },
              ],
            },
          ],
        },

        // ---------- Tab 7: Geo & Map ----------
        {
          label: { en: 'Location & Map', ar: 'الموقع والخريطة' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'latitude',
                  type: 'number',
                  min: -90,
                  max: 90,
                  admin: { width: '50%' },
                },
                {
                  name: 'longitude',
                  type: 'number',
                  min: -180,
                  max: 180,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'mapZoom',
                  type: 'number',
                  defaultValue: 14,
                  min: 0,
                  max: 22,
                  admin: { width: '50%' },
                },
                {
                  name: 'addressLine',
                  type: 'text',
                  localized: true,
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },

        // ---------- Tab 8: Ratings & Reviews ----------
        {
          label: { en: 'Ratings & Reviews', ar: 'التقييمات والمراجعات' },
          fields: [ratingSummaryField(REVIEW_CRITERIA.project)],
        },
      ],
    },
  ],
}
