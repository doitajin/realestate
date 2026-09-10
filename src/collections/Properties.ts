import type { CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { PayloadAiPluginLexicalEditorFeature } from '@ai-stack/payloadcms'
import {
  deleteSuperAdminOnly,
  fieldInternalOnly,
  fieldAdminOnly,
  fieldWriteAdmin,
  isAdminOrAgent,
} from '@/access'
import { generatePropertySlug, setPropertyReferenceAndDates, enforceStatusTransition, syncPrimaryAgent, applyPropertyDefaults } from '@/hooks/property.hooks'
import { syncPropertyToQdrant } from '@/hooks/qdrant.hooks'
import { notifySavedSearchMatches } from '@/hooks/savedSearchAlerts'
import { writeAudit } from '@/lib/audit'
import { coerceRichText } from '@/lib/richtext'
import { ratingSummaryField } from '@/lib/reviewFields'
import { REVIEW_CRITERIA } from '@/lib/reviewShared'
import { collections as labels } from '@/i18n'

export const Properties: CollectionConfig = {
  slug: 'properties',
  labels: { singular: { en: labels["properties"].labels.singular.en, ar: labels["properties"].labels.singular.ar }, plural: { en: labels["properties"].labels.plural.en, ar: labels["properties"].labels.plural.ar } },
  admin: {
    useAsTitle: 'title',
    group: labels['properties'].group,
    defaultColumns: ['title', 'status', 'purpose', 'price', 'location', 'assignedAgent'],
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
    read: ({ req: { user } }) => {
      if (!user) return { status: { equals: 'published' }, visibility: { equals: 'public' } }
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'agent') return { assignedAgent: { equals: user.id } } as any
      return false
    },
    create: isAdminOrAgent,
    update: ({ req: { user } }) => {
      if (!user) return false
      if (user.role === 'super_admin' || user.role === 'admin') return true
      if (user.role === 'agent') return { assignedAgent: { equals: user.id } } as any
      return false
    },
    delete: deleteSuperAdminOnly,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [

        // ─── Tab 1: Property Listing ───────────────────────────────────
        {
          label: { en: 'Property Listing', ar: 'التدوين العقاري' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'title',
                  type: 'text',
                  label: { en: 'Listing Title', ar: 'عنوان التدوين' },
                  required: true,
                  localized: true,
                  index: true,
                  admin: {
                    width: '50%',
                    description: { en: 'The main headline shown to buyers and renters on the website. Make it descriptive — e.g. "Spacious 3-Bedroom Villa with Sea View in Muscat Hills".', ar: 'العنوان الرئيسي المعروض للمشترين والمستأجرين على الموقع. اجعله وصفياً — مثلاً "فيلا فسيحة من 3 غرف نوم مع إطلالة بحرية في مسقط هيلز".' },
                  },
                },
                {
                  name: 'shortTitle',
                  type: 'text',
                  label: { en: 'Short Display Name', ar: 'اسم العرض المختصر' },
                  localized: true,
                  admin: {
                    width: '50%',
                    description: { en: 'A shorter version used in search result cards and listing grids. Keep it under 40 characters.', ar: 'نسخة مختصرة تُستخدم في بطاقات نتائج البحث وقوائم التدوينات. اجعلها أقل من 40 حرفاً.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'slug',
                  type: 'text',
                  label: { en: 'URL Slug (Web Address)', ar: 'الرابط (عنوان الويب)' },
                  required: true,
                  unique: true,
                  index: true,
                  access: { create: fieldAdminOnly, update: fieldAdminOnly },
                  admin: {
                    width: '50%',
                    description: { en: 'Auto-generated from the title. Forms the web address for this listing (e.g. /properties/luxury-villa-muscat). Leave blank to auto-fill.', ar: 'يتم إنشاؤه تلقائياً من العنوان. يُشكّل عنوان الويب لهذا التدوين (مثل /properties/luxury-villa-muscat). اتركه فارغاً للتعبئة التلقائية.' },
                  },
                },
                {
                  name: 'externalReference',
                  type: 'text',
                  label: { en: 'External Reference / Portal ID', ar: 'المرجع الخارجي / معرف البوابة' },
                  index: true,
                  admin: {
                    width: '50%',
                    description: { en: 'Your agency internal code or portal ID (e.g. ORN12345, PROP-2024-001).', ar: 'الرمز الداخلي للوكالة أو معرف البوابة (مثل ORN12345، PROP-2024-001).' },
                  },
                },
              ],
            },
            {
              name: 'shortDescription',
              type: 'textarea',
              label: { en: 'Brief Summary', ar: 'ملخص موجز' },
              localized: true,
              admin: {
                description: { en: '1-2 sentence overview shown in search results and listing cards. This is the first text a buyer or renter reads — make it compelling.', ar: 'نظرة عامة من جملة أو جملتين تُعرض في نتائج البحث وبطاقات التدوين. هذا أول نص يقرؤه المشتري أو المستأجر — اجعله جذاباً.' },
              },
            },
            {
              name: 'description',
              type: 'richText',
              label: { en: 'Full Property Description', ar: 'الوصف الكامل للعقار' },
              localized: true,
              hooks: {
                beforeChange: [
                  ({ value }) => coerceRichText(value),
                ],
              },
              editor: lexicalEditor({
                features: ({ defaultFeatures }) => [
                  ...defaultFeatures,
                  PayloadAiPluginLexicalEditorFeature(),
                ],
              }),
              admin: {
                description: { en: 'Detailed write-up for the property dedicated page. Include highlights, features, location benefits, and any special selling points. Use the AI button to help draft or improve the text.', ar: 'وصف تفصيلي لصفحة العقار المخصصة. يتضمن أبرز المميزات والخصائص وفوائد الموقع وأي نقاط بيع خاصة. استخدم زر الذكاء الاصطناعي للمساعدة في صياغة النص أو تحسينه.' },
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'purpose',
                  type: 'select',
                  label: { en: 'Listing Purpose', ar: 'غرض التدوين' },
                  options: [
                    { label: { en: 'For Sale', ar: 'للبيع' }, value: 'sale' },
                    { label: { en: 'For Rent', ar: 'للإيجار' }, value: 'rent' },
                    { label: { en: 'For Lease (Long-Term)', ar: 'للتأجير طويل الأمد' }, value: 'lease' },
                  ],
                  defaultValue: 'sale',
                  required: true,
                  index: true,
                  admin: {
                    width: '50%',
                    description: { en: 'Is this property being sold, rented out, or offered on a long-term lease?', ar: 'هل هذا العقار معروض للبيع أم للإيجار أم للتأجير طويل الأمد؟' },
                  },
                },
                {
                  name: 'category',
                  type: 'select',
                  label: { en: 'Property Category', ar: 'فئة العقار' },
                  options: [
                    { label: { en: 'Residential (Home / Apartment)', ar: 'سكني (منزل / شقة)' }, value: 'residential' },
                    { label: { en: 'Commercial (Office / Shop / Warehouse)', ar: 'تجاري (مكتب / محل / مستودع)' }, value: 'commercial' },
                    { label: { en: 'Land / Plot', ar: 'أرض / قطعة' }, value: 'land' },
                  ],
                  index: true,
                  admin: {
                    width: '50%',
                    description: { en: 'The broad category this property falls under. This controls which additional fields appear on other tabs.', ar: 'الفئة العامة التي يقع تحتها هذا العقار. يتحكم في الحقول الإضافية التي تظهر في التبويبات الأخرى.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'propertyType',
                  type: 'relationship',
                  label: { en: 'Property Type', ar: 'نوع العقار' },
                  relationTo: 'property-types',
                  required: true,
                  index: true,
                  admin: {
                    width: '50%',
                    description: { en: 'Choose a specific property type (e.g. Apartment, Villa, Townhouse, Office, Shop). Types are managed in Catalog.', ar: 'اختر نوعاً محدداً للعقار (مثل شقة، فيلا، تاون هاوس، مكتب، محل). تُدار الأنواع في الكتالوج.' },
                  },
                },
                {
                  name: 'propertySubtype',
                  type: 'relationship',
                  label: { en: 'Property Sub-Type', ar: 'النوع الفرعي للعقار' },
                  relationTo: 'property-subtypes',
                  index: true,
                  filterOptions: ({ data }) =>
                    data?.propertyType ? { parentType: { equals: data.propertyType } } : true,
                  admin: {
                    width: '50%',
                    description: { en: 'A more specific classification (e.g. Studio, Penthouse, Corner Unit). Options update based on the selected Property Type above.', ar: 'تصنيف أكثر تحديداً (مثل ستوديو، بنتهاوس، وحدة زاوية). تتحدث الخيارات بناءً على نوع العقار المحدد أعلاه.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'listingCategory',
                  type: 'select',
                  label: { en: 'Listing Promotion Tier', ar: 'مستوى ترويج التدوين' },
                  options: [
                    { label: { en: 'Standard — Regular listing', ar: 'عادي — تدوين اعتيادي' }, value: 'standard' },
                    { label: { en: 'Featured — Highlighted on search results', ar: 'مميز — مبرز في نتائج البحث' }, value: 'featured' },
                    { label: { en: 'Premium — Top placement across the site', ar: 'مميز جداً — أعلى مرتبة في الموقع' }, value: 'premium' },
                    { label: { en: 'New Launch — Just released or off-plan', ar: 'إطلاق جديد — تم إصداره للتو أو على المخطط' }, value: 'new_launch' },
                  ],
                  defaultValue: 'standard',
                  admin: {
                    width: '50%',
                    description: { en: 'Controls how prominently this listing is displayed. Featured and Premium listings appear higher in search results.', ar: 'يتحكم في مدى بروز عرض هذا التدوين. تظهر التدوينات المميزة والمميزة جداً في مراتب أعلى في نتائج البحث.' },
                  },
                },
                {
                  name: 'listingSource',
                  type: 'select',
                  label: { en: 'How Was This Listing Added?', ar: 'كيف تمت إضافة هذا التدوين؟' },
                  options: [
                    { label: { en: 'Website — Added through the website', ar: 'الموقع — تمت الإضافة عبر الموقع' }, value: 'website' },
                    { label: { en: 'Agent — Added by an agent', ar: 'وكيل — أضافه وكيل' }, value: 'agent' },
                    { label: { en: 'Import — Imported from a data file', ar: 'استيراد — تم استيراده من ملف بيانات' }, value: 'import' },
                    { label: { en: 'Portal — Sourced from a property portal', ar: 'بوابة — مصدره بوابة عقارية' }, value: 'portal' },
                  ],
                  defaultValue: 'website',
                  admin: {
                    width: '50%',
                    description: { en: 'Records where this listing originated. Useful for tracking which channels generate the most listings.', ar: 'يسجل مصدر هذا التدوين. مفيد لتتبع القنوات التي تولد أكبر عدد من التدوينات.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'status',
                  type: 'select',
                  label: { en: 'Listing Status', ar: 'حالة التدوين' },
                  options: [
                    { label: { en: 'Draft — Not yet submitted', ar: 'مسودة — لم تُرسل بعد' }, value: 'draft' },
                    { label: { en: 'Pending Review — Awaiting approval', ar: 'قيد المراجعة — في انتظار الموافقة' }, value: 'pending_review' },
                    { label: { en: 'Approved — Ready to publish', ar: 'معتمد — جاهز للنشر' }, value: 'approved' },
                    { label: { en: 'Published — Live on the website', ar: 'منشور — معروض على الموقع' }, value: 'published' },
                    { label: { en: 'Reserved — Held for a buyer or renter', ar: 'محجوز — محفوظ لمشتر أو مستأجر' }, value: 'reserved' },
                    { label: { en: 'Sold — Property has been sold', ar: 'مباع — تم بيع العقار' }, value: 'sold' },
                    { label: { en: 'Rented — Property is now rented', ar: 'مؤجر — العقار مؤجر الآن' }, value: 'rented' },
                    { label: { en: 'Leased — Property is leased out', ar: 'مؤجر طويل الأمد — العقار مؤجر بعقد طويل' }, value: 'leased' },
                    { label: { en: 'Withdrawn — Removed from market', ar: 'مسحوب — تمت إزالته من السوق' }, value: 'withdrawn' },
                    { label: { en: 'Expired — Listing has expired', ar: 'منتهي الصلاحية — انتهت صلاحية التدوين' }, value: 'expired' },
                    { label: { en: 'Rejected — Did not pass review', ar: 'مرفوض — لم يجتز المراجعة' }, value: 'rejected' },
                    { label: { en: 'Archived — Closed, no longer active', ar: 'مؤرشف — مغلق، لم يعد نشطاً' }, value: 'archived' },
                  ],
                  defaultValue: 'draft',
                  required: true,
                  index: true,
                  access: { create: fieldAdminOnly, update: fieldAdminOnly },
                  admin: {
                    width: '50%',
                    description: { en: 'The current stage of this listing in the workflow. Only admins can change the status. Start with "Draft" and submit for review.', ar: 'المرحلة الحالية لهذا التدوين في سير العمل. يمكن للمشرفين فقط تغيير الحالة. ابدأ بـ "مسودة" وأرسل للمراجعة.' },
                  },
                },
                {
                  name: 'visibility',
                  type: 'select',
                  label: { en: 'Who Can See This Listing?', ar: 'من يمكنه رؤية هذا التدوين؟' },
                  options: [
                    { label: { en: 'Public — Visible to everyone on the website', ar: 'عام — مرئي للجميع على الموقع' }, value: 'public' },
                    { label: { en: 'Private — Hidden from public search', ar: 'خاص — مخفي من البحث العام' }, value: 'private' },
                  ],
                  defaultValue: 'public',
                  required: true,
                  admin: {
                    width: '50%',
                    description: { en: 'Set to "Private" to hide this listing from the public website while keeping it accessible internally.', ar: 'اضبط على "خاص" لإخفاء هذا التدوين من الموقع العام مع إبقائه متاحاً داخلياً.' },
                  },
                },
              ],
            },
            {
              name: 'internalTitle',
              type: 'text',
              label: { en: 'Internal Reference Title (Staff Only)', ar: 'عنوان المرجع الداخلي (للموظفين فقط)' },
              access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
              admin: {
                description: { en: 'An internal nickname or code used by staff only — never shown publicly. Useful for quick identification in the admin panel.', ar: 'اسم مستعار أو رمز داخلي يستخدمه الموظفون فقط — لا يُعرض علناً أبداً. مفيد للتعرف السريع في لوحة الإدارة.' },
              },
            },
          ],
        },

        // ─── Tab 2: Price & Costs ──────────────────────────────────────
        {
          label: { en: 'Price & Costs', ar: 'السعر والتكاليف' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'price',
                  type: 'number',
                  label: { en: 'Asking Price ', ar: 'سعر الطلب ' },
                  required: true,
                  index: true,
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'The listed sale or rent price. The currency is set globally in Site Settings (Currency tab). For rentals, this is the price per period (see "Price is Per" below).', ar: 'سعر البيع أو الإيجار المدرج. تُحدد العملة عالمياً في إعدادات الموقع (تبويب العملة). للإيجارات، هذا هو السعر لكل فترة (انظر "السعر لكل" أدناه).' },
                  },
                },
                {
                  name: 'priceType',
                  type: 'select',
                  label: { en: 'Price Negotiability', ar: 'قابلية التفاوض على السعر' },
                  options: [
                    { label: { en: 'Fixed — Non-negotiable price', ar: 'ثابت — سعر غير قابل للتفاوض' }, value: 'fixed' },
                    { label: { en: 'Negotiable — Open to offers', ar: 'قابل للتفاوض — مفتوح للعروض' }, value: 'negotiable' },
                    { label: { en: 'On Request — Contact agent for price', ar: 'عند الطلب — تواصل مع الوكيل للسعر' }, value: 'on_request' },
                  ],
                  defaultValue: 'fixed',
                  admin: {
                    width: '50%',
                    description: { en: 'Is the asking price firm, or is there room to negotiate? "On Request" hides the price and prompts buyers to contact the agent.', ar: 'هل سعر الطلب ثابت أم هناك مجال للتفاوض؟ "عند الطلب" يخفي السعر ويدعو المشترين للتواصل مع الوكيل.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'pricePeriod',
                  type: 'select',
                  label: { en: 'Price is Per...', ar: 'السعر لكل...' },
                  options: [
                    { label: { en: 'Total (One-time / Full price)', ar: 'الإجمالي (دفعة واحدة / السعر الكامل)' }, value: 'total' },
                    { label: { en: 'Daily', ar: 'يومياً' }, value: 'daily' },
                    { label: { en: 'Weekly', ar: 'أسبوعياً' }, value: 'weekly' },
                    { label: { en: 'Monthly', ar: 'شهرياً' }, value: 'monthly' },
                    { label: { en: 'Quarterly (every 3 months)', ar: 'ربع سنوي (كل 3 أشهر)' }, value: 'quarterly' },
                    { label: { en: 'Half Yearly (every 6 months)', ar: 'نصف سنوي (كل 6 أشهر)' }, value: 'half_yearly' },
                    { label: { en: 'Yearly / Annual', ar: 'سنوياً' }, value: 'yearly' },
                  ],
                  defaultValue: 'total',
                  admin: {
                    width: '50%',
                    description: { en: 'For rentals — is the price above per month, per year, etc.? For sales, keep as "Total".', ar: 'للإيجارات — هل السعر أعلاه شهرياً، سنوياً، إلخ؟ للبيع، أبقِ "الإجمالي".' },
                  },
                },
                {
                  name: 'originalPrice',
                  type: 'number',
                  label: { en: 'Original / Previous Price ', ar: 'السعر الأصلي / السابق ' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'The price before any reduction. If set, the website may show a "Price Reduced" badge or strikethrough original price.', ar: 'السعر قبل أي تخفيض. إذا تم تعيينه، قد يعرض الموقع شارة "تم تخفيض السعر" أو السعر الأصلي يتوسطه خط.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'minimumPrice',
                  type: 'number',
                  label: { en: 'Minimum Acceptable Price ', ar: 'الحد الأدنى للسعر المقبول ' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'The lowest price the seller or agent will accept. This is internal — never shown publicly. Used by agents during negotiations.', ar: 'أقل سعر يقبله البائع أو الوكيل. هذا داخلي — لا يُعرض علناً أبداً. يستخدمه الوكلاء أثناء التفاوض.' },
                  },
                },
                {
                  name: 'depositAmount',
                  type: 'number',
                  label: { en: 'Security Deposit ', ar: 'عربون الأمان ' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'The refundable security deposit amount required, typically for rental properties.', ar: 'مبلغ عربون الأمان القابل للاسترداد المطلوب، عادةً للعقارات المؤجرة.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'serviceCharge',
                  type: 'number',
                  label: { en: 'Annual Service Charge (/year)', ar: 'رسوم الخدمة السنوية (/سنة)' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'Yearly community or building service fee charged to the owner — covers shared area maintenance, security, landscaping etc.', ar: 'رسوم خدمة المجتمع أو المبنى السنوية التي يتحملها المالك — تشمل صيانة المناطق المشتركة والأمن والتنسيق landscaping إلخ.' },
                  },
                },
                {
                  name: 'maintenanceFee',
                  type: 'number',
                  label: { en: 'Annual Maintenance Fee (/year)', ar: 'رسوم الصيانة السنوية (/سنة)' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'Annual fee paid to building management for maintaining common areas and facilities.', ar: 'الرسوم السنوية المدفوعة لإدارة المبنى لصيانة المناطق والمرافق المشتركة.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'hoaFee',
                  type: 'number',
                  label: { en: 'Homeowners Association (HOA) Fee (/year)', ar: 'رسوم جمعية مالكي المنازل (/سنة)' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'Annual HOA or community management fee. Covers shared amenities management in gated communities and master developments.', ar: 'رسوم جمعية المالكين أو إدارة المجتمع السنوية. تشمل إدارة المرافق المشتركة في المجتمعات المسوّرة والمشاريع الكبرى.' },
                  },
                },
                {
                  name: 'commissionAmount',
                  type: 'number',
                  label: { en: 'Agent Commission (Staff Only)', ar: 'عمولة الوكيل (للموظفين فقط)' },
                  min: 0,
                  access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
                  admin: {
                    width: '50%',
                    description: { en: 'The commission earned by the agent on this listing. Visible to staff only — never shown publicly.', ar: 'العمولة التي يحققها الوكيل على هذا التدوين. مرئية للموظفين فقط — لا تُعرض علناً.' },
                  },
                },
              ],
            },
            {
              name: 'commissionType',
              type: 'select',
              label: { en: 'Commission Type (Staff Only)', ar: 'نوع العمولة (للموظفين فقط)' },
              options: [
                { label: { en: 'Fixed Amount ', ar: 'مبلغ ثابت ' }, value: 'fixed' },
                { label: { en: 'Percentage of Sale Price (%)', ar: 'نسبة من سعر البيع (%)' }, value: 'percent' },
              ],
              defaultValue: 'fixed',
              access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
              admin: {
                width: '50%',
                description: { en: 'Is the commission a fixed amount or a percentage of the sale/rent price?', ar: 'هل العمولة مبلغ ثابت أم نسبة من سعر البيع/الإيجار؟' },
              },
            },
          ],
        },

        // ─── Tab 3: Location & Address ─────────────────────────────────
        {
          label: { en: 'Location & Address', ar: 'الموقع والعنوان' },
          fields: [
            {
              name: 'location',
              type: 'relationship',
              label: { en: 'Area / District', ar: 'المنطقة / الحي' },
              relationTo: 'locations',
              required: true,
              index: true,
              admin: {
                description: { en: 'Select the general area or district where this property is located. Locations are managed in the Catalog section.', ar: 'اختر المنطقة العامة أو الحي حيث يقع هذا العقار. تُدار المواقع في قسم الكتالوج.' },
              },
            },
            {
              type: 'collapsible',
              label: { en: 'Full Address Details (expand to fill in)', ar: 'تفاصيل العنوان الكامل (وسّع ليتم ملؤها)' },
              admin: { initCollapsed: false },
              fields: [
                {
                  name: 'address',
                  type: 'group',
                  label: { en: 'Address Breakdown', ar: 'تفصيل العنوان' },
                  fields: [
                    { name: 'country', type: 'text', label: { en: 'Country', ar: 'الدولة' }, admin: { description: { en: 'e.g. Oman', ar: 'مثل عُمان' } } },
                    { name: 'governorate', type: 'text', label: { en: 'Governorate', ar: 'المحافظة' }, admin: { description: { en: 'e.g. Muscat, Dhofar, North Al Batinah', ar: 'مثل مسقط، ظفار، شمال الباطنة' } } },
                    { name: 'wilayat', type: 'text', label: { en: 'Wilayat (Province / District)', ar: 'الولاية (المحافظة / الحي)' }, admin: { description: { en: 'e.g. Seeb, Mutrah, Bawshar', ar: 'مثل سيب، مطرح، بوشر' } } },
                    { name: 'city', type: 'text', label: { en: 'City', ar: 'المدينة' }, admin: { description: { en: 'e.g. Muscat, Salalah, Sohar', ar: 'مثل مسقط، صلالة، صحار' } } },
                    { name: 'area', type: 'text', label: { en: 'Neighbourhood / Area Name', ar: 'اسم الحي / المنطقة' }, admin: { description: { en: 'e.g. Madinat Al Sultan Qaboos, Al Khuwair, Qurum', ar: 'مثل مدينة السلطان قابوس، الخوير، قرم' } } },
                    { name: 'neighborhood', type: 'text', label: { en: 'Sub-Area / Street District', ar: 'المنطقة الفرعية / حي الشارع' }, admin: { description: { en: 'A more specific local area within the neighbourhood', ar: 'منطقة محلية أكثر تحديداً داخل الحي' } } },
                    { name: 'street', type: 'text', label: { en: 'Street Name', ar: 'اسم الشارع' }, admin: { description: { en: 'Road or street name the property is on', ar: 'اسم الطريق أو الشارع الذي يقع عليه العقار' } } },
                    { name: 'buildingName', type: 'text', label: { en: 'Building or Complex Name', ar: 'اسم المبنى أو المجمع' }, admin: { description: { en: 'e.g. Al Mouj Tower, Muscat Hills Residences', ar: 'مثل برج المعالم، مسقط هيلز ريزيدنس' } } },
                    { name: 'buildingNumber', type: 'text', label: { en: 'Building Number', ar: 'رقم المبنى' }, admin: { description: { en: 'Official building or villa number', ar: 'رقم المبنى أو الفيلا الرسمي' } } },
                    { name: 'floorNumber', type: 'text', label: { en: 'Floor Number', ar: 'رقم الطابق' }, admin: { description: { en: 'Which floor the unit is on (e.g. Floor 5, Ground, Mezzanine)', ar: 'الطابق الذي تقع عليه الوحدة (مثل الطابق 5، الأرضي، الميزانين)' } } },
                    { name: 'unitNumber', type: 'text', label: { en: 'Unit / Apartment Number', ar: 'رقم الوحدة / الشقة' }, admin: { description: { en: 'The specific apartment or office unit number (e.g. Apt 302, Unit B-12)', ar: 'رقم الشقة أو المكتب المحدد (مثل شقة 302، وحدة ب-12)' } } },
                    { name: 'postalCode', type: 'text', label: { en: 'Postal Code / P.O. Box', ar: 'الرمز البريدي / ص.ب' }, admin: { description: { en: 'Postal code or P.O. Box number if applicable', ar: 'الرمز البريدي أو رقم ص.ب إن وجد' } } },
                    { name: 'landmark', type: 'text', label: { en: 'Nearest Landmark', ar: 'أقرب معلم' }, admin: { description: { en: 'Well-known nearby place to help locate the property (e.g. Near Al Araimi Boulevard)', ar: 'مكان قريب معروف لمساعدة في تحديد موقع العقار (مثل قرب بوليفارد العريبي)' } } },
                    { name: 'addressLine', type: 'text', label: { en: 'Full Address (Single Line)', ar: 'العنوان الكامل (سطر واحد)' }, localized: true, admin: { description: { en: 'The complete address written as one readable line — shown on the property page.', ar: 'العنوان الكامل مكتوب كسطر واحد مقروء — يُعرض على صفحة العقار.' } } },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'latitude',
                  type: 'number',
                  label: { en: 'Map Latitude (GPS)', ar: 'خط عرض الخريطة (GPS)' },
                  min: -90,
                  max: 90,
                  admin: {
                    width: '50%',
                    description: { en: 'GPS latitude coordinate — the North/South position (e.g. 23.588). Use the map picker below to fill this automatically.', ar: 'إحداثي خط العرض GPS — الموضع الشمالي/الجنوبي (مثل 23.588). استخدم محدد الخريطة أدناه لملئه تلقائياً.' },
                  },
                },
                {
                  name: 'longitude',
                  type: 'number',
                  label: { en: 'Map Longitude (GPS)', ar: 'خط طول الخريطة (GPS)' },
                  min: -180,
                  max: 180,
                  admin: {
                    width: '50%',
                    description: { en: 'GPS longitude coordinate — the East/West position (e.g. 58.382). Use the map picker below to fill this automatically.', ar: 'إحداثي خط الطول GPS — الموضع الشرقي/الغربي (مثل 58.382). استخدم محدد الخريطة أدناه لملئه تلقائياً.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'mapZoom',
                  type: 'number',
                  label: { en: 'Map Zoom Level', ar: 'مستوى تكبير الخريطة' },
                  min: 0,
                  max: 22,
                  admin: {
                    width: '50%',
                    description: { en: 'How close the map zooms in on the property pin. 14 = street level (recommended), 10 = city level, 17 = building level.', ar: 'مدى قرب تكبير الخريطة على الدبوس. 14 = مستوى الشارع (موصى به)، 10 = مستوى المدينة، 17 = مستوى المبنى.' },
                  },
                },
                {
                  name: 'locationPrecision',
                  type: 'select',
                  label: { en: 'Show Exact Location on Map?', ar: 'إظهار الموقع الدقيق على الخريطة؟' },
                  options: [
                    { label: { en: 'Exact — Show precise pin on map', ar: 'دقيق — إظهار الدبوس الدقيق على الخريطة' }, value: 'exact' },
                    { label: { en: 'Approximate — Blur the pin location slightly', ar: 'تقريبي — ضبابية موقع الدبوس قليلاً' }, value: 'approximate' },
                    { label: { en: 'Hidden — Do not show map', ar: 'مخفي — عدم إظهار الخريطة' }, value: 'hidden' },
                  ],
                  defaultValue: 'exact',
                  admin: {
                    width: '50%',
                    description: { en: 'Controls whether the exact property location is shown to the public. Use "Approximate" for privacy-sensitive listings.', ar: 'يتحكم في ما إذا كان الموقع الدقيق للعقار معروضاً للجمهور. استخدم "تقريبي" للتدوينات الحساسة للخصوصية.' },
                  },
                },
              ],
            },
            {
              name: 'locationPicker',
              type: 'ui',
              admin: {
                components: {
                  Field: {
                    path: '@/components/admin/PropertyLocationPicker#PropertyLocationPicker',
                  },
                },
              },
            },
          ],
        },

        // ─── Tab 4: Property Size ──────────────────────────────────────
        {
          label: { en: 'Property Size', ar: 'حجم العقار' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'area',
                  type: 'number',
                  label: { en: 'Total Land / Plot Area', ar: 'المساحة الإجمالية للأرض / قطعة الأرض' },
                  min: 0,
                  index: true,
                  admin: {
                    width: '50%',
                    description: { en: 'The total land area including garden, yard, and outdoor space — the overall footprint of the property.', ar: 'المساحة الإجمالية للأرض بما في ذلك الحديقة والفناء والمساحة الخارجية — البصمة الإجمالية للعقار.' },
                  },
                },
                {
                  name: 'builtUpArea',
                  type: 'number',
                  label: { en: 'Built-Up Area (BUA)', ar: 'المساحة المبنية' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'All indoor enclosed space including walls and corridors. This is the most commonly advertised size.', ar: 'جميع المساحات الداخلية المغلقة بما في ذلك الجدران والممرات. هذه المساحة الأكثر شيوعاً في الإعلانات.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'carpetArea',
                  type: 'number',
                  label: { en: 'Usable Floor Area (Carpet Area)', ar: 'مساحة الأرض القابلة للاستخدام' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'The actual indoor area you can walk on — excludes wall thickness. This is the usable living space.', ar: 'المساحة الداخلية الفعلية التي يمكنك المشي عليها — لا تشمل سماكة الجدران. هذه مساحة المعيشة القابلة للاستخدام.' },
                  },
                },
                {
                  name: 'saleableArea',
                  type: 'number',
                  label: { en: 'Saleable / Chargeable Area', ar: 'المساحة القابلة للبيع / الخاضعة للرسوم' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'The area used to calculate the price. May include a proportional share of common areas in some buildings.', ar: 'المساحة المستخدمة لحساب السعر. قد تشمل حصة متناسبة من المناطق المشتركة في بعض المباني.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'plotArea',
                  type: 'number',
                  label: { en: 'Plot / Land Size', ar: 'حجم قطعة الأرض / الأرض' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'The size of the land parcel only — without any buildings on it. Mainly relevant for villas, townhouses, and land listings.', ar: 'حجم قطعة الأرض فقط — بدون أي مبانٍ عليها. ذات صلة بشكل رئيسي بالفلل والتاون هاوس وتدوينات الأراضي.' },
                  },
                },
                {
                  name: 'balconyArea',
                  type: 'number',
                  label: { en: 'Balcony Area', ar: 'مساحة الشرف' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'Total area of all balconies attached to this unit.', ar: 'المساحة الإجمالية لجميع الشرفات المرفقة بهذه الوحدة.' },
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'terraceArea',
                  type: 'number',
                  label: { en: 'Terrace / Roof Terrace Area', ar: 'مساحة الشرفة / سطح الشرفة' },
                  min: 0,
                  admin: {
                    width: '50%',
                    description: { en: 'Area of any terrace or rooftop outdoor space included with this property.', ar: 'مساحة أي شرفة أو مساحة خارجية على السطح مرفقة بهذا العقار.' },
                  },
                },
                {
                  name: 'areaUnit',
                  type: 'select',
                  label: { en: 'Area Measurement Unit', ar: 'وحدة قياس المساحة' },
                  options: [
                    { label: { en: 'Square Metres (sqm) — International standard', ar: 'أمتار مربعة (م²) — المعيار الدولي' }, value: 'sqm' },
                    { label: { en: 'Square Feet (sqft)', ar: 'قدم مربع (ق²)' }, value: 'sqft' },
                  ],
                  defaultValue: 'sqm',
                  admin: {
                    width: '50%',
                    description: { en: 'Are all the sizes above in square metres or square feet? This applies to all area fields on this tab.', ar: 'هل جميع الأحجام أعلاه بالأمتار المربعة أم بالقدم المربع؟ ينطبق على جميع حقول المساحة في هذا التبويب.' },
                  },
                },
              ],
            },
          ],
        },

        // ─── Tab 5: Rooms & Spaces ─────────────────────────────────────
        {
          label: { en: 'Rooms & Spaces', ar: 'الغرف والمساحات' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'bedrooms', type: 'number', label: { en: 'Bedrooms', ar: 'غرف النوم' }, min: 0, index: true, admin: { width: '50%', description: { en: 'Total number of bedrooms. Enter 0 for studios.', ar: 'إجمالي عدد غرف النوم. أدخل 0 للاستوديوهات.' } } },
                { name: 'masterBedrooms', type: 'number', label: { en: 'Master Bedrooms (with En-Suite)', ar: 'غرف النوم الرئيسية (مع حمام داخلي)' }, min: 0, admin: { width: '50%', description: { en: 'Number of bedrooms that have their own attached bathroom.', ar: 'عدد غرف النوم التي لها حمام خاص مرفق.' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'bathrooms', type: 'number', label: { en: 'Bathrooms', ar: 'الحمامات' }, min: 0, index: true, admin: { width: '50%', description: { en: 'Total number of full bathrooms (with shower or bathtub).', ar: 'إجمالي عدد الحمامات الكاملة (مع دش أو حوض استحمام).' } } },
                { name: 'guestBathrooms', type: 'number', label: { en: 'Guest Bathrooms / Powder Rooms', ar: 'حمامات الضيوف / غرف الغسيل' }, min: 0, admin: { width: '50%', description: { en: 'Half-bathrooms or WC-only rooms for guests (no shower or bath).', ar: 'حمامات نصفية أو غرف WC فقط للضيوف (بدون دش أو حوض استحمام).' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'livingRooms', type: 'number', label: { en: 'Living / Reception Rooms', ar: 'غرف المعيشة / الاستقبال' }, min: 0, admin: { width: '50%', description: { en: 'Number of living, lounge, or sitting rooms.', ar: 'عدد غرف المعيشة أو الصالون أو الجلوس.' } } },
                { name: 'diningRooms', type: 'number', label: { en: 'Dining Rooms', ar: 'غرف الطعام' }, min: 0, admin: { width: '50%', description: { en: 'Number of separate formal dining rooms.', ar: 'عدد غرف الطعام الرسمية المنفصلة.' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'kitchens', type: 'number', label: { en: 'Kitchens', ar: 'المطابخ' }, min: 0, admin: { width: '50%', description: { en: 'Number of kitchen spaces (main kitchen + additional if any).', ar: 'عدد مساحات المطبخ (المطبخ الرئيسي + الإضافي إن وُجد).' } } },
                { name: 'maidRooms', type: 'number', label: { en: "Maid's / Helper Rooms", ar: 'غرف الخادمة / المساعد' }, min: 0, admin: { width: '50%', description: { en: "Number of separate maid's or helper accommodation rooms.", ar: 'عدد غرف إقامة الخادمة أو المساعد المنفصلة.' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'maidBathrooms', type: 'number', label: { en: "Maid's Bathrooms", ar: 'حمامات الخادمة' }, min: 0, admin: { width: '50%', description: { en: "Number of bathrooms attached to the maid's room(s).", ar: 'عدد الحمامات المرفقة بغرفة (غرف) الخادمة.' } } },
                { name: 'studyRooms', type: 'number', label: { en: 'Study / Home Office Rooms', ar: 'غرف الدراسة / العمل من المنزل' }, min: 0, admin: { width: '50%', description: { en: 'Dedicated study or home office rooms.', ar: 'غرف الدراسة أو العمل من المنزل المخصصة.' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'storageRooms', type: 'number', label: { en: 'Storage Rooms / Storerooms', ar: 'غرف التخزين / المخازن' }, min: 0, admin: { width: '50%', description: { en: 'Number of dedicated storage, utility, or storerooms.', ar: 'عدد غرف التخزين أو المرافق أو المخازن المخصصة.' } } },
                { name: 'laundryRooms', type: 'number', label: { en: 'Laundry / Utility Rooms', ar: 'غرف الغسيل / المرافق' }, min: 0, admin: { width: '50%', description: { en: 'Separate laundry or utility rooms (not laundry areas within bathrooms).', ar: 'غرف الغسيل أو المرافق المنفصلة (ليست مناطق الغسيل داخل الحمامات).' } } },
              ],
            },
            {
              name: 'parkingSpaces',
              type: 'number',
              label: { en: 'Parking Spaces (for This Unit)', ar: 'مواقف السيارات (لهذه الوحدة)' },
              min: 0,
              admin: { description: { en: 'Number of dedicated parking bays or garage spaces included with this property unit.', ar: 'عدد مواقف السيارات المخصصة أو مساحات المرآب المرفقة بهذه الوحدة العقارية.' } },
            },
            {
              type: 'collapsible',
              label: { en: 'Commercial Spaces (shown for Commercial properties only)', ar: 'المساحات التجارية (تُعرض للعقارات التجارية فقط)' },
              admin: { initCollapsed: true, condition: (data) => data?.category === 'commercial' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'officeRooms', type: 'number', label: { en: 'Private Office Rooms', ar: 'غرف المكاتب الخاصة' }, min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: { en: 'Number of enclosed private office rooms.', ar: 'عدد غرف المكاتب الخاصة المغلقة.' } } },
                    { name: 'retailArea', type: 'number', label: { en: 'Retail / Shop Floor Area (sqm)', ar: 'مساحة أرض التجزئة / المحل (م²)' }, min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: { en: 'Total retail or shop floor space available to customers.', ar: 'إجمالي مساحة أرض التجزئة أو المحل المتاحة للعملاء.' } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'warehouseArea', type: 'number', label: { en: 'Warehouse / Storage Area (sqm)', ar: 'مساحة المستودع / التخزين (م²)' }, min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: { en: 'Total warehouse or back-of-house storage space.', ar: 'إجمالي مساحة المستودع أو التخزين الخلفي.' } } },
                    { name: 'showroomArea', type: 'number', label: { en: 'Showroom / Display Area (sqm)', ar: 'مساحة صالة العرض / العرض (م²)' }, min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: { en: 'Dedicated showroom or display floor space.', ar: 'مساحة صالة العرض أو أرضية العرض المخصصة.' } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'loadingBays', type: 'number', label: { en: 'Loading Bays / Docks', ar: 'رصيف التحميل / الأرصفة' }, min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: { en: 'Number of truck or van loading bays for deliveries.', ar: 'عدد أرصفة تحميل الشاحنات أو الفانات للتوصيلات.' } } },
                    { name: 'ceilingHeight', type: 'number', label: { en: 'Internal Ceiling Height (metres)', ar: 'ارتفاع السقف الداخلي (أمتار)' }, min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: { en: 'Clear internal ceiling height in metres — important for warehouses and showrooms.', ar: 'ارتفاع السقف الداخلي الصافي بالأمتار — مهم للمستودعات وصالات العرض.' } } },
                  ],
                },
                { name: 'powerCapacity', type: 'number', label: { en: 'Power / Electrical Capacity (kW)', ar: 'القدرة / السعة الكهربائية (كيلوواط)' }, min: 0, admin: { condition: (data) => data?.category === 'commercial', description: { en: 'Available electrical supply capacity in kilowatts. Important for factories, restaurants, and data-intensive businesses.', ar: 'القدرة المتاحة للتزويد الكهربائي بالكيلوواط. مهم للمصانع والمطاعم والأعمال كثيفة البيانات.' } } },
              ],
            },
            {
              type: 'collapsible',
              label: { en: 'Land Details (shown for Land / Plot properties only)', ar: 'تفاصيل الأرض (تُعرض للعقارات الأرض / القطع فقط)' },
              admin: { initCollapsed: true, condition: (data) => data?.category === 'land' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'plotNumber', type: 'text', label: { en: 'Plot / Parcel Number', ar: 'رقم قطعة الأرض / القسيمة' }, admin: { condition: (data) => data?.category === 'land', width: '50%', description: { en: 'The official government-assigned plot or parcel number from the title deed.', ar: 'رقم قطعة الأرض أو القسيمة المعين من الحكومة من سند الملكية.' } } },
                    {
                      name: 'landUse',
                      type: 'select',
                      label: { en: 'Permitted Land Use', ar: 'الاستخدام المسموح للأرض' },
                      options: [
                        { label: { en: 'Residential — Homes and apartments', ar: 'سكني — المنازل والشقق' }, value: 'residential' },
                        { label: { en: 'Commercial — Offices and retail', ar: 'تجاري — المكاتب والتجزئة' }, value: 'commercial' },
                        { label: { en: 'Industrial — Factories and warehouses', ar: 'صناعي — المصانع والمستودعات' }, value: 'industrial' },
                        { label: { en: 'Agricultural — Farming use', ar: 'زراعي — للاستخدام الزراعي' }, value: 'agricultural' },
                        { label: { en: 'Mixed Use — Multiple permitted uses', ar: 'استخدام مختلط — استخدامات متعددة مسموحة' }, value: 'mixed_use' },
                      ],
                      admin: { condition: (data) => data?.category === 'land', width: '50%', description: { en: 'What the land is officially approved and zoned for by the municipality.', ar: 'ما الذي تم 승인 وتصنيف الأرض له رسمياً من البلدية.' } },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'zoning', type: 'text', label: { en: 'Zoning Classification Code', ar: 'رمز تصنيف الاستخدام' }, admin: { condition: (data) => data?.category === 'land', width: '50%', description: { en: 'Town planning zone code assigned by the municipality (e.g. R1, C2, I3).', ar: 'رمز منطقة التخطيط العمراني المعين من البلدية (مثل R1، C2، I3).' } } },
                    { name: 'frontage', type: 'number', label: { en: 'Road Frontage (metres)', ar: 'واجه الطريق (أمتار)' }, min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: { en: 'Width of the plot along the road frontage. Wider frontage is generally more valuable.', ar: 'عرض قطعة الأرض على طول واجهة الطريق. الواجهة الأعرض عادةً أكثر قيمة.' } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'depth', type: 'number', label: { en: 'Plot Depth (metres)', ar: 'عمق قطعة الأرض (أمتار)' }, min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: { en: 'Depth of the land measured from front to back (perpendicular to the road).', ar: 'عمق الأرض مقاساً من الأمام إلى الخلف (عمودي على الطريق).' } } },
                    { name: 'roadWidth', type: 'number', label: { en: 'Adjoining Road Width (metres)', ar: 'عرض الطريق المجاور (أمتار)' }, min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: { en: 'Width of the road or street directly adjacent to the plot.', ar: 'عرض الطريق أو الشارع المجاور مباشرة لقطعة الأرض.' } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'numberOfRoads', type: 'number', label: { en: 'Number of Road-Facing Sides', ar: 'عدد الجوانب المواجهة للطريق' }, min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: { en: 'How many sides of the plot face a public road. Corner plots facing 2+ roads are typically more valuable.', ar: 'كم جانب من قطعة الأرض يواجه طريقاً عاماً. القطع الزاوية المواجهة لـ 2+ طرق عادةً أكثر قيمة.' } } },
                    { name: 'cornerPlot', type: 'checkbox', label: { en: 'Corner Plot?', ar: 'قطعة زاوية؟' }, admin: { condition: (data) => data?.category === 'land', width: '50%', description: { en: 'Tick if this plot sits on a street corner (two road-facing sides). Corner plots command a premium.', ar: 'حدد إذا كانت قطعة الأرض تقع على زاوية الشارع (جانبان مواجهان للطريق). القطع الزاوية تحمل علاوة.' } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'buildableArea', type: 'number', label: { en: 'Buildable / Construction Area (sqm)', ar: 'مساحة قابلة للبناء / التشييد (م²)' }, min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: { en: 'The area of the plot you are actually permitted to build on (after setbacks and municipality restrictions).', ar: 'مساحة قطعة الأرض المسموح لك بالبناء عليها فعلياً (بعد الارتدادات وقيود البلدية).' } } },
                    { name: 'far', type: 'number', label: { en: 'Floor Area Ratio (FAR)', ar: 'نسبة المساحة الأرضية (FAR)' }, min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: { en: 'The ratio of total built-up area allowed vs. the plot size — set by the municipality. e.g. FAR 2 on 500sqm = you can build 1,000sqm total.', ar: 'نسبة إجمالي المساحة المبنية المسموحة مقابل حجم قطعة الأرض — تحددها البلدية. مثلاً FAR 2 على 500م² = يمكنك بناء 1000م² إجمالي.' } } },
                  ],
                },
                { name: 'allowedFloors', type: 'number', label: { en: 'Maximum Floors Permitted', ar: 'الحد الأقصى للطوابق المسموحة' }, min: 0, admin: { condition: (data) => data?.category === 'land', description: { en: 'The maximum number of floors (storeys) that the planning authority allows on this plot.', ar: 'الحد الأقصى لعدد الطوابق (الطبقات) الذي تسمح به سلطة التخطيط على هذه القطعة.' } } },
              ],
            },
          ],
        },

        // ─── Tab 6: Building Details ───────────────────────────────────
        {
          label: { en: 'Building Details', ar: 'تفاصيل المبنى' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'numberOfFloors', type: 'number', label: { en: 'Total Floors in the Building', ar: 'إجمالي الطوابق في المبنى' }, min: 0, admin: { width: '50%', description: { en: 'How many floors does the entire building have (not just this unit)?', ar: 'كم طابقاً يملكه المبنى بأكمله (وليس هذه الوحدة فقط)؟' } } },
                { name: 'numberOfUnits', type: 'number', label: { en: 'Total Units in the Building', ar: 'إجمالي الوحدات في المبنى' }, min: 0, admin: { width: '50%', description: { en: 'Total number of apartments, offices, or units across the whole building.', ar: 'إجمالي عدد الشقق أو المكاتب أو الوحدات عبر المبنى بأكمله.' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'numberOfParkingSpaces', type: 'number', label: { en: 'Total Building Parking Spaces', ar: 'إجمالي مواقف سيارات المبنى' }, min: 0, admin: { width: '50%', description: { en: 'Total parking capacity across the entire building (not just for this unit).', ar: 'إجمالي سعة المواقف عبر المبنى بأكمله (وليس لهذه الوحدة فقط).' } } },
                {
                  name: 'buildingCondition',
                  type: 'select',
                  label: { en: 'Building Condition', ar: 'حالة المبنى' },
                  options: [
                    { label: { en: 'Excellent — Very well maintained, like new', ar: 'ممتاز — مُصان بشكل جيد جداً، كالجديد' }, value: 'excellent' },
                    { label: { en: 'Good — Well maintained with minor wear', ar: 'جيد — مُصان بشكل جيد مع تآكل طفيف' }, value: 'good' },
                    { label: { en: 'Fair — Functional but needs some upkeep', ar: 'مقبول — يعمل لكنه يحتاج بعض الصيانة' }, value: 'fair' },
                    { label: { en: 'Poor — Requires significant work', ar: 'ضعيف — يحتاج عملاً كبيراً' }, value: 'poor' },
                  ],
                  admin: { width: '50%', description: { en: 'The overall physical state and maintenance condition of the building.', ar: 'الحالة المادية الشاملة وحالة صيانة المبنى.' } },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'elevatorCount', type: 'number', label: { en: 'Number of Elevators / Lifts', ar: 'عدد المصاعد / المصعد' }, min: 0, admin: { width: '50%', description: { en: 'Total number of elevators or lifts serving the building.', ar: 'إجمالي عدد المصاعد التي تخدم المبنى.' } } },
                { name: 'yearBuilt', type: 'number', label: { en: 'Year Built', ar: 'سنة البناء' }, admin: { width: '50%', description: { en: 'The year the building was completed and handed over (e.g. 2018).', ar: 'السنة التي اكتمل فيها المبنى وتم تسليمه (مثل 2018).' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'yearRenovated', type: 'number', label: { en: 'Year Last Renovated', ar: 'سنة آخر تجديد' }, admin: { width: '50%', description: { en: 'The year of the most recent major renovation or refurbishment.', ar: 'سنة أحدث تجديد أو تجديد رئيسي.' } } },
                {
                  name: 'constructionStatus',
                  type: 'select',
                  label: { en: 'Construction Status', ar: 'حالة البناء' },
                  options: [
                    { label: { en: 'Ready — Available to move in now', ar: 'جاهز — متاح للانتقال الآن' }, value: 'ready' },
                    { label: { en: 'Under Construction — Currently being built', ar: 'قيد البناء — قيد الإنشاء حالياً' }, value: 'under_construction' },
                    { label: { en: 'Off Plan — Not yet started, pre-launch', ar: 'على المخطط — لم يبدأ بعد، ما قبل الإطلاق' }, value: 'off_plan' },
                    { label: { en: 'Renovation — Currently being renovated', ar: 'تجديد — قيد التجديد حالياً' }, value: 'renovation' },
                  ],
                  admin: { width: '50%', description: { en: 'The current construction or development stage of this property.', ar: 'المرحلة الحالية للبناء أو التطوير لهذا العقار.' } },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'constructionQuality',
                  type: 'select',
                  label: { en: 'Finish Quality / Build Standard', ar: 'جودة التشطيب / معيار البناء' },
                  options: [
                    { label: { en: 'Standard — Regular finishes and fittings', ar: 'عادي — تشطيبات وتركيبات اعتيادية' }, value: 'standard' },
                    { label: { en: 'High — Premium finishes and quality fittings', ar: 'عالي — تشطيبات فاخرة وتركيبات عالية الجودة' }, value: 'high' },
                    { label: { en: 'Luxury — Ultra-premium finishes, designer fittings', ar: 'فاخر — تشطيبات فائقة الفخامة، تركيبات مصممة' }, value: 'luxury' },
                  ],
                  admin: { width: '50%', description: { en: 'Overall quality of the interior finishes, materials, and fittings.', ar: 'الجودة الشاملة لتشطيبات المواد والمعدات الداخلية.' } },
                },
                { name: 'architect', type: 'text', label: { en: 'Architect / Design Firm', ar: 'المهندس المعماري / شركة التصميم' }, admin: { width: '50%', description: { en: 'Name of the architect or architectural firm that designed the building.', ar: 'اسم المهندس المعماري أو شركة الهندسة المعمارية التي صممت المبنى.' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'furnishing',
                  type: 'select',
                  label: { en: 'Furnishing Level', ar: 'مستوى الأثاث' },
                  options: [
                    { label: { en: 'Unfurnished — Empty, no furniture included', ar: 'غير مفروش — فارغ، لا يشمل أثاثاً' }, value: 'unfurnished' },
                    { label: { en: 'Semi-Furnished — Some fixtures and appliances included', ar: 'شبه مفروش — بعض التركيبات والأجهزة مشمولة' }, value: 'semi_furnished' },
                    { label: { en: 'Fully Furnished — Complete furniture and appliances included', ar: 'مفروش بالكامل — أثاث وأجهزة كاملة مشمولة' }, value: 'fully_furnished' },
                  ],
                  admin: { width: '50%', description: { en: 'Is the property being offered with or without furniture?', ar: 'هل العقار معروض مع أو بدون أثاث؟' } },
                },
                { name: 'furnishingDescription', type: 'textarea', label: { en: 'Furnishing Details', ar: 'تفاصيل الأثاث' }, localized: true, admin: { width: '50%', description: { en: 'Brief description of what furniture and appliances are included (e.g. "Fully equipped kitchen, king-size bed, sofa set, TV").', ar: 'وصف موجز للأثاث والأجهزة المشمولة (مثل "مطبخ مجهز بالكامل، سرير حجم كبير، طقم كنب، تلفزيون").' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'floorNumberLevel', type: 'number', label: { en: "This Unit's Floor Level", ar: 'رقم طابق هذه الوحدة' }, admin: { width: '50%', description: { en: "Which floor is this specific unit on? (e.g. 1 = ground floor, 5 = fifth floor). Use 0 for basement.", ar: 'أي طابق تقع عليه هذه الوحدة المحددة؟ (مثل 1 = الطابق الأرضي، 5 = الطابق الخامس). استخدم 0 للطابق السفلي.' } } },
                { name: 'totalFloors', type: 'number', label: { en: 'Building Total Floors (confirmed)', ar: 'إجمالي طوابق المبنى (مؤكد)' }, min: 0, admin: { width: '50%', description: { en: 'Total number of storeys in the building — for quick reference on this tab.', ar: 'إجمالي عدد الطوابق في المبنى — للمرجع السريع في هذا التبويب.' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'tower', type: 'text', label: { en: 'Tower / Wing Name', ar: 'اسم البرج / الجناح' }, admin: { width: '50%', description: { en: 'For multi-tower developments — specify which tower or wing (e.g. Tower A, East Wing, Marina Tower).', ar: 'للمشاريع متعددة الأبراج — حدد أي برج أو جناح (مثل برج A، الجناح الشرقي، برج المرسى).' } } },
                { name: 'buildingBlock', type: 'text', label: { en: 'Block / Phase', ar: 'البلوك / المرحلة' }, admin: { width: '50%', description: { en: 'Block number or development phase within a master community (e.g. Block 3, Phase 2).', ar: 'رقم البلوك أو مرحلة التطوير داخل مجتمع رئيسي (مثل بلوك 3، مرحلة 2).' } } },
              ],
            },
            {
              name: 'floorPlanAvailable',
              type: 'checkbox',
              label: { en: 'Floor Plan Available?', ar: 'مخطط الطابق متاح؟' },
              admin: { description: { en: 'Tick this if a floor plan document or image is available to share with buyers. Upload the actual file in the "Photos, Videos & Files" tab.', ar: 'حدد هذا إذا كان مخطط الطابق أو الصورة متاحة للمشاركة مع المشترين. ارفع الملف الفعلي في تبويب "الصور والفيديوهات والملفات".' } },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'orientation',
                  type: 'select',
                  label: { en: 'Unit Orientation (Faces)', ar: 'اتجاه الوحدة (يطل على)' },
                  options: [
                    { label: { en: 'North', ar: 'شمال' }, value: 'north' },
                    { label: { en: 'South', ar: 'جنوب' }, value: 'south' },
                    { label: { en: 'East (morning sun)', ar: 'شرق (شمس الصباح)' }, value: 'east' },
                    { label: { en: 'West (afternoon sun)', ar: 'غرب (شمس ما بعد الظهر)' }, value: 'west' },
                    { label: { en: 'North-East', ar: 'شمال شرق' }, value: 'north_east' },
                    { label: { en: 'North-West', ar: 'شمال غرب' }, value: 'north_west' },
                    { label: { en: 'South-East', ar: 'جنوب شرق' }, value: 'south_east' },
                    { label: { en: 'South-West', ar: 'جنوب غرب' }, value: 'south_west' },
                  ],
                  admin: { width: '50%', description: { en: 'Which compass direction does the main facade or entrance of the unit face?', ar: 'أي اتجاه بالبوصلة يطل عليه الواجهة الرئيسي أو مدخل الوحدة؟' } },
                },
                {
                  name: 'viewType',
                  type: 'select',
                  label: { en: 'View from Property', ar: 'الإطلالة من العقار' },
                  hasMany: true,
                  options: [
                    { label: { en: 'Sea / Ocean View', ar: 'إطلالة بحر / محيط' }, value: 'sea' },
                    { label: { en: 'Mountain View', ar: 'إطلالة جبل' }, value: 'mountain' },
                    { label: { en: 'Garden View', ar: 'إطلالة حديقة' }, value: 'garden' },
                    { label: { en: 'Pool View', ar: 'إطلالة مسبح' }, value: 'pool' },
                    { label: { en: 'City Skyline View', ar: 'إطلالة أفق المدينة' }, value: 'city' },
                    { label: { en: 'Street View', ar: 'إطلالة شارع' }, value: 'street' },
                    { label: { en: 'Community / Estate View', ar: 'إطلالة مجتمع / عقار' }, value: 'community' },
                    { label: { en: 'Park / Landscape View', ar: 'إطلالة حديقة / منظر طبيعي' }, value: 'park' },
                  ],
                  admin: { width: '50%', description: { en: "What can be seen from this unit's main windows or balcony? Select all that apply.", ar: 'ماذا يمكن رؤيته من نوافذ هذه الوحدة الرئيسية أو شرفتها؟ اختر كل ما ينطبق.' } },
                },
              ],
            },
          ],
        },

        // ─── Tab 7: Amenities & Extras ─────────────────────────────────
        {
          label: { en: 'Amenities & Extras', ar: 'المرافق والإضافات' },
          fields: [
            {
              name: 'amenities',
              type: 'relationship',
              label: { en: 'Community & Building Amenities', ar: 'مرافق المجتمع والمبنى' },
              relationTo: 'amenities',
              hasMany: true,
              admin: { description: { en: 'Select all shared facilities and amenities available to residents (e.g. Swimming Pool, Gym, Sauna, Concierge, Kids Play Area). Managed in Catalog → Amenities.', ar: 'اختر جميع المرافق والمرافق المشتركة المتاحة للمقيمين (مثل مسبح السباحة، صالة الألعاب، الساونا، الكونسيرج، منطقة لعب الأطفال). تُدار في الكتالوج ← المرافق.' } },
            },
            {
              name: 'features',
              type: 'relationship',
              label: { en: 'Property Features & Unique Highlights', ar: 'مميزات العقار والنقاط الفريدة' },
              relationTo: 'features',
              hasMany: true,
              admin: { description: { en: 'Select specific features of this individual unit that make it stand out (e.g. Private Pool, Smart Home, Marble Flooring, Sea View Balcony). Managed in Catalog → Features.', ar: 'اختر مميزات محددة لهذه الوحدة الفردية التي تجعلها مميزة (مثل مسبح خاص، منزل ذكي، أرضيات رخام، شرفة بإطلالة بحرية). تُدار في الكتالوج ← المميزات.' } },
            },
            {
              type: 'collapsible',
              label: { en: 'Utility Connections (electricity, water, gas, internet)', ar: 'توصيلات المرافق (كهرباء، ماء، غاز، إنترنت)' },
              admin: { initCollapsed: true },
              fields: [
                {
                  name: 'utilities',
                  type: 'array',
                  label: { en: 'Utility Connections', ar: 'توصيلات المرافق' },
                  admin: { description: { en: 'Record the availability of each utility connection for this property. Add a row for each utility type.', ar: 'سجل توفر كل توصيل مرفق لهذا العقار. أضف صفاً لكل نوع مرفق.' } },
                  fields: [
                    { name: 'utility', type: 'relationship', label: { en: 'Utility Type', ar: 'نوع المرفق' }, relationTo: 'utilities', required: true, admin: { description: { en: 'Select the type of utility (e.g. MECO Electricity, Haya Water, Ooredoo Internet).', ar: 'اختر نوع المرفق (مثل كهرباء MECO، مياه طاقة، إنترنت أوريدو).' } } },
                    {
                      name: 'availability',
                      type: 'select',
                      label: { en: 'Connection Status', ar: 'حالة التوصيل' },
                      options: [
                        { label: { en: 'Available — Connected and working', ar: 'متاح — متصل ويعمل' }, value: 'available' },
                        { label: { en: 'Not Available — Not connected', ar: 'غير متاح — غير متصل' }, value: 'not_available' },
                        { label: { en: 'Unknown — Status not confirmed', ar: 'غير معروف — الحالة غير مؤكدة' }, value: 'unknown' },
                      ],
                      defaultValue: 'unknown',
                      admin: { description: { en: 'Is this utility currently connected and available at the property?', ar: 'هل هذا المرفق متصل ومتوفر حالياً في العقار؟' } },
                    },
                    { name: 'details', type: 'text', label: { en: 'Additional Details', ar: 'تفاصيل إضافية' }, admin: { description: { en: 'Any extra notes (e.g. "Three-phase power", "Fibre optic ready", "Shared water tank").', ar: 'أي ملاحظات إضافية (مثل "كهرباء ثلاثية الطور"، "جاهز للألياف الضوئية"، "خزان ماء مشترك").' } } },
                  ],
                },
              ],
            },
          ],
        },

        // ─── Tab 8: Availability ───────────────────────────────────────
        {
          label: { en: 'Availability', ar: 'التوفر' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'availabilityStatus',
                  type: 'select',
                  label: { en: 'Current Availability', ar: 'التوفر الحالي' },
                  options: [
                    { label: { en: 'Vacant — Empty and available now', ar: 'شاغر — فارغ ومتوفر الآن' }, value: 'vacant' },
                    { label: { en: 'Occupied — Currently occupied', ar: 'مشغول — مشغول حالياً' }, value: 'occupied' },
                    { label: { en: 'Available Soon — Will be free shortly', ar: 'متوفر قريباً — سيكون متاحاً قريباً' }, value: 'available_soon' },
                    { label: { en: 'Under Offer — Offer received, pending', ar: 'تحت العرض — تم استلام عرض، قيد الانتظار' }, value: 'under_offer' },
                    { label: { en: 'Reserved — Held for a specific buyer or renter', ar: 'محجوز — محفوظ لمشتر أو مستأجر محدد' }, value: 'reserved' },
                  ],
                  defaultValue: 'vacant',
                  index: true,
                  admin: { width: '50%', description: { en: 'Is the property currently vacant and ready to move into, or is someone living/working in it?', ar: 'هل العقار شاغر حالياً وجاهز للانتقال إليه، أم أن أحد يعيش/يعمل فيه؟' } },
                },
                {
                  name: 'publicationStatus',
                  type: 'select',
                  label: { en: 'Publication / Workflow Status', ar: 'حالة النشر / سير العمل' },
                  options: [
                    { label: { en: 'Draft — Not submitted yet', ar: 'مسودة — لم تُرسل بعد' }, value: 'draft' },
                    { label: { en: 'Pending Review — Submitted, awaiting approval', ar: 'قيد المراجعة — تم الإرسال، في انتظار الموافقة' }, value: 'pending_review' },
                    { label: { en: 'Approved — Reviewed and cleared to publish', ar: 'معتمد — تمت المراجعة ووُضِّح للنشر' }, value: 'approved' },
                    { label: { en: 'Published — Live on the website', ar: 'منشور — مباشر على الموقع' }, value: 'published' },
                    { label: { en: 'Paused — Temporarily hidden from website', ar: 'متوقف — مخفي مؤقتاً من الموقع' }, value: 'paused' },
                    { label: { en: 'Archived — Closed, no longer active', ar: 'مؤرشف — مغلق، لم يعد نشطاً' }, value: 'archived' },
                  ],
                  defaultValue: 'draft',
                  index: true,
                  access: { create: fieldAdminOnly, update: fieldAdminOnly },
                  admin: { width: '50%', description: { en: 'Where is this listing in the review and publication workflow? Only admins can move beyond "Draft".', ar: 'أين يقف هذا التدوين في سير عمل المراجعة والنشر؟ يمكن للمشرفين فقط التقدم بعد "مسودة".' } },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'verificationStatus',
                  type: 'select',
                  label: { en: 'Listing Verification Status', ar: 'حالة التحقق من التدوين' },
                  options: [
                    { label: { en: 'Unverified — Not yet checked', ar: 'غير محقق — لم يتم التحقق بعد' }, value: 'unverified' },
                    { label: { en: 'Verified — Officially confirmed and approved', ar: 'محقق — تم تأكيده واعتماده رسمياً' }, value: 'verified' },
                    { label: { en: 'Rejected — Failed verification check', ar: 'مرفوض — فشل في فحص التحقق' }, value: 'rejected' },
                  ],
                  defaultValue: 'unverified',
                  index: true,
                  access: { create: fieldAdminOnly, update: fieldAdminOnly },
                  admin: { width: '50%', description: { en: 'Has this listing been officially verified by the team? Only admins can verify listings.', ar: 'هل تم التحقق من هذا التدوين رسمياً من الفريق؟ يمكن للمشرفين فقط التحقق من التدوينات.' } },
                },
                {
                  name: 'occupancyStatus',
                  type: 'select',
                  label: { en: 'Occupancy Status', ar: 'حالة الإشغال' },
                  options: [
                    { label: { en: 'Vacant — Nobody is living or working in it', ar: 'شاغر — لا أحد يعيش أو يعمل فيه' }, value: 'vacant' },
                    { label: { en: 'Occupied — Tenant or owner currently inside', ar: 'مشغول — مستأجر أو مالك موجود حالياً' }, value: 'occupied' },
                    { label: { en: 'Available Soon — Current occupant is leaving', ar: 'متوفر قريباً — المشغل الحالي يغادر' }, value: 'available_soon' },
                    { label: { en: 'Under Offer — Being negotiated with a buyer', ar: 'تحت العرض — قيد التفاوض مع مشتر' }, value: 'under_offer' },
                    { label: { en: 'Reserved — Formally held for someone', ar: 'محجوز — محفوظ رسمياً لشخص ما' }, value: 'reserved' },
                  ],
                  admin: { width: '50%', description: { en: 'Is anyone currently occupying this property? This helps agents schedule viewings.', ar: 'هل يشغل أحد هذا العقار حالياً؟ يساعد هذا الوكلاء في جدولة المعاينات.' } },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'availableFrom', type: 'date', label: { en: 'Available From Date', ar: 'تاريخ التوفر من' }, admin: { width: '50%', description: { en: 'The earliest date the property is available for move-in or takeover.', ar: 'أقرب تاريخ يكون فيه العقار متاحاً للانتقال أو الاستلام.' } } },
                { name: 'availableTo', type: 'date', label: { en: 'Available Until Date', ar: 'تاريخ التوفر حتى' }, admin: { width: '50%', description: { en: 'For short-term rentals or time-limited offers — the last date this property is available.', ar: 'للإيجارات قصيرة الأمد أو العروض المحددة بوقت — آخر تاريخ يكون فيه العقار متاحاً.' } } },
              ],
            },
            {
              name: 'tenantStatus',
              type: 'select',
              label: { en: 'Current Tenant Situation', ar: 'حالة المستأجر الحالية' },
              options: [
                { label: { en: 'No Tenant — Property is unoccupied', ar: 'لا يوجد مستأجر — العقار غير مشغول' }, value: 'none' },
                { label: { en: 'Active Tenant — Tenant currently in residence', ar: 'مستأجر نشط — المستأجر مقيم حالياً' }, value: 'active' },
                { label: { en: 'On Notice Period — Tenant has given notice and is leaving', ar: 'في فترة الإشعار — المستأجر أبلغ بمغادرة' }, value: 'notice_period' },
              ],
              defaultValue: 'none',
              admin: { description: { en: 'Is there a current tenant? Important for buyers who want immediate possession vs. investment buyers.', ar: 'هل يوجد مستأجر حالي؟ مهم للمشترين الذين يريدون حيازة فورية مقابل مشتري الاستثمار.' } },
            },
          ],
        },

        // ─── Tab 9: Photos, Videos & Files ────────────────────────────
        {
          label: { en: 'Photos, Videos & Files', ar: 'الصور والفيديوهات والملفات' },
          fields: [
            {
              name: 'propertyMedia',
              type: 'array',
              label: { en: 'Property Photos', ar: 'صور العقار' },
              admin: {
                description:
                  { en: 'Upload photos for this property. Add one row per photo. Tick "Set as Main Cover Photo" on ONE photo to use it as the hero/thumbnail image (only one photo can be the cover). Videos, floor plans and documents have their own sections below.', ar: 'ارفع صوراً لهذا العقار. أضف صفاً لكل صورة. حدد "تحديد كصورة الغلاف الرئيسية" على صورة واحدة لاستخدامها كصورة رئيسية/مصغرة (صورة واحدة فقط يمكن أن تكون الغلاف). الفيديوهات ومخططات الطوابق والمستندات لها أقسامها الخاصة أدناه.' },
              },
              hooks: {
                beforeChange: [
                  ({ value }: any) => {
                    if (!Array.isArray(value)) return value
                    let coverSet = false
                    return value.map((row: any) => {
                      if (row?.isPrimary && !coverSet) {
                        coverSet = true
                        return row
                      }
                      if (row?.isPrimary) return { ...row, isPrimary: false }
                      return row
                    })
                  },
                ],
              },
              fields: [
                { name: 'media', type: 'upload', label: { en: 'Upload Photo', ar: 'رفع صورة' }, relationTo: 'media', required: true, admin: { description: { en: 'Click to upload a photo from your computer.', ar: 'انقر لرفع صورة من جهازك.' } } },
                { name: 'isPrimary', type: 'checkbox', label: { en: 'Set as Main Cover Photo?', ar: 'تحديد كصورة الغلاف الرئيسية؟' }, defaultValue: false, admin: { description: { en: 'Tick this to use this photo as the main hero/cover (thumbnail) image for this listing.', ar: 'حدد هذا لاستخدام هذه الصورة كصورة رئيسية/غلاف (مصغرة) لهذا التدوين.' } } },
                { name: 'sortOrder', type: 'number', label: { en: 'Display Order', ar: 'ترتيب العرض' }, defaultValue: 0, admin: { description: { en: 'Controls the order photos appear in the gallery. 0 = first, 1 = second, etc.', ar: 'يتحكم في ترتيب ظهور الصور في المعرض. 0 = الأول، 1 = الثاني، إلخ.' } } },
                { name: 'caption', type: 'text', label: { en: 'Photo Caption', ar: 'تعليق الصورة' }, localized: true, admin: { description: { en: 'A short label shown under or on the photo (e.g. "Master Bedroom", "Pool Area", "Kitchen").', ar: 'تسمية قصيرة تظهر تحت أو على الصورة (مثل "غرفة النوم الرئيسية"، "منطقة المسبح"، "المطبخ").' } } },
                { name: 'altText', type: 'text', label: { en: 'Accessibility Description', ar: 'وصف إمكانية الوصول' }, admin: { description: { en: 'A short plain-text description of the image for screen readers and SEO (e.g. "Bright open-plan living room with balcony and sea view").', ar: 'وصف قصير بالنص العادي للصورة لقارئات الشاشة وتحسين محركات البحث (مثل "غرفة معيشة مفتوحة مشرقة بشرفة وإطلالة بحرية").' } } },
              ],
            },
            {
              name: 'videos',
              type: 'array',
              label: { en: 'Video Links (YouTube / Vimeo)', ar: 'روابط الفيديو (يوتيوب / فيميو)' },
              admin: { description: { en: 'Add links to video tours or promotional videos hosted on YouTube or Vimeo. Add one row per video.', ar: 'أضف روابط لجولات الفيديو أو الفيديوهات الترويجية المستضافة على يوتيوب أو فيميو. أضف صفاً لكل فيديو.' } },
              fields: [
                { name: 'videoUrl', type: 'text', label: { en: 'Video URL', ar: 'رابط الفيديو' }, required: true, admin: { description: { en: 'Paste the full YouTube or Vimeo URL (e.g. https://www.youtube.com/watch?v=XXXXXX).', ar: 'الصق رابط يوتيوب أو فيميو الكامل (مثل https://www.youtube.com/watch?v=XXXXXX).' } } },
                {
                  name: 'provider',
                  type: 'select',
                  label: { en: 'Video Platform', ar: 'منصة الفيديو' },
                  options: [
                    { label: { en: 'YouTube', ar: 'يوتيوب' }, value: 'youtube' },
                    { label: { en: 'Vimeo', ar: 'فيميو' }, value: 'vimeo' },
                    { label: { en: 'Self-Hosted Video File', ar: 'ملف فيديو مستضاف ذاتياً' }, value: 'self_hosted' },
                  ],
                  defaultValue: 'youtube',
                  admin: { description: { en: 'Which video platform is this video hosted on?', ar: 'على أي منصة فيديو يستضاف هذا الفيديو؟' } },
                },
                { name: 'thumbnail', type: 'upload', label: { en: 'Custom Thumbnail Image', ar: 'صورة مصغرة مخصصة' }, relationTo: 'media', admin: { description: { en: 'Optional: Upload a custom thumbnail. If left blank, the YouTube/Vimeo thumbnail is used.', ar: 'اختياري: ارفع صورة مصغرة مخصصة. إذا تُركت فارغة، يُستخدم المصغر من يوتيوب/فيميو.' } } },
                { name: 'duration', type: 'text', label: { en: 'Video Duration', ar: 'مدة الفيديو' }, admin: { description: { en: 'How long is the video? (e.g. 2:34 or "3 minutes"). Shown to visitors before they play.', ar: 'ما مدة الفيديو؟ (مثل 2:34 أو "3 دقائق"). تُعرض للزوار قبل تشغيله.' } } },
                { name: 'caption', type: 'text', label: { en: 'Video Title / Caption', ar: 'عنوان / تعليق الفيديو' }, admin: { description: { en: 'A short title or description for this video (e.g. "Property Walkthrough Tour").', ar: 'عنوان أو وصف قصير لهذا الفيديو (مثل "جولة في العقار").' } } },
              ],
            },
            {
              name: 'virtualTours',
              type: 'array',
              label: { en: 'Virtual / 360 Tour Links', ar: 'روابط الجولات الافتراضية / 360' },
              admin: { description: { en: 'Add links to 3D virtual tours (e.g. Matterport, Kuula). These create interactive walkthroughs buyers can explore online.', ar: 'أضف روابط للجولات الافتراضية ثلاثية الأبعاد (مثل Matterport، Kuula). هذه تنشئ جولات تفاعلية يمكن للمشترين استكشافها عبر الإنترنت.' } },
              fields: [
                { name: 'tourUrl', type: 'text', label: { en: 'Virtual Tour URL', ar: 'رابط الجولة الافتراضية' }, required: true, admin: { description: { en: 'Paste the full link to the interactive virtual tour (e.g. https://my.matterport.com/show/?m=XXXXXX).', ar: 'الصق الرابط الكامل للجولة الافتراضية التفاعلية (مثل https://my.matterport.com/show/?m=XXXXXX).' } } },
                { name: 'provider', type: 'text', label: { en: 'Tour Platform', ar: 'منصة الجولة' }, admin: { description: { en: 'Which platform hosts this tour? (e.g. Matterport, Kuula, Roundme, Pano2VR).', ar: 'أي منصة تستضيف هذه الجولة؟ (مثل Matterport، Kuula، Roundme، Pano2VR).' } } },
                { name: 'thumbnail', type: 'upload', label: { en: 'Tour Preview Image', ar: 'صورة معاينة الجولة' }, relationTo: 'media', admin: { description: { en: 'Upload a preview screenshot of the virtual tour to show before the user launches it.', ar: 'ارفع لقطة شاشة معاينة للجولة الافتراضية لعرضها قبل أن يشغلها المستخدم.' } } },
              ],
            },
            {
              name: 'floorPlans',
              type: 'array',
              label: { en: 'Floor Plan Files', ar: 'ملفات مخططات الطوابق' },
              admin: { description: { en: 'Upload floor plan images or PDF files. Add one row per floor plan type.', ar: 'ارفع صور مخططات الطوابق أو ملفات PDF. أضف صفاً لكل نوع مخطط طابق.' } },
              fields: [
                { name: 'title', type: 'text', label: { en: 'Floor Plan Name', ar: 'اسم مخطط الطابق' }, required: true, admin: { description: { en: 'e.g. "2-Bedroom Type A", "Studio Layout", "Master Suite Floor Plan".', ar: 'مثل "شقة 2 غرفة نوع A"، "تخطيط الاستوديو"، "مخطط طابق الجناح الرئيسي".' } } },
                { name: 'file', type: 'upload', label: { en: 'Floor Plan File (Image or PDF)', ar: 'ملف مخطط الطابق (صورة أو PDF)' }, relationTo: 'media', required: true, admin: { description: { en: 'Upload the floor plan as a JPG, PNG, or PDF file.', ar: 'ارفع مخطط الطابق كملف JPG أو PNG أو PDF.' } } },
                { name: 'floor', type: 'text', label: { en: 'Which Floor', ar: 'أي طابق' }, admin: { description: { en: 'Which floor does this plan cover? (e.g. "Ground Floor", "Floor 3", "All Floors").', ar: 'أي طابق يغطي هذا المخطط؟ (مثل "الطابق الأرضي"، "الطابق 3"، "جميع الطوابق").' } } },
                { name: 'area', type: 'number', label: { en: 'Area Shown in This Plan (sqm)', ar: 'المساحة المعروضة في هذا المخطط (م²)' }, min: 0, admin: { description: { en: 'The total area covered by this floor plan in square metres.', ar: 'إجمالي المساحة التي يغطيها مخطط الطابق هذا بالأمتار المربعة.' } } },
                { name: 'bedrooms', type: 'number', label: { en: 'Bedrooms in This Layout', ar: 'غرف النوم في هذا التخطيط' }, min: 0, admin: { description: { en: 'Number of bedrooms shown in this specific floor plan.', ar: 'عدد غرف النوم المعروضة في مخطط الطابق المحدد هذا.' } } },
                { name: 'bathrooms', type: 'number', label: { en: 'Bathrooms in This Layout', ar: 'الحمامات في هذا التخطيط' }, min: 0, admin: { description: { en: 'Number of bathrooms shown in this specific floor plan.', ar: 'عدد الحمامات المعروضة في مخطط الطابق المحدد هذا.' } } },
                { name: 'sortOrder', type: 'number', label: { en: 'Display Order', ar: 'ترتيب العرض' }, defaultValue: 0, admin: { description: { en: 'Controls order of floor plans displayed. 0 = shown first.', ar: 'يتحكم في ترتيب مخططات الطوابق المعروضة. 0 = يُعرض أولاً.' } } },
              ],
            },
            {
              name: 'propertyDocuments',
              type: 'array',
              label: { en: 'Legal & Property Documents', ar: 'المستندات القانونية والعقارية' },
              admin: { description: { en: 'Upload important documents such as title deeds, NOC letters, permits, or survey reports. Set who is allowed to download each document.', ar: 'ارفع مستندات مهمة مثل سندات الملكية ورسائل NOC والتصاريح وتقارير المسح. حدد من مسموح له بتحميل كل مستند.' } },
              fields: [
                { name: 'documentType', type: 'relationship', label: { en: 'Document Type', ar: 'نوع المستند' }, relationTo: 'document-types', required: true, admin: { description: { en: 'What kind of document is this? (e.g. Title Deed, NOC, Permit, Survey Report). Document types are managed in the Catalog section.', ar: 'ما نوع هذا المستند؟ (مثل سند الملكية، NOC، تصريح، تقرير مسح). تُدار أنواع المستندات في قسم الكتالوج.' } } },
                {
                  name: 'accessLevel',
                  type: 'select',
                  label: { en: 'Who Can Download This?', ar: 'من يمكنه تحميل هذا؟' },
                  options: [
                    { label: { en: 'Public — Anyone visiting the website', ar: 'عام — أي شخص يزور الموقع' }, value: 'public' },
                    { label: { en: 'Registered Customer — Logged-in customers only', ar: 'عميل مسجل — العملاء الذين سجلوا الدخول فقط' }, value: 'customer' },
                    { label: { en: 'Agent — Agents and above only', ar: 'وكيل — الوكلاء ومن فوق فقط' }, value: 'agent' },
                    { label: { en: 'Manager — Managers and above only', ar: 'مدير — المديرين ومن فوق فقط' }, value: 'manager' },
                    { label: { en: 'Admin — Admin users only', ar: 'مشرف — مستخدمي المشرف فقط' }, value: 'admin' },
                    { label: { en: 'Super Admin — Super admins only', ar: 'مشرف أعلى — المشرفين الأعلى فقط' }, value: 'super_admin' },
                  ],
                  defaultValue: 'public',
                  admin: { description: { en: 'Choose the minimum role required to view and download this document. Defaults to Public so documents appear on the listing — change to a higher role to restrict sensitive files (e.g. title deeds, NOCs).', ar: 'اختر الحد الأدنى للدور المطلوب لعرض هذا المستند وتحميله. الافتراضي عام حتى تظهر المستندات في التدوين — غيّر إلى دور أعلى لتقييد الملفات الحساسة (مثل سندات الملكية، NOCs).' } },
                },
                { name: 'file', type: 'upload', label: { en: 'Document File', ar: 'ملف المستند' }, relationTo: 'media', required: true, admin: { description: { en: 'Upload the document file (PDF, Word, or image).', ar: 'ارفع ملف المستند (PDF أو Word أو صورة).' } } },
                { name: 'required', type: 'checkbox', label: { en: 'Required Document?', ar: 'مستند مطلوب؟' }, defaultValue: false, admin: { description: { en: 'Tick if this document is mandatory for this listing to be approved.', ar: 'حدد إذا كان هذا المستند إلزامياً لقبول هذا التدوين.' } } },
              ],
            },
          ],
        },

        // ─── Tab 10: Agents & Ownership ───────────────────────────────
        {
          label: { en: 'Agent & Assignment', ar: 'الوكيل والتعيين' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'project', type: 'relationship', label: { en: 'Parent Development / Project', ar: 'المشروع / التطوير الأم' }, relationTo: 'projects', index: true, admin: { width: '50%', description: { en: 'If this unit belongs to a master development (e.g. Al Mouj Muscat, Muscat Hills), select it here.', ar: 'إذا كانت هذه الوحدة تنتمي إلى تطوير رئيسي (مثل المعمورة مسقط، مسقط هيلز)، حددها هنا.' } } },
                { name: 'developer', type: 'relationship', label: { en: 'Developer / Builder', ar: 'المطور / المقاول' }, relationTo: 'developers', index: true, admin: { width: '50%', description: { en: 'Who built or is developing this property? Select from the developers list.', ar: 'من بنا أو يطور هذا العقار؟ اختر من قائمة المطورين.' } } },
              ],
            },
            {
              name: 'agentAssignments',
              type: 'array',
              label: { en: 'Assigned Agents', ar: 'الوكلاء المعينون' },
              admin: { description: { en: 'Assign one or more agents to manage this listing. The "Primary" agent is the main contact. Add a row per agent.', ar: 'عيّن وكيلاً واحداً أو أكثر لإدارة هذا التدوين. الوكيل "الأساسي" هو جهة الاتصال الرئيسية. أضف صفاً لكل وكيل.' } },
              fields: [
                { name: 'agent', type: 'relationship', label: { en: 'Agent', ar: 'الوكيل' }, relationTo: 'users', required: true, filterOptions: { role: { equals: 'agent' } }, admin: { description: { en: 'Select an agent from the team. Only users with the "Agent" role appear here.', ar: 'اختر وكيلاً من الفريق. يظهر هنا فقط المستخدمون ذوو دور "وكيل".' } } },
                {
                  name: 'assignmentType',
                  type: 'select',
                  label: { en: 'Agent Role on This Listing', ar: 'دور الوكيل في هذا التدوين' },
                  options: [
                    { label: { en: 'Primary — Main agent, handles viewings and negotiations', ar: 'أساسي — الوكيل الرئيسي، يتعامل مع المعاينات والتفاوض' }, value: 'primary' },
                    { label: { en: 'Secondary — Backup agent or co-listing agent', ar: 'ثانوي — وكيل احتياطي أو وكيل مشارك في التدوين' }, value: 'secondary' },
                  ],
                  defaultValue: 'primary',
                  admin: { description: { en: 'Is this agent the primary handler or a supporting agent?', ar: 'هل هذا الوكيل هو المعالج الأساسي أم وكيل داعم؟' } },
                },
                 { name: 'assignedBy', type: 'relationship', label: { en: 'Assigned By (Admin Record)', ar: 'عُيِّن بواسطة (سجل المشرف)' }, relationTo: 'users', access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { description: { en: 'Auto-recorded: which admin or manager assigned this agent. Read-only for agents.', ar: 'مسجل تلقائياً: أي مشرف أو مدير عيّن هذا الوكيل. للقراءة فقط للوكلاء.' } } },
                 { name: 'assignedAt', type: 'date', label: { en: 'Assigned On Date', ar: 'تاريخ التعيين' }, access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { description: { en: 'The date this agent was assigned to the listing.', ar: 'تاريخ تعيين هذا الوكيل للتدوين.' } } },
                { name: 'isPrimary', type: 'checkbox', label: { en: 'Is Primary Agent?', ar: 'هل هو وكيل أساسي؟' }, defaultValue: true, admin: { description: { en: 'Auto-managed: reflects whether this row is the primary agent. Only one can be primary.', ar: 'مُدار تلقائياً: يعكس ما إذا كان هذا الصف هو الوكيل الأساسي. يمكن لواحد فقط أن يكون أساسياً.' } } },
              ],
              hooks: {
                beforeChange: [
                  ({ value }) => {
                    if (Array.isArray(value)) {
                      let seenPrimary = false
                      return value.map((row: any) => {
                        const isPrimary = row.assignmentType === 'primary' || row.isPrimary
                        if (isPrimary && !seenPrimary) {
                          seenPrimary = true
                          return { ...row, isPrimary: true }
                        }
                        return { ...row, isPrimary: false }
                      })
                    }
                    return value
                  },
                ],
              },
            },
            {
              name: 'assignedAgent',
              type: 'relationship',
              label: { en: 'Primary Agent (Auto-Synced)', ar: 'الوكيل الأساسي (متزامن تلقائياً)' },
              relationTo: 'users',
              index: true,
              access: { create: fieldAdminOnly, update: fieldAdminOnly },
              filterOptions: { role: { equals: 'agent' } },
              admin: { description: { en: 'Automatically populated from the "Assigned Agents" list above — always reflects the primary agent. Do not edit manually.', ar: 'تم ملؤه تلقائياً من قائمة "الوكلاء المعينون" أعلاه — يعكس دائماً الوكيل الأساسي. لا تعدّله يدوياً.' } },
            },
            {
              type: 'row',
              fields: [
                { name: 'ownerId', type: 'relationship', label: { en: 'Property Owner (Staff Only)', ar: 'مالك العقار (للموظفين فقط)' }, relationTo: 'users', access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: { en: 'The user account that owns this property (the individual, company, or developer account). Internal staff tracking only — never shown publicly.', ar: 'حساب المستخدم الذي يملك هذا العقار (حساب الفرد أو الشركة أو المطور). للتتبع الداخلي للموظفين فقط — لا يُعرض علناً أبداً.' } } },
                {
                  name: 'ownerType',
                  type: 'select',
                  label: { en: 'Owner Category (Staff Only)', ar: 'فئة المالك (للموظفين فقط)' },
                  options: [
                    { label: { en: 'Individual / Private Owner', ar: 'فرد / مالك خاص' }, value: 'individual' },
                    { label: { en: 'Company / Corporate Owner', ar: 'شركة / مالك اعتباري' }, value: 'company' },
                    { label: { en: 'Developer', ar: 'مطور' }, value: 'developer' },
                  ],
                  access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
                  admin: { width: '50%', description: { en: 'The type of owner selected above — an individual person, a company, or a developer. This is the only "ownership type" field; do not look for a second one.', ar: 'نوع المالك المحدد أعلاه — شخص فردي أو شركة أو مطور. هذا هو حقل "نوع الملكية" الوحيد؛ لا تبحث عن الثاني.' } },
                },
              ],
            },
            {
              type: 'collapsible',
              label: { en: 'Legal References (Staff & Admin Only)', ar: 'المراجع القانونية (للموظفين والمشرفين فقط)' },
              admin: { initCollapsed: true },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'titleDeedReference', type: 'text', label: { en: 'Title Deed Reference Number', ar: 'رقم مرجع سند الملكية' }, access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: { en: 'The official property title deed number issued by the land registry.', ar: 'رقم سند الملكية العقاري الرسمي الصادر من دائرة الأراضي.' } } },
                    { name: 'municipalityReference', type: 'text', label: { en: 'Municipality Reference Number', ar: 'رقم مرجع البلدية' }, access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: { en: 'The municipality or government registration/approval reference number.', ar: 'رقم مرجع التسجيل/الموافقة من البلدية أو الحكومة.' } } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'propertyRegistrationNumber', type: 'text', label: { en: 'Property Registration Number', ar: 'رقم تسجيل العقار' }, access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: { en: 'Formal registration number with the land registry or property authority.', ar: 'رقم التسجيل الرسمي لدى دائرة الأراضي أو سلطة العقارات.' } } },
                    { name: 'ownerReference', type: 'text', label: { en: "Owner's Reference Code", ar: 'رمز مرجع المالك' }, access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: { en: "Internal code for the owner's file or CRM record.", ar: 'رمز داخلي لملف المالك أو سجل CRM.' } } },
                  ],
                },
                {
                  name: 'legalStatus',
                  type: 'select',
                  label: { en: 'Legal Status of the Property', ar: 'الحالة القانونية للعقار' },
                  options: [
                    { label: { en: 'Clear — No disputes, clean title', ar: 'صافي — لا خلافات، سند نظيف' }, value: 'clear' },
                    { label: { en: 'Disputed — Under legal challenge or dispute', ar: 'م متنازع عليه — تحت طائلة التحدي أو الخلاف القانوني' }, value: 'disputed' },
                    { label: { en: 'Pending — Awaiting legal resolution', ar: 'قيد الانتظار — في انتظار الحل القانوني' }, value: 'pending' },
                  ],
                  access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
                  admin: { description: { en: 'The current legal standing of the property title. Only staff with internal access can view and edit.', ar: 'الوضع القانوني الحالي لسند العقار. يمكن فقط للموظفين ذوي الوصول الداخلي العرض والتعديل.' } },
                },
              ],
            },
          ],
        },

        // ─── Tab 11: Admin & Internal Records ─────────────────────────
        {
          label: { en: 'Internal / Admin Only', ar: 'داخلي / للموظفين فقط' },
          fields: [
            {
              name: 'reference',
              type: 'text',
              label: { en: 'System Reference Code', ar: 'رمز المرجع النظامي' },
              unique: true,
              index: true,
              admin: { readOnly: true, description: { en: 'Auto-generated unique ID for this listing (e.g. PROP-00123). Cannot be edited. Used for quick identification across the system.', ar: 'معرف فريد مُنشأ تلقائياً لهذا التدوين (مثل PROP-00123). لا يمكن تعديله. يُستخدم للتعرف السريع عبر النظام.' } },
              access: { create: fieldAdminOnly, update: fieldAdminOnly },
            },
            {
              name: 'propertyCondition',
              type: 'select',
              label: { en: 'Property Condition', ar: 'حالة العقار' },
              options: [
                { label: { en: 'New — Brand new, never occupied', ar: 'جديد — جديد تماماً، لم يسكن فيه أحد' }, value: 'new' },
                { label: { en: 'Excellent — Like new, very well maintained', ar: 'ممتاز — كالجديد، مُصان بشكل جيد جداً' }, value: 'excellent' },
                { label: { en: 'Good — Good condition with normal wear', ar: 'جيد — حالة جيدة مع تآكل طبيعي' }, value: 'good' },
                { label: { en: 'Needs Renovation — Requires refurbishment', ar: 'يحتاج تجديد — يتطلب تجديداً' }, value: 'needs_renovation' },
                { label: { en: 'Under Renovation — Currently being renovated', ar: 'قيد التجديد — قيد التجديد حالياً' }, value: 'under_renovation' },
              ],
              admin: { description: { en: 'The overall physical condition of the property at the time of listing.', ar: 'الحالة المادية الشاملة للعقار وقت التدوين.' } },
            },
            {
              name: 'statusHistory',
              type: 'array',
              label: { en: 'Status Change History (Automatic Log)', ar: 'سجل تغيير الحالة (سجل تلقائي)' },
              admin: { readOnly: true, description: { en: 'An automatic audit trail of all listing status changes. This is filled in automatically — you cannot edit it.', ar: 'مسار تدقيق تلقائي لجميع تغييرات حالة التدوين. يتم ملؤه تلقائياً — لا يمكنك تعديله.' } },
              access: { create: fieldAdminOnly, update: fieldAdminOnly },
              fields: [
                { name: 'from', type: 'text', label: { en: 'Changed From', ar: 'تغيير من' } },
                { name: 'to', type: 'text', label: { en: 'Changed To', ar: 'تغيير إلى' } },
                { name: 'changedBy', type: 'relationship', label: { en: 'Changed By', ar: 'غيّر بواسطة' }, relationTo: 'users' },
                { name: 'changedAt', type: 'date', label: { en: 'Changed On', ar: 'تاريخ التغيير' } },
                { name: 'reason', type: 'text', label: { en: 'Reason for Change', ar: 'سبب التغيير' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'featured', type: 'checkbox', label: { en: 'Feature This Listing?', ar: 'تمييز هذا التدوين؟' }, defaultValue: false, index: true, access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: { en: 'Tick to highlight this property on the homepage, featured sections, and top of search results.', ar: 'حدد لتمييز هذا العقار على الصفحة الرئيسية والأقسام المميزة وأعلى نتائج البحث.' } } },
                { name: 'featuredUntil', type: 'date', label: { en: 'Featured Until Date', ar: 'تاريخ انتهاء التمييز' }, access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: { en: 'Set an expiry date for the featured promotion — the listing will stop being featured after this date.', ar: 'حدد تاريخ انتهاء للترقية المميزة — سيتوقف التدوين عن كونه مميزاً بعد هذا التاريخ.' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'publishedAt', type: 'date', label: { en: 'Published On (Auto-Set)', ar: 'تاريخ النشر (تلقائي)' }, admin: { readOnly: true, width: '50%', description: { en: 'Automatically recorded when the listing goes live. Cannot be edited.', ar: 'مسجل تلقائياً عندما يصبح التدوين مباشراً. لا يمكن تعديله.' } } },
                { name: 'expiresAt', type: 'date', label: { en: 'Listing Expiry Date', ar: 'تاريخ انتهاء صلاحية التدوين' }, admin: { width: '50%', description: { en: 'When should this listing automatically expire and be removed from the website?', ar: 'متى يجب أن ينتهي هذا التدوين تلقائياً ويُزال من الموقع؟' } } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'verifiedAt', type: 'date', label: { en: 'Verified On (Admin Only)', ar: 'تاريخ التحقق (للمشرفين فقط)' }, access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: { en: 'Date and time this listing was officially verified by the admin team.', ar: 'التاريخ والوقت الذي تم فيه التحقق من هذا التدوين رسمياً من فريق المشرفين.' } } },
                { name: 'customFieldValues', type: 'json', label: { en: 'Extra Custom Data (Advanced — Developers Only)', ar: 'بيانات مخصصة إضافية (متقدم — للمطورين فقط)' }, admin: { hidden: true, description: { en: 'Advanced: store additional custom data as key-value pairs, keyed by field names defined in Property Custom Fields. Hidden from the editor UI; only used by developers via the API.', ar: 'متقدم: خزّن بيانات مخصصة إضافية كأزواج مفتاح-قيمة، بمفاتيح أسماء الحقول المعرفة في الحقول المخصصة للعقار. مخفي من واجهة المحرر؛ لا يستخدمه إلا المطورون عبر API.' }, width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'internalNotes', type: 'textarea', label: { en: 'Internal Notes (Staff Only — Never Shown Publicly)', ar: 'ملاحظات داخلية (للموظفين فقط — لا تُعرض علناً أبداً)' }, access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: { en: 'Private notes about this property for internal team use. e.g. "Owner prefers viewings on weekdays only" or "Motivated seller".', ar: 'ملاحظات خاصة حول هذا العقار لاستخدام الفريق الداخلي. مثل "المالك يفضل المعاينات أيام الأسبوع فقط" أو "بائع متحمس".' } } },
                { name: 'rejectionReason', type: 'textarea', label: { en: 'Rejection Reason (Staff Only)', ar: 'سبب الرفض (للموظفين فقط)' }, access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: { en: 'If this listing was rejected during review, record the reason here. The agent will be informed separately.', ar: 'إذا تم رفض هذا التدوين أثناء المراجعة، سجّل السبب هنا. سيتم إخطار الوكيل بشكل منفصل.' } } },
              ],
            },
          ],
        },
        {
          label: { en: 'Ratings & Reviews', ar: 'التقييمات والمراجعات' },
          fields: [ratingSummaryField(REVIEW_CRITERIA.property)],
        },

      ],
    },
  ],
  hooks: {
    beforeValidate: [generatePropertySlug, enforceStatusTransition],
    beforeChange: [
      applyPropertyDefaults,
      setPropertyReferenceAndDates,
      syncPrimaryAgent,
      ({ req, data, operation }) => {
        if (operation === 'create' && req.user && data.assignedAgent === undefined) {
          data.assignedAgent = req.user.id
        }
        return data
      },
    ],
    afterChange: [
      syncPropertyToQdrant,
      notifySavedSearchMatches,
      async ({ doc, previousDoc, req, operation }) => {
        if (operation === 'update') {
          if (previousDoc?.status !== doc.status) {
            if (doc.status === 'published') {
              await writeAudit(req.payload, {
                actor: req.user,
                action: 'property_published',
                resource: 'properties',
                resourceId: doc.id,
                oldValue: { status: previousDoc?.status },
                newValue: { status: doc.status },
                req,
              })
            } else if (doc.status === 'archived') {
              await writeAudit(req.payload, {
                actor: req.user,
                action: 'property_archived',
                resource: 'properties',
                resourceId: doc.id,
                oldValue: { status: previousDoc?.status },
                newValue: { status: doc.status },
                req,
              })
            }
          }
          if (previousDoc?.price !== doc.price) {
            await writeAudit(req.payload, {
              actor: req.user,
              action: 'price_changed',
              resource: 'properties',
              resourceId: doc.id,
              oldValue: { price: previousDoc?.price },
              newValue: { price: doc.price },
              req,
            })
          }
        }
        return doc
      },
    ],
  },
  timestamps: true,
}
