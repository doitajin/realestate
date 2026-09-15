# Comprehensive Audit of Hardcoded i18n Strings in Payload Collections

> Generated on: 2026-09-13T11:39:09.204Z
> Total collections audited: 33

---

> ## ⚠️ HISTORICAL SNAPSHOT — superseded
>
> This document records the state as of **2026-09-13**. The findings table and the
> per-collection breakdown below are kept as a historical record of *where* the
> literals were. Everything under "Original resolution" describes that day, not today.
>
> **Two claims in it were too broad, and are corrected here:**
>
> 1. **Scope.** The sweep covered `src/collections/` only. It therefore did not prove
>    "no hardcoded bilingual literals remain" for the project. `src/globals/` and
>    `src/lib/` still held them (`SeoSettings.ts`, `SiteSettings.ts`, `reviewFields.ts`),
>    and `src/lib/uploadConstraints.ts` held a fourth variant.
> 2. **Shape.** It searched for `{ en: '…', ar: '…' }` object literals only. The same
>    defect written as a locale-gated ternary (`req.locale === 'ar' ? '…' : '…'`) was
>    invisible to it — and it was present in four files.
>
> **Also stale below:** the five `scripts/*.mjs` helpers in the tooling table were
> removed once the extraction was done. Only `verify-collection-labels.ts` survives,
> and it has since been extended into the authoritative gate.

## Current state — the authoritative gates

Hardcoded bilingual copy is now covered in **both** shapes, project-wide, by one gate.
Run `npx tsx scripts/verify-collection-labels.ts`; it exits non-zero on any finding.

| Gate | Covers | Fails on |
| :--- | :--- | :--- |
| **PART A** | `labels[…]` accessors | an accessor that resolves to nothing in either locale |
| **PART A2** | catalogue values | a blank `en`/`ar` value |
| **PART D** | config source (`src/collections`, `src/globals`, `payload.config.ts`, `src/lib/reviewFields.ts`) | an inline `{ en: '…', ar: '…' }` literal |
| **PART D2** | **all of `src/**/*.{ts,tsx}`** | a locale-gated string ternary, e.g. `req.locale === 'ar' ? '…' : '…'` |
| **PART B** | admin label coverage | a label that is a plain `string` rather than an `{ en, ar }` object |
| `scripts/verify-admin-i18n-keys.cjs` | every `t('…')` call site | a key missing from either locale; `en`/`ar` parity drift |
| `scripts/audit-localized-flags.ts --triage` | field flags | a translatable text field lacking `localized: true` |

Both `PART D` and `PART D2` are **break-tested**. A gate that reports zero must be proven
to fail when the defect is injected, or the zero is indistinguishable from a broken check.
`PART D2` was validated with a 10-case probe: five true shapes flagged with a correct
`file:line`, five non-copy shapes correctly ignored (locale *codes* such as `? 'ar' : 'en'`
and `? 'ar-OM' : 'en-OM'`, plus ternaries carrying no locale test).

**Current numbers:** `src/i18n/collections.{en,ar}.json` hold **1538 keys each**, 0 blanks,
identical key order. `inline {en,ar} literals: 0`, `bilingual string ternaries: 0`.

Where copy belongs, by layer: admin *labels* → the `collections.*` catalogue via
`labels[…]`; admin *client* chrome → `ADMIN_LABELS` / `INSIGHT_LABELS` (Payload's client
translation filter strips custom keys); server-side *validation* messages → `pickLocalized()`
from `src/i18n/localized.ts` plus a local table; frontend → `useTranslations` /
`getTranslations`.

---

## Original resolution (2026-09-13) — historical record

**All 747 inline bilingual literals were extracted** into the central i18n catalogue
(`src/i18n/collections.{en,ar}.json`) and referenced through the shared `@/i18n` label
tree. No hardcoded `{ en: '…', ar: '…' }` literal remained in **`src/collections/`**
(the directory this audit covered — see the scope correction above).

| Metric | Before | After |
| :--- | ---: | ---: |
| Hardcoded bilingual literals | 747 | **0** |
| Catalogue keys (`en` / `ar`) | 667 | **1424** |
| Key collisions | — | 0 |
| Missing translations | — | 0 |

### How it was fixed

1. **Extraction codemod** — `scripts/extract-i18n-labels.mjs` parses each
   collection file, attributes every inline literal to its owning field via a
   structural (depth-aware) path index, and rewrites it to a `labels[…]` lookup.
   Keys are semantic, not positional:

   | Literal position | Rewritten to |
   | :--- | :--- |
   | Tab `label:` | `labels['<slug>'].tabs.<tabKey>` |
   | Field `label:` | `labels['<slug>'].fields['<fieldPath>']` |
   | `admin.description:` | `labels['<slug>'].descriptions['<fieldPath>']` |
   | Select option `label:` | `labels['<slug>'].options['<fieldPath>']['<value>']` |

   `<fieldPath>` is array-aware (e.g. `floorPlans.startingPrice`), so identically
   named fields in different arrays never collide.

2. **Catalogue merge** — `scripts/merge-i18n-labels.mjs` unions the extracted
   entries into `src/i18n/collections.{en,ar}.json`, preserving existing keys and
   writing a stable, alphabetically sorted file.

3. **Loader** — `src/i18n/index.ts` `unflattenCollections()` now understands the
   canonical `options.<fieldPath>.<value>` shape (previously options were only
   reachable via the legacy `fields.<field>.options.<value>` nesting, which it
   still accepts for backwards compatibility).

4. **Legacy key normalisation** — 79 pre-existing `fields.<field>.options.<value>`
   entries per language were migrated to the canonical `options.<field>.<value>`
   shape. Their runtime behaviour is unchanged.

### Verification tooling (as of 2026-09-13)

> **These five `.mjs` helpers no longer exist** — they were one-shot codemods and were
> removed once the extraction was complete. They are listed here only to document how
> the 2026-09-13 work was done. The live gate is `scripts/verify-collection-labels.ts`
> (see "Current state" at the top of this document).

| Script | Purpose | Status today |
| :--- | :--- | :--- |
| `scripts/count-hardcoded-i18n.mjs` | Counts remaining inline bilingual literals (expects **0**). | removed |
| `scripts/extract-i18n-labels.mjs` | The codemod (dry-run by default; `--write` to apply). Idempotent. | removed |
| `scripts/merge-i18n-labels.mjs` | Merges extracted keys into the catalogue. | removed |
| `scripts/verify-i18n-extraction.mjs` | Cross-checks extraction coverage against this audit's findings table. | removed |
| `scripts/verify-i18n-references.mjs` | Static check that every `labels[…]` reference resolves in **both** locales. | removed — superseded by PART A |
| `scripts/verify-collection-labels.ts` | Runtime check that boots Payload and asserts every label is a complete `{ en, ar }` pair. | **live** — now PART A / A2 / B / D / D2 |

**Checks run on 2026-09-13:** `tsc --noEmit` clean · ESLint 0 errors · 1216 distinct i18n
references resolve · `en`/`ar` catalogues at full parity (1424 keys each, no empty values).

The catalogue has grown since: 1424 (2026-09-13) → 1505 → **1538** keys per locale.

---

## Summary Table

**Total Hardcoded i18n Strings Found:** **747** across **24 files**

| Collection File | Slug | Hardcoded Strings Count | Status |
| :--- | :--- | :---: | :--- |
| `Properties.ts` | `properties` | **489** | 🔴 High / Critical |
| `Projects.ts` | `projects` | **46** | 🔴 High / Critical |
| `PropertyCustomFields.ts` | `property-custom-fields` | **34** | 🟠 Medium |
| `Enquiries.ts` | `enquiries` | **33** | 🟠 Medium |
| `Users.ts` | `users` | **27** | 🟠 Medium |
| `AgentAvailability.ts` | `agent-availability` | **19** | 🟠 Medium |
| `LeadActivities.ts` | `lead-activities` | **14** | 🟠 Medium |
| `NotificationTemplates.ts` | `notification-templates` | **14** | 🟠 Medium |
| `ViewingRequests.ts` | `viewing-requests` | **14** | 🟠 Medium |
| `FollowUps.ts` | `follow-ups` | **9** | 🟡 Low |
| `Locations.ts` | `locations` | **8** | 🟡 Low |
| `SavedSearches.ts` | `saved-searches` | **8** | 🟡 Low |
| `AgentApplications.ts` | `agent-applications` | **6** | 🟡 Low |
| `DocumentTypes.ts` | `document-types` | **6** | 🟡 Low |
| `Notifications.ts` | `notifications` | **5** | 🟡 Low |
| `FeatureFlags.ts` | `feature-flags` | **3** | 🟡 Low |
| `PropertyTypes.ts` | `property-types` | **3** | 🟡 Low |
| `AiUsage.ts` | `ai-usage` | **2** | 🟡 Low |
| `Developers.ts` | `developers` | **2** | 🟡 Low |
| `Agents.ts` | `agents` | **1** | 🟡 Low |
| `BreachLogs.ts` | `breach-logs` | **1** | 🟡 Low |
| `ConsentLogs.ts` | `consent-logs` | **1** | 🟡 Low |
| `DataSubjectRequests.ts` | `data-subject-requests` | **1** | 🟡 Low |
| `Media.ts` | `media` | **1** | 🟡 Low |
| `Amenities.ts` | `amenities` | **0** | ✅ Fully Clean |
| `AmenityCategories.ts` | `amenity-categories` | **0** | ✅ Fully Clean |
| `AuditLogs.ts` | `audit-logs` | **0** | ✅ Fully Clean |
| `Favorites.ts` | `favorites` | **0** | ✅ Fully Clean |
| `FeatureCategories.ts` | `feature-categories` | **0** | ✅ Fully Clean |
| `Features.ts` | `features` | **0** | ✅ Fully Clean |
| `PropertySubtypes.ts` | `property-subtypes` | **0** | ✅ Fully Clean |
| `Reviews.ts` | `reviews` | **0** | ✅ Fully Clean |
| `Utilities.ts` | `utilities` | **0** | ✅ Fully Clean |

---

# Detailed Breakdown by Collection

## `AgentApplications.ts` (`slug: 'agent-applications'`)

**Total Hardcoded Instances:** 6

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 193 | Label | `-` | Applicant | المتقدم |
| 214 | Label | `location` | Experience | الخبرة |
| 227 | Label | `bio` | Review | المراجعة |
| 232 | Option | `status (value="pending")` | Pending | قيد الانتظار |
| 233 | Option | `status (value="approved")` | Approved | موافق عليه |
| 234 | Option | `value="rejected"` | Rejected | مرفوض |

---

## `AgentAvailability.ts` (`slug: 'agent-availability'`)

**Total Hardcoded Instances:** 19

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 39 | Label | `-` | Schedule | الجدول |
| 48 | Option | `kind (value="recurring")` | Recurring Hours | ساعات متكررة |
| 49 | Option | `kind (value="blocked")` | Blocked Time | وقت محظور |
| 62 | Label | `enabled` | Recurring Hours | ساعات متكررة |
| 68 | Option | `dayOfWeek (value="sunday")` | Sunday | الأحد |
| 69 | Option | `dayOfWeek (value="monday")` | Monday | الإثنين |
| 70 | Option | `value="tuesday"` | Tuesday | الثلاثاء |
| 71 | Option | `value="wednesday"` | Wednesday | الأربعاء |
| 72 | Label | `-` | Thursday | الخميس |
| 73 | Label | `-` | Friday | الجمعة |
| 74 | Label | `-` | Saturday | السبت |
| 82 | Description | `startTime` | 24h time, e.g. 09:00 | وقت بصيغة 24 ساعة، مثل: 09:00 |
| 85 | Description | `endTime` | 24h time, e.g. 17:00 | وقت بصيغة 24 ساعة، مثل: 17:00 |
| 91 | Label | `-` | Blocked Time | وقت محظور |
| 104 | Option | `blockReason (value="leave")` | Leave | إجازة |
| 105 | Option | `blockReason (value="meeting")` | Meeting | اجتماع |
| 106 | Option | `value="personal"` | Personal | شخصي |
| 107 | Option | `value="training"` | Training | تدريب |
| 108 | Label | `-` | Other | أخرى |

---

## `Agents.ts` (`slug: 'agents'`)

**Total Hardcoded Instances:** 1

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 55 | Description | `licenseExpiryDate` | Royal Decree 79/2025 — brokerage may only be performed under a valid licence. Expired licences are flagged in the admin list view. | المرسوم السلطاني 79/2025 — لا تُمارس الوساطة إلا بترخيص سارٍ. تظهر الرخص المنتهية في قائمة لوحة التحكم.',             },           },           label: labels['agents'].fields.licenseExpiryDate,         },       ],     },     {       type: 'row',       fields: [         { name: 'phone', type: 'text', localized: true, admin: { width: "50%" }, label: labels['agents'].fields.phone },         { name: 'email', type: 'email', admin: { width: '50% |

---

## `AiUsage.ts` (`slug: 'ai-usage'`)

**Total Hardcoded Instances:** 2

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 12 | Label | `-` | AI Usage | استخدام الذكاء الاصطناعي |
| 13 | Label | `-` | AI Usage | استخدام الذكاء الاصطناعي |

---

## `BreachLogs.ts` (`slug: 'breach-logs'`)

**Total Hardcoded Instances:** 1

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 107 | Description | `dueAt` | Statutory 72-hour notification deadline, derived from the detection time. | المهلة القانونية للإبلاغ (72 ساعة) محسوبة من وقت الاكتشاف.',             },           },           label: labels['breach-logs'].fields.dueAt,         },       ],     },     {       type: 'row',       fields: [         {           name: 'severity',           type: 'select',           required: true,           defaultValue: 'medium',           index: true,           admin: { width: '50% |

---

## `ConsentLogs.ts` (`slug: 'consent-logs'`)

**Total Hardcoded Instances:** 1

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 64 | Description | `email` | Kept in addition to the user link so guest consents remain provable after any account deletion. | يُحفظ بالإضافة إلى رابط المستخدم ليبقى إثبات موافقة الزوار قائماً بعد حذف الحساب.',             },           },           label: labels['consent-logs'].fields.email,         },       ],     },     {       type: 'row',       fields: [         {           name: 'purpose',           type: 'select',           required: true,           index: true,           admin: { width: '33.333% |

---

## `DataSubjectRequests.ts` (`slug: 'data-subject-requests'`)

**Total Hardcoded Instances:** 1

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 178 | Description | `dueAt` | Statutory 45-day response deadline, derived when the request is received. | المهلة القانونية للرد (45 يومًا) تُحسب عند استلام الطلب.',             },           },           label: labels['data-subject-requests'].fields.dueAt,         },       ],     },     {       name: 'details',       type: 'textarea',       label: labels['data-subject-requests'].fields.details,     },     {       type: 'row',       fields: [         {           name: 'handledBy',           type: 'relationship',           relationTo: 'users',           admin: { width: '33.333% |

---

## `Developers.ts` (`slug: 'developers'`)

**Total Hardcoded Instances:** 2

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 63 | Description | `developerLicenseNumber` | Royal Decree 79/2025 — a developer licence is required before any development project is initiated. | المرسوم السلطاني 79/2025 — يلزم ترخيص مطوّر قبل بدء أي مشروع تطوير.',             },           },           label: labels['developers'].fields['developerLicenseNumber'],         },         {           name: 'licenseExpiryDate',           type: 'date',           admin: { width: '50%', date: { pickerAppearance: 'dayOnly |
| 86 | Description | `assignedAgent` | Agent who manages this developer record. Agents see and edit only developers assigned to them. | الوكيل الذي يدير سجل المطوّر هذا. يرى الوكلاء ويحررون فقط المطوّرين المسندة إليهم. |

---

## `DocumentTypes.ts` (`slug: 'document-types'`)

**Total Hardcoded Instances:** 6

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 35 | Option | `accessLevel (value="public")` | Public | عام |
| 36 | Option | `accessLevel (value="customer")` | Customer | عميل |
| 37 | Option | `accessLevel (value="agent")` | Agent | وكيل |
| 38 | Option | `value="manager"` | Manager | مدير |
| 39 | Label | `-` | Admin | مدير النظام |
| 40 | Label | `-` | Super Admin | مدير أعلى |

---

## `Enquiries.ts` (`slug: 'enquiries'`)

**Total Hardcoded Instances:** 33

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 103 | Label | `-` | Enquiry | الاستفسار |
| 107 | Label | `-` | Lead Source | مصدر العميل المحتمل |
| 125 | Option | `preferredContactMethod (value="email")` | Email | بريد إلكتروني |
| 126 | Option | `value="phone"` | Phone | هاتف |
| 127 | Option | `value="whatsapp"` | WhatsApp | واتساب |
| 137 | Label | `-` | Property, Project & Message | العقار والمشروع والرسالة |
| 161 | Option | `enquiryType (value="general")` | General Inquiry | استفسار عام |
| 162 | Option | `enquiryType (value="brochure_download")` | Brochure Download | تحميل الكتيب |
| 163 | Option | `value="site_visit"` | Site Visit / Tour | زيارة الموقع / جولة |
| 164 | Label | `-` | Investment Consultation | استشارة استثمارية |
| 174 | Option | `unitInterest (value="any")` | Any / All Layouts | أي / جميع التصاميم |
| 175 | Option | `unitInterest (value="1bed")` | 1 Bedroom | غرفة نوم واحدة |
| 176 | Option | `value="2bed"` | 2 Bedrooms | غرفتا نوم |
| 177 | Label | `-` | 3+ Bedrooms / Penthouse | 3+ غرف نوم / بنتهاوس |
| 178 | Label | `-` | Villa / Townhouse | فيلا / تاون هاوس |
| 179 | Label | `-` | Full Floor / Investor Package | طابق كامل / حزمة مستثمر |
| 192 | Label | `message` | Assignment & Status | التعيين والحالة |
| 196 | Label | `-` | Assignment | التعيين |
| 209 | Label | `-` | Status & Priority | الحالة والأولوية |
| 219 | Option | `status (value="new")` | New | جديد |
| 220 | Option | `status (value="contacted")` | Contacted | تم التواصل |
| 221 | Option | `value="qualified"` | Qualified | مؤهل |
| 222 | Label | `-` | Viewing Requested | طلب معاينة |
| 223 | Label | `-` | Viewing Scheduled | تم جدولة المعاينة |
| 224 | Label | `-` | Negotiating | قيد التفاوض |
| 225 | Label | `-` | Converted | تم التحويل |
| 226 | Label | `-` | Lost | فائت |
| 238 | Option | `priority (value="low")` | Low | منخفضة |
| 239 | Option | `priority (value="normal")` | Normal | عادية |
| 240 | Option | `value="high"` | High | عالية |
| 241 | Option | `value="urgent"` | Urgent | عاجلة |
| 328 | Label | `-` | Internal | داخلي |
| 332 | Label | `-` | System & Notes | النظام والملاحظات |

---

## `FeatureFlags.ts` (`slug: 'feature-flags'`)

**Total Hardcoded Instances:** 3

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 51 | Option | `environment (value="all")` | All | الكل |
| 52 | Option | `environment (value="development")` | Development | التطوير |
| 53 | Option | `environment (value="production")` | Production | الإنتاج |

---

## `FollowUps.ts` (`slug: 'follow-ups'`)

**Total Hardcoded Instances:** 9

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 87 | Option | `priority (value="low")` | Low | منخفضة |
| 88 | Option | `priority (value="normal")` | Normal | عادية |
| 89 | Option | `priority (value="high")` | High | عالية |
| 90 | Option | `value="urgent"` | Urgent | عاجلة |
| 110 | Option | `status (value="pending")` | Pending | قيد الانتظار |
| 111 | Option | `status (value="in_progress")` | In Progress | قيد التنفيذ |
| 112 | Option | `status (value="completed")` | Completed | مكتمل |
| 113 | Option | `value="cancelled"` | Cancelled | ملغى |
| 114 | Label | `-` | Overdue | متأخر |

---

## `LeadActivities.ts` (`slug: 'lead-activities'`)

**Total Hardcoded Instances:** 14

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 65 | Option | `type (value="call")` | Call | مكالمة |
| 66 | Option | `type (value="whatsapp")` | WhatsApp | واتساب |
| 67 | Option | `type (value="email")` | Email | بريد إلكتروني |
| 68 | Option | `value="meeting"` | Meeting | اجتماع |
| 69 | Label | `-` | Note | ملاحظة |
| 70 | Label | `-` | Viewing | معاينة |
| 71 | Label | `-` | Follow-up | متابعة |
| 72 | Label | `-` | Status Change | تغيير الحالة |
| 88 | Option | `outcome (value="answered")` | Answered | تم الرد |
| 89 | Option | `outcome (value="no_answer")` | No Answer | لا يوجد رد |
| 90 | Option | `outcome (value="busy")` | Busy | مشغول |
| 91 | Option | `value="interested"` | Interested | مهتم |
| 92 | Label | `-` | Not Interested | غير مهتم |
| 93 | Label | `-` | Call Back | إعادة الاتصال |

---

## `Locations.ts` (`slug: 'locations'`)

**Total Hardcoded Instances:** 8

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 24 | Label | `-` | Details | التفاصيل |
| 39 | Option | `type (value="governorate")` | Governorate | محافظة |
| 40 | Option | `type (value="wilayat")` | Wilayat | ولاية |
| 41 | Option | `value="city"` | City | مدينة |
| 42 | Option | `value="area"` | Area | منطقة |
| 43 | Label | `-` | Neighborhood | حي |
| 44 | Label | `-` | Landmark | معلم |
| 56 | Label | `code` | Geo & Display | الجغرافيا والعرض |

---

## `Media.ts` (`slug: 'media'`)

**Total Hardcoded Instances:** 1

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 57 | Description | `uploadedBy` | User who uploaded this file. | المستخدم الذي رفع هذا الملف. |

---

## `NotificationTemplates.ts` (`slug: 'notification-templates'`)

**Total Hardcoded Instances:** 14

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 20 | Description | `-` | Editable copy for system notifications. The Key is resolved at send time by notifyUser(); if no row matches a key the built-in bilingual text is used. Turning a template off stops that notification completely. Bodies are single-language and are delivered to every locale. | نصوص قابلة للتعديل لإشعارات النظام. يستخدم النظام المفتاح عند الإرسال؛ وإذا لم يوجد صف مطابق يُستخدم النص المدمج ثنائي اللغة. إيقاف القالب يوقف الإشعار تمامًا. النص بلغة واحدة ويُرسل لكل اللغات.',     },   },   hooks: {     afterChange: [invalidateCache],     afterDelete: [invalidateCache],   },   access: {     read: ({ req: { user } }) =>       !!user && (user.role === 'super_admin' \|\| user.role === 'admin'),     create: ({ req: { user } }) => user?.role === 'super_admin',     update: ({ req: { user } }) => user?.role === 'super_admin',     delete: deleteSuperAdminOnly,   },   fields: [     {       name: 'key',       type: 'text',       required: true,       unique: true,       index: true,       label: labels['notification-templates'].fields.key,       admin: { description: { en: 'Stable machine key used by the system to resolve this template (e.g. enquiry_received).', ar: 'مفتاح آلي ثابت يستخدمه النظام لاستدعاء هذا القالب (مثال: enquiry_received). |
| 57 | Option | `category (value="enquiry")` | Enquiry | استفسار |
| 58 | Option | `category (value="viewing")` | Viewing | معاينة |
| 59 | Option | `category (value="property")` | Property | عقار |
| 60 | Option | `value="lead"` | Lead | عميل محتمل |
| 61 | Label | `-` | Account | حساب |
| 62 | Label | `-` | System | نظام |
| 71 | Option | `channel (value="in_app")` | In-app only | داخل التطبيق فقط |
| 72 | Option | `channel (value="email")` | Email only | البريد الإلكتروني فقط |
| 73 | Option | `value="both"` | Email + In-app | البريد الإلكتروني وداخل التطبيق |
| 77 | Description | `-` | Where this notification is delivered: In-app only skips email/WhatsApp/SMS, Email only skips the in-app inbox, Email + In-app sends both. | قناة التسليم: داخل التطبيق فقط يتخطى البريد/واتساب/رسائل نصية، البريد فقط يتخطى صندوق الإشعارات، والاثنان يرسل للقناتين.',         },       },     },     {       name: 'enabled',       type: 'checkbox',       defaultValue: true,       index: true,       label: labels['notification-templates'].fields.enabled,       admin: {         description: {           en: 'Turn off to stop this notification from being sent at all (it does not fall back to the built-in text).',           ar: 'أوقفه لمنع إرسال هذا الإشعار نهائيًا (لن يتم استخدام النص المدمج كبديل).',         },       },     },     {       name: 'subject',       type: 'text',       label: labels['notification-templates'].fields.subject,       admin: { description: { en: 'Supports {{variable}} tokens, e.g. "New enquiry from {{customerName}}".', ar: 'يدعم متغيرات {{variable}}، مثل: "استفسار جديد من {{customerName}}". |
| 107 | Description | `body` | Template body. Use {{variable}} tokens (see Variables list). | محتوى القالب. استخدم متغيرات {{variable}} (انظر قائمة المتغيرات). |
| 113 | Description | `variables` | Document the {{tokens}} this template supports. Shown as a reference when editing/previewing. | وثّق المتغيرات {{tokens}} التي يدعمها هذا القالب. تظهر كمرجع عند التحرير/المعاينة. |
| 134 | Description | `sampleData` | JSON object of sample values used to preview token substitution, e.g. {"customerName":"Ajin","propertyTitle":"Marina Heights"}. | كائن JSON بقيم عينة لمعاينة استبدال المتغيرات، مثل: {"customerName":"Ajin","propertyTitle":"Marina Heights"}. |

---

## `Notifications.ts` (`slug: 'notifications'`)

**Total Hardcoded Instances:** 5

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 58 | Option | `type (value="system")` | System | نظام |
| 59 | Option | `type (value="lead")` | Lead | عميل محتمل |
| 60 | Option | `type (value="viewing")` | Viewing | معاينة |
| 61 | Option | `value="property"` | Property | عقار |
| 62 | Label | `-` | Enquiry | استفسار |

---

## `Projects.ts` (`slug: 'projects'`)

**Total Hardcoded Instances:** 46

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 64 | Label | `-` | Project Info | معلومات المشروع |
| 111 | Label | `assignedAgent` | Assigned Agent | الوكيل المعيّن |
| 114 | Description | `-` | Agent who manages this project. Agents see only projects assigned to them (or unassigned "common" ones). | الوكيل الذي يدير هذا المشروع. يرى الوكلاء فقط المشاريع المعينة لهم (أو غير المعينة "العامة"). |
| 133 | Option | `projectType (value="residential")` | Residential Community | مجتمع سكني |
| 134 | Option | `projectType (value="commercial")` | Commercial Complex | مجمع تجاري |
| 135 | Option | `value="mixed_use"` | Mixed-Use Development | تطوير متعدد الاستخدامات |
| 136 | Label | `-` | Resort & Hospitality | منتجع وضيافة |
| 158 | Label | `description` | Price & Units | السعر والوحدات |
| 168 | Description | `startingPrice` | Minimum unit starting price in OMR | أقل سعر بداية للوحدة بالريال العماني |
| 174 | Description | `priceRangeMax` | Maximum unit price | أقصى سعر للوحدة |
| 202 | Option | `ownershipType (value="freehold")` | Freehold (All Nationalities) | ملكية حرة (جميع الجنسيات) |
| 203 | Option | `ownershipType (value="gcc_only")` | GCC Nationals Only | مواطنو دول الخليج فقط |
| 204 | Option | `value="citizen_only"` | Omani Nationals Only | المواطنون العمانيون فقط |
| 205 | Label | `-` | Leasehold (Usufruct) | حق انتفاع (إحياء) |
| 217 | Label | `-` | Milestones | المراحل |
| 226 | Option | `status (value="draft")` | Draft | مسودة |
| 227 | Option | `status (value="planning")` | Planning | تخطيط |
| 228 | Option | `status (value="active")` | Active | نشط |
| 229 | Option | `value="completed"` | Completed | مكتمل |
| 230 | Label | `-` | Archived | مؤرشف |
| 241 | Option | `completionStatus (value="ready")` | Ready for Handover | جاهز للتسليم |
| 242 | Option | `completionStatus (value="under_construction")` | Under Construction | قيد البناء |
| 243 | Option | `value="off_plan"` | Off Plan Launch | إطلاق على المخطط |
| 256 | Description | `expectedCompletionDate` | e.g. Q4 2026 or December 2026 | مثل الربع الرابع 2026 أو ديسمبر 2026 |
| 263 | Description | `constructionProgress` | Completion percentage (0 to 100) | نسبة الإكمال (0 إلى 100) |
| 321 | Label | `milestones` | Custom Construction Milestones | مراحل البناء المخصصة |
| 329 | Description | `phase` | e.g. Phase 1 | مثل المرحلة 1 |
| 335 | Description | `title` | e.g. Structural Superstructure | مثل الهيكل الإنشائي |
| 341 | Option | `status (value="completed")` | Completed | مكتمل |
| 342 | Option | `status (value="in_progress")` | In Progress | قيد التنفيذ |
| 343 | Option | `value="upcoming"` | Upcoming | قادم |
| 356 | Description | `timeframe` | e.g. Completed Q1 2025 | مثل مكتمل الربع الأول 2025 |
| 372 | Label | `-` | Media & Assets | الوسائط والأصول |
| 391 | Description | `brochure` | Official PDF brochure for instant download | نشرة PDF رسمية للتحميل الفوري |
| 404 | Description | `masterPlan` | Master site plan high-res image/document | صورة/مستند المخطط الرئيسي للموقع عالي الدقة |
| 409 | Description | `virtualTourUrl` | Matterport or 360 virtual tour URL | رابط جولة Matterport أو افتراضية 360 |
| 426 | Label | `-` | Units & Floor Plans | الوحدات والمخططات |
| 431 | Label | `floorPlans` | Unit Floor Plans | مخططات طوابق الوحدات |
| 440 | Description | `title` | e.g. 2-Bedroom Luxury Suite (Type A) | مثل جناح فاخر من غرفتين (النوع A) |
| 471 | Description | `builtUpArea` | Area in sqm | المساحة بالمتر المربع |
| 477 | Description | `startingPrice` | Starting price in OMR | سعر البداية بالريال العماني |
| 488 | Label | `-` | Amenities & Features | المرافق والمزايا |
| 507 | Label | `customHighlights` | Custom Lifestyle Highlights | نقاط نمط الحياة المخصصة |
| 523 | Description | `icon` | Pick an icon from the picker | اختر أيقونة من المحدد |
| 543 | Label | `-` | Location & Map | الموقع والخريطة |
| 588 | Label | `addressLine` | Ratings & Reviews | التقييمات والمراجعات |

---

## `Properties.ts` (`slug: 'properties'`)

**Total Hardcoded Instances:** 489

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 65 | Label | `-` | Property Listing | التدوين العقاري |
| 73 | Label | `title` | Listing Title | عنوان التدوين |
| 79 | Description | `-` | The main headline shown to buyers and renters on the website. Make it descriptive — e.g. "Spacious 3-Bedroom Villa with Sea View in Muscat Hills". | العنوان الرئيسي المعروض للمشترين والمستأجرين على الموقع. اجعله وصفياً — مثلاً "فيلا فسيحة من 3 غرف نوم مع إطلالة بحرية في مسقط هيلز". |
| 85 | Label | `shortTitle` | Short Display Name | اسم العرض المختصر |
| 89 | Description | `shortTitle` | A shorter version used in search result cards and listing grids. Keep it under 40 characters. | نسخة مختصرة تُستخدم في بطاقات نتائج البحث وقوائم التدوينات. اجعلها أقل من 40 حرفاً. |
| 100 | Label | `slug` | URL Slug (Web Address) | الرابط (عنوان الويب) |
| 107 | Description | `-` | Auto-generated from the title. Forms the web address for this listing (e.g. /properties/luxury-villa-muscat). Leave blank to auto-fill. | يتم إنشاؤه تلقائياً من العنوان. يُشكّل عنوان الويب لهذا التدوين (مثل /properties/luxury-villa-muscat). اتركه فارغاً للتعبئة التلقائية. |
| 113 | Label | `externalReference` | External Reference / Portal ID | المرجع الخارجي / معرف البوابة |
| 117 | Description | `externalReference` | Your agency internal code or portal ID (e.g. ORN12345, PROP-2024-001). | الرمز الداخلي للوكالة أو معرف البوابة (مثل ORN12345، PROP-2024-001). |
| 125 | Label | `shortDescription` | Brief Summary | ملخص موجز |
| 128 | Description | `shortDescription` | 1-2 sentence overview shown in search results and listing cards. This is the first text a buyer or renter reads — make it compelling. | نظرة عامة من جملة أو جملتين تُعرض في نتائج البحث وبطاقات التدوين. هذا أول نص يقرؤه المشتري أو المستأجر — اجعله جذاباً. |
| 134 | Label | `description` | Full Property Description | الوصف الكامل للعقار |
| 148 | Description | `-` | Detailed write-up for the property dedicated page. Include highlights, features, location benefits, and any special selling points. Use the AI button to help draft or improve the text. | وصف تفصيلي لصفحة العقار المخصصة. يتضمن أبرز المميزات والخصائص وفوائد الموقع وأي نقاط بيع خاصة. استخدم زر الذكاء الاصطناعي للمساعدة في صياغة النص أو تحسينه. |
| 157 | Label | `purpose` | Listing Purpose | غرض التدوين |
| 159 | Option | `purpose (value="sale")` | For Sale | للبيع |
| 160 | Option | `purpose (value="rent")` | For Rent | للإيجار |
| 161 | Option | `value="lease"` | For Lease (Long-Term) | للتأجير طويل الأمد |
| 168 | Description | `-` | Is this property being sold, rented out, or offered on a long-term lease? | هل هذا العقار معروض للبيع أم للإيجار أم للتأجير طويل الأمد؟ |
| 174 | Label | `category` | Property Category | فئة العقار |
| 176 | Option | `category (value="residential")` | Residential (Home / Apartment) | سكني (منزل / شقة) |
| 177 | Option | `value="commercial"` | Commercial (Office / Shop / Warehouse) | تجاري (مكتب / محل / مستودع) |
| 178 | Option | `value="land"` | Land / Plot | أرض / قطعة |
| 183 | Description | `-` | The broad category this property falls under. This controls which additional fields appear on other tabs. | الفئة العامة التي يقع تحتها هذا العقار. يتحكم في الحقول الإضافية التي تظهر في التبويبات الأخرى. |
| 194 | Label | `propertyType` | Property Type | نوع العقار |
| 200 | Description | `-` | Choose a specific property type (e.g. Apartment, Villa, Townhouse, Office, Shop). Types are managed in Catalog. | اختر نوعاً محدداً للعقار (مثل شقة، فيلا، تاون هاوس، مكتب، محل). تُدار الأنواع في الكتالوج. |
| 206 | Label | `propertySubtype` | Property Sub-Type | النوع الفرعي للعقار |
| 213 | Description | `-` | A more specific classification (e.g. Studio, Penthouse, Corner Unit). Options update based on the selected Property Type above. | تصنيف أكثر تحديداً (مثل ستوديو، بنتهاوس، وحدة زاوية). تتحدث الخيارات بناءً على نوع العقار المحدد أعلاه. |
| 224 | Label | `listingCategory` | Listing Promotion Tier | مستوى ترويج التدوين |
| 226 | Option | `listingCategory (value="standard")` | Standard — Regular listing | عادي — تدوين اعتيادي |
| 227 | Option | `value="featured"` | Featured — Highlighted on search results | مميز — مبرز في نتائج البحث |
| 228 | Option | `value="premium"` | Premium — Top placement across the site | مميز جداً — أعلى مرتبة في الموقع |
| 229 | Label | `-` | New Launch — Just released or off-plan | إطلاق جديد — تم إصداره للتو أو على المخطط |
| 234 | Description | `-` | Controls how prominently this listing is displayed. Featured and Premium listings appear higher in search results. | يتحكم في مدى بروز عرض هذا التدوين. تظهر التدوينات المميزة والمميزة جداً في مراتب أعلى في نتائج البحث. |
| 240 | Label | `listingSource` | How Was This Listing Added? | كيف تمت إضافة هذا التدوين؟ |
| 242 | Option | `listingSource (value="website")` | Website — Added through the website | الموقع — تمت الإضافة عبر الموقع |
| 243 | Option | `value="agent"` | Agent — Added by an agent | وكيل — أضافه وكيل |
| 244 | Option | `value="import"` | Import — Imported from a data file | استيراد — تم استيراده من ملف بيانات |
| 245 | Label | `-` | Portal — Sourced from a property portal | بوابة — مصدره بوابة عقارية |
| 250 | Description | `-` | Records where this listing originated. Useful for tracking which channels generate the most listings. | يسجل مصدر هذا التدوين. مفيد لتتبع القنوات التي تولد أكبر عدد من التدوينات. |
| 261 | Label | `status` | Listing Status | حالة التدوين |
| 263 | Option | `status (value="draft")` | Draft — Not yet submitted | مسودة — لم تُرسل بعد |
| 264 | Option | `status (value="pending_review")` | Pending Review — Awaiting approval | قيد المراجعة — في انتظار الموافقة |
| 265 | Option | `value="approved"` | Approved — Ready to publish | معتمد — جاهز للنشر |
| 266 | Label | `-` | Published — Live on the website | منشور — معروض على الموقع |
| 267 | Label | `-` | Reserved — Held for a buyer or renter | محجوز — محفوظ لمشتر أو مستأجر |
| 268 | Label | `-` | Sold — Property has been sold | مباع — تم بيع العقار |
| 269 | Label | `-` | Rented — Property is now rented | مؤجر — العقار مؤجر الآن |
| 270 | Label | `-` | Leased — Property is leased out | مؤجر طويل الأمد — العقار مؤجر بعقد طويل |
| 271 | Label | `-` | Withdrawn — Removed from market | مسحوب — تمت إزالته من السوق |
| 272 | Label | `-` | Expired — Listing has expired | منتهي الصلاحية — انتهت صلاحية التدوين |
| 273 | Label | `-` | Rejected — Did not pass review | مرفوض — لم يجتز المراجعة |
| 274 | Label | `-` | Archived — Closed, no longer active | مؤرشف — مغلق، لم يعد نشطاً |
| 282 | Description | `-` | The current stage of this listing in the workflow. Only admins can change the status. Start with "Draft" and submit for review. | المرحلة الحالية لهذا التدوين في سير العمل. يمكن للمشرفين فقط تغيير الحالة. ابدأ بـ "مسودة" وأرسل للمراجعة. |
| 288 | Label | `visibility` | Who Can See This Listing? | من يمكنه رؤية هذا التدوين؟ |
| 290 | Option | `visibility (value="public")` | Public — Visible to everyone on the website | عام — مرئي للجميع على الموقع |
| 291 | Option | `value="private"` | Private — Hidden from public search | خاص — مخفي من البحث العام |
| 297 | Description | `-` | Set to "Private" to hide this listing from the public website while keeping it accessible internally. | اضبط على "خاص" لإخفاء هذا التدوين من الموقع العام مع إبقائه متاحاً داخلياً. |
| 305 | Label | `internalTitle` | Internal Reference Title (Staff Only) | عنوان المرجع الداخلي (للموظفين فقط) |
| 308 | Description | `-` | An internal nickname or code used by staff only — never shown publicly. Useful for quick identification in the admin panel. | اسم مستعار أو رمز داخلي يستخدمه الموظفون فقط — لا يُعرض علناً أبداً. مفيد للتعرف السريع في لوحة الإدارة. |
| 316 | Label | `-` | Price & Costs | السعر والتكاليف |
| 324 | Label | `price` | Asking Price | سعر الطلب |
| 330 | Description | `-` | The listed sale or rent price. The currency is set globally in Site Settings (Currency tab). For rentals, this is the price per period (see "Price is Per" below). | سعر البيع أو الإيجار المدرج. تُحدد العملة عالمياً في إعدادات الموقع (تبويب العملة). للإيجارات، هذا هو السعر لكل فترة (انظر "السعر لكل" أدناه). |
| 336 | Label | `priceType` | Price Negotiability | قابلية التفاوض على السعر |
| 338 | Option | `priceType (value="fixed")` | Fixed — Non-negotiable price | ثابت — سعر غير قابل للتفاوض |
| 339 | Option | `value="negotiable"` | Negotiable — Open to offers | قابل للتفاوض — مفتوح للعروض |
| 340 | Option | `value="on_request"` | On Request — Contact agent for price | عند الطلب — تواصل مع الوكيل للسعر |
| 345 | Description | `-` | Is the asking price firm, or is there room to negotiate? "On Request" hides the price and prompts buyers to contact the agent. | هل سعر الطلب ثابت أم هناك مجال للتفاوض؟ "عند الطلب" يخفي السعر ويدعو المشترين للتواصل مع الوكيل. |
| 356 | Label | `pricePeriod` | Price is Per... | السعر لكل... |
| 358 | Option | `pricePeriod (value="total")` | Total (One-time / Full price) | الإجمالي (دفعة واحدة / السعر الكامل) |
| 359 | Option | `value="daily"` | Daily | يومياً |
| 360 | Option | `value="weekly"` | Weekly | أسبوعياً |
| 361 | Label | `-` | Monthly | شهرياً |
| 362 | Label | `-` | Quarterly (every 3 months) | ربع سنوي (كل 3 أشهر) |
| 363 | Label | `-` | Half Yearly (every 6 months) | نصف سنوي (كل 6 أشهر) |
| 364 | Label | `-` | Yearly / Annual | سنوياً |
| 369 | Description | `-` | For rentals — is the price above per month, per year, etc.? For sales, keep as "Total". | للإيجارات — هل السعر أعلاه شهرياً، سنوياً، إلخ؟ للبيع، أبقِ "الإجمالي". |
| 375 | Label | `originalPrice` | Original / Previous Price | السعر الأصلي / السابق |
| 379 | Description | `originalPrice` | The price before any reduction. If set, the website may show a "Price Reduced" badge or strikethrough original price. | السعر قبل أي تخفيض. إذا تم تعيينه، قد يعرض الموقع شارة "تم تخفيض السعر" أو السعر الأصلي يتوسطه خط. |
| 390 | Label | `minimumPrice` | Minimum Acceptable Price | الحد الأدنى للسعر المقبول |
| 394 | Description | `minimumPrice` | The lowest price the seller or agent will accept. This is internal — never shown publicly. Used by agents during negotiations. | أقل سعر يقبله البائع أو الوكيل. هذا داخلي — لا يُعرض علناً أبداً. يستخدمه الوكلاء أثناء التفاوض. |
| 400 | Label | `depositAmount` | Security Deposit | عربون الأمان |
| 404 | Description | `depositAmount` | The refundable security deposit amount required, typically for rental properties. | مبلغ عربون الأمان القابل للاسترداد المطلوب، عادةً للعقارات المؤجرة. |
| 415 | Label | `serviceCharge` | Annual Service Charge (/year) | رسوم الخدمة السنوية (/سنة) |
| 419 | Description | `serviceCharge` | Yearly community or building service fee charged to the owner — covers shared area maintenance, security, landscaping etc. | رسوم خدمة المجتمع أو المبنى السنوية التي يتحملها المالك — تشمل صيانة المناطق المشتركة والأمن والتنسيق landscaping إلخ. |
| 425 | Label | `maintenanceFee` | Annual Maintenance Fee (/year) | رسوم الصيانة السنوية (/سنة) |
| 429 | Description | `maintenanceFee` | Annual fee paid to building management for maintaining common areas and facilities. | الرسوم السنوية المدفوعة لإدارة المبنى لصيانة المناطق والمرافق المشتركة. |
| 440 | Label | `hoaFee` | Homeowners Association (HOA) Fee (/year) | رسوم جمعية مالكي المنازل (/سنة) |
| 444 | Description | `hoaFee` | Annual HOA or community management fee. Covers shared amenities management in gated communities and master developments. | رسوم جمعية المالكين أو إدارة المجتمع السنوية. تشمل إدارة المرافق المشتركة في المجتمعات المسوّرة والمشاريع الكبرى. |
| 450 | Label | `commissionAmount` | Agent Commission (Staff Only) | عمولة الوكيل (للموظفين فقط) |
| 455 | Description | `-` | The commission earned by the agent on this listing. Visible to staff only — never shown publicly. | العمولة التي يحققها الوكيل على هذا التدوين. مرئية للموظفين فقط — لا تُعرض علناً. |
| 463 | Label | `commissionType` | Commission Type (Staff Only) | نوع العمولة (للموظفين فقط) |
| 465 | Option | `commissionType (value="fixed")` | Fixed Amount | مبلغ ثابت |
| 466 | Option | `commissionType (value="percent")` | Percentage of Sale Price (%) | نسبة من سعر البيع (%) |
| 472 | Description | `-` | Is the commission a fixed amount or a percentage of the sale/rent price? | هل العمولة مبلغ ثابت أم نسبة من سعر البيع/الإيجار؟ |
| 480 | Label | `-` | Location & Address | الموقع والعنوان |
| 485 | Label | `location` | Area / District | المنطقة / الحي |
| 490 | Description | `location` | Select the general area or district where this property is located. Locations are managed in the Catalog section. | اختر المنطقة العامة أو الحي حيث يقع هذا العقار. تُدار المواقع في قسم الكتالوج. |
| 495 | Label | `-` | Full Address Details (expand to fill in) | تفاصيل العنوان الكامل (وسّع ليتم ملؤها) |
| 501 | Label | `address` | Address Breakdown | تفصيل العنوان |
| 503 | Label | `country` | Country | الدولة |
| 503 | Description | `country` | e.g. Oman | مثل عُمان |
| 504 | Label | `governorate` | Governorate | المحافظة |
| 504 | Description | `governorate` | e.g. Muscat, Dhofar, North Al Batinah | مثل مسقط، ظفار، شمال الباطنة |
| 505 | Label | `wilayat` | Wilayat (Province / District) | الولاية (المحافظة / الحي) |
| 505 | Description | `wilayat` | e.g. Seeb, Mutrah, Bawshar | مثل سيب، مطرح، بوشر |
| 506 | Label | `city` | City | المدينة |
| 506 | Description | `city` | e.g. Muscat, Salalah, Sohar | مثل مسقط، صلالة، صحار |
| 507 | Label | `area` | Neighbourhood / Area Name | اسم الحي / المنطقة |
| 507 | Description | `area` | e.g. Madinat Al Sultan Qaboos, Al Khuwair, Qurum | مثل مدينة السلطان قابوس، الخوير، قرم |
| 508 | Label | `neighborhood` | Sub-Area / Street District | المنطقة الفرعية / حي الشارع |
| 508 | Description | `neighborhood` | A more specific local area within the neighbourhood | منطقة محلية أكثر تحديداً داخل الحي |
| 509 | Label | `street` | Street Name | اسم الشارع |
| 509 | Description | `street` | Road or street name the property is on | اسم الطريق أو الشارع الذي يقع عليه العقار |
| 510 | Label | `buildingName` | Building or Complex Name | اسم المبنى أو المجمع |
| 510 | Description | `buildingName` | e.g. Al Mouj Tower, Muscat Hills Residences | مثل برج المعالم، مسقط هيلز ريزيدنس |
| 511 | Label | `buildingNumber` | Building Number | رقم المبنى |
| 511 | Description | `buildingNumber` | Official building or villa number | رقم المبنى أو الفيلا الرسمي |
| 512 | Label | `floorNumber` | Floor Number | رقم الطابق |
| 512 | Description | `floorNumber` | Which floor the unit is on (e.g. Floor 5, Ground, Mezzanine) | الطابق الذي تقع عليه الوحدة (مثل الطابق 5، الأرضي، الميزانين) |
| 513 | Label | `unitNumber` | Unit / Apartment Number | رقم الوحدة / الشقة |
| 513 | Description | `unitNumber` | The specific apartment or office unit number (e.g. Apt 302, Unit B-12) | رقم الشقة أو المكتب المحدد (مثل شقة 302، وحدة ب-12) |
| 514 | Label | `postalCode` | Postal Code / P.O. Box | الرمز البريدي / ص.ب |
| 514 | Description | `postalCode` | Postal code or P.O. Box number if applicable | الرمز البريدي أو رقم ص.ب إن وجد |
| 515 | Label | `landmark` | Nearest Landmark | أقرب معلم |
| 515 | Description | `landmark` | Well-known nearby place to help locate the property (e.g. Near Al Araimi Boulevard) | مكان قريب معروف لمساعدة في تحديد موقع العقار (مثل قرب بوليفارد العريبي) |
| 516 | Label | `addressLine` | Full Address (Single Line) | العنوان الكامل (سطر واحد) |
| 516 | Description | `addressLine` | The complete address written as one readable line — shown on the property page. | العنوان الكامل مكتوب كسطر واحد مقروء — يُعرض على صفحة العقار. |
| 527 | Label | `latitude` | Map Latitude (GPS) | خط عرض الخريطة (GPS) |
| 532 | Description | `latitude` | GPS latitude coordinate — the North/South position (e.g. 23.588). Use the map picker below to fill this automatically. | إحداثي خط العرض GPS — الموضع الشمالي/الجنوبي (مثل 23.588). استخدم محدد الخريطة أدناه لملئه تلقائياً. |
| 538 | Label | `longitude` | Map Longitude (GPS) | خط طول الخريطة (GPS) |
| 543 | Description | `longitude` | GPS longitude coordinate — the East/West position (e.g. 58.382). Use the map picker below to fill this automatically. | إحداثي خط الطول GPS — الموضع الشرقي/الغربي (مثل 58.382). استخدم محدد الخريطة أدناه لملئه تلقائياً. |
| 554 | Label | `mapZoom` | Map Zoom Level | مستوى تكبير الخريطة |
| 559 | Description | `mapZoom` | How close the map zooms in on the property pin. 14 = street level (recommended), 10 = city level, 17 = building level. | مدى قرب تكبير الخريطة على الدبوس. 14 = مستوى الشارع (موصى به)، 10 = مستوى المدينة، 17 = مستوى المبنى. |
| 565 | Label | `locationPrecision` | Show Exact Location on Map? | إظهار الموقع الدقيق على الخريطة؟ |
| 567 | Option | `locationPrecision (value="exact")` | Exact — Show precise pin on map | دقيق — إظهار الدبوس الدقيق على الخريطة |
| 568 | Option | `value="approximate"` | Approximate — Blur the pin location slightly | تقريبي — ضبابية موقع الدبوس قليلاً |
| 569 | Label | `-` | Hidden — Do not show map | مخفي — عدم إظهار الخريطة |
| 574 | Description | `-` | Controls whether the exact property location is shown to the public. Use "Approximate" for privacy-sensitive listings. | يتحكم في ما إذا كان الموقع الدقيق للعقار معروضاً للجمهور. استخدم "تقريبي" للتدوينات الحساسة للخصوصية. |
| 595 | Label | `-` | Property Size | حجم العقار |
| 603 | Label | `area` | Total Land / Plot Area | المساحة الإجمالية للأرض / قطعة الأرض |
| 608 | Description | `-` | The total land area including garden, yard, and outdoor space — the overall footprint of the property. | المساحة الإجمالية للأرض بما في ذلك الحديقة والفناء والمساحة الخارجية — البصمة الإجمالية للعقار. |
| 614 | Label | `builtUpArea` | Built-Up Area (BUA) | المساحة المبنية |
| 618 | Description | `builtUpArea` | All indoor enclosed space including walls and corridors. This is the most commonly advertised size. | جميع المساحات الداخلية المغلقة بما في ذلك الجدران والممرات. هذه المساحة الأكثر شيوعاً في الإعلانات. |
| 629 | Label | `carpetArea` | Usable Floor Area (Carpet Area) | مساحة الأرض القابلة للاستخدام |
| 633 | Description | `carpetArea` | The actual indoor area you can walk on — excludes wall thickness. This is the usable living space. | المساحة الداخلية الفعلية التي يمكنك المشي عليها — لا تشمل سماكة الجدران. هذه مساحة المعيشة القابلة للاستخدام. |
| 639 | Label | `saleableArea` | Saleable / Chargeable Area | المساحة القابلة للبيع / الخاضعة للرسوم |
| 643 | Description | `saleableArea` | The area used to calculate the price. May include a proportional share of common areas in some buildings. | المساحة المستخدمة لحساب السعر. قد تشمل حصة متناسبة من المناطق المشتركة في بعض المباني. |
| 654 | Label | `plotArea` | Plot / Land Size | حجم قطعة الأرض / الأرض |
| 658 | Description | `plotArea` | The size of the land parcel only — without any buildings on it. Mainly relevant for villas, townhouses, and land listings. | حجم قطعة الأرض فقط — بدون أي مبانٍ عليها. ذات صلة بشكل رئيسي بالفلل والتاون هاوس وتدوينات الأراضي. |
| 664 | Label | `balconyArea` | Balcony Area | مساحة الشرف |
| 668 | Description | `balconyArea` | Total area of all balconies attached to this unit. | المساحة الإجمالية لجميع الشرفات المرفقة بهذه الوحدة. |
| 679 | Label | `terraceArea` | Terrace / Roof Terrace Area | مساحة الشرفة / سطح الشرفة |
| 683 | Description | `terraceArea` | Area of any terrace or rooftop outdoor space included with this property. | مساحة أي شرفة أو مساحة خارجية على السطح مرفقة بهذا العقار. |
| 689 | Label | `areaUnit` | Area Measurement Unit | وحدة قياس المساحة |
| 691 | Option | `areaUnit (value="sqm")` | Square Metres (sqm) — International standard | أمتار مربعة (م²) — المعيار الدولي |
| 692 | Option | `value="sqft"` | Square Feet (sqft) | قدم مربع (ق²) |
| 697 | Description | `-` | Are all the sizes above in square metres or square feet? This applies to all area fields on this tab. | هل جميع الأحجام أعلاه بالأمتار المربعة أم بالقدم المربع؟ ينطبق على جميع حقول المساحة في هذا التبويب. |
| 707 | Label | `-` | Rooms & Spaces | الغرف والمساحات |
| 712 | Label | `bedrooms` | Bedrooms | غرف النوم |
| 712 | Description | `bedrooms` | Total number of bedrooms. Enter 0 for studios. | إجمالي عدد غرف النوم. أدخل 0 للاستوديوهات. |
| 713 | Label | `masterBedrooms` | Master Bedrooms (with En-Suite) | غرف النوم الرئيسية (مع حمام داخلي) |
| 713 | Description | `masterBedrooms` | Number of bedrooms that have their own attached bathroom. | عدد غرف النوم التي لها حمام خاص مرفق. |
| 719 | Label | `bathrooms` | Bathrooms | الحمامات |
| 719 | Description | `bathrooms` | Total number of full bathrooms (with shower or bathtub). | إجمالي عدد الحمامات الكاملة (مع دش أو حوض استحمام). |
| 720 | Label | `guestBathrooms` | Guest Bathrooms / Powder Rooms | حمامات الضيوف / غرف الغسيل |
| 720 | Description | `guestBathrooms` | Half-bathrooms or WC-only rooms for guests (no shower or bath). | حمامات نصفية أو غرف WC فقط للضيوف (بدون دش أو حوض استحمام). |
| 726 | Label | `livingRooms` | Living / Reception Rooms | غرف المعيشة / الاستقبال |
| 726 | Description | `livingRooms` | Number of living, lounge, or sitting rooms. | عدد غرف المعيشة أو الصالون أو الجلوس. |
| 727 | Label | `diningRooms` | Dining Rooms | غرف الطعام |
| 727 | Description | `diningRooms` | Number of separate formal dining rooms. | عدد غرف الطعام الرسمية المنفصلة. |
| 733 | Label | `kitchens` | Kitchens | المطابخ |
| 733 | Description | `kitchens` | Number of kitchen spaces (main kitchen + additional if any). | عدد مساحات المطبخ (المطبخ الرئيسي + الإضافي إن وُجد). |
| 734 | Label | `maidRooms` | Maid's / Helper Rooms | غرف الخادمة / المساعد |
| 734 | Description | `maidRooms` | Number of separate maid's or helper accommodation rooms. | عدد غرف إقامة الخادمة أو المساعد المنفصلة. |
| 740 | Label | `maidBathrooms` | Maid's Bathrooms | حمامات الخادمة |
| 740 | Description | `maidBathrooms` | Number of bathrooms attached to the maid's room(s). | عدد الحمامات المرفقة بغرفة (غرف) الخادمة. |
| 741 | Label | `studyRooms` | Study / Home Office Rooms | غرف الدراسة / العمل من المنزل |
| 741 | Description | `studyRooms` | Dedicated study or home office rooms. | غرف الدراسة أو العمل من المنزل المخصصة. |
| 747 | Label | `storageRooms` | Storage Rooms / Storerooms | غرف التخزين / المخازن |
| 747 | Description | `storageRooms` | Number of dedicated storage, utility, or storerooms. | عدد غرف التخزين أو المرافق أو المخازن المخصصة. |
| 748 | Label | `laundryRooms` | Laundry / Utility Rooms | غرف الغسيل / المرافق |
| 748 | Description | `laundryRooms` | Separate laundry or utility rooms (not laundry areas within bathrooms). | غرف الغسيل أو المرافق المنفصلة (ليست مناطق الغسيل داخل الحمامات). |
| 754 | Label | `parkingSpaces` | Parking Spaces (for This Unit) | مواقف السيارات (لهذه الوحدة) |
| 756 | Description | `parkingSpaces` | Number of dedicated parking bays or garage spaces included with this property unit. | عدد مواقف السيارات المخصصة أو مساحات المرآب المرفقة بهذه الوحدة العقارية. |
| 760 | Label | `-` | Commercial Spaces (shown for Commercial properties only) | المساحات التجارية (تُعرض للعقارات التجارية فقط) |
| 766 | Label | `officeRooms` | Private Office Rooms | غرف المكاتب الخاصة |
| 766 | Description | `officeRooms` | Number of enclosed private office rooms. | عدد غرف المكاتب الخاصة المغلقة. |
| 767 | Label | `retailArea` | Retail / Shop Floor Area (sqm) | مساحة أرض التجزئة / المحل (م²) |
| 767 | Description | `retailArea` | Total retail or shop floor space available to customers. | إجمالي مساحة أرض التجزئة أو المحل المتاحة للعملاء. |
| 773 | Label | `warehouseArea` | Warehouse / Storage Area (sqm) | مساحة المستودع / التخزين (م²) |
| 773 | Description | `warehouseArea` | Total warehouse or back-of-house storage space. | إجمالي مساحة المستودع أو التخزين الخلفي. |
| 774 | Label | `showroomArea` | Showroom / Display Area (sqm) | مساحة صالة العرض / العرض (م²) |
| 774 | Description | `showroomArea` | Dedicated showroom or display floor space. | مساحة صالة العرض أو أرضية العرض المخصصة. |
| 780 | Label | `loadingBays` | Loading Bays / Docks | رصيف التحميل / الأرصفة |
| 780 | Description | `loadingBays` | Number of truck or van loading bays for deliveries. | عدد أرصفة تحميل الشاحنات أو الفانات للتوصيلات. |
| 781 | Label | `ceilingHeight` | Internal Ceiling Height (metres) | ارتفاع السقف الداخلي (أمتار) |
| 781 | Description | `ceilingHeight` | Clear internal ceiling height in metres — important for warehouses and showrooms. | ارتفاع السقف الداخلي الصافي بالأمتار — مهم للمستودعات وصالات العرض. |
| 784 | Label | `powerCapacity` | Power / Electrical Capacity (kW) | القدرة / السعة الكهربائية (كيلوواط) |
| 784 | Description | `powerCapacity` | Available electrical supply capacity in kilowatts. Important for factories, restaurants, and data-intensive businesses. | القدرة المتاحة للتزويد الكهربائي بالكيلوواط. مهم للمصانع والمطاعم والأعمال كثيفة البيانات. |
| 789 | Label | `-` | Land Details (shown for Land / Plot properties only) | تفاصيل الأرض (تُعرض للعقارات الأرض / القطع فقط) |
| 795 | Label | `plotNumber` | Plot / Parcel Number | رقم قطعة الأرض / القسيمة |
| 795 | Description | `plotNumber` | The official government-assigned plot or parcel number from the title deed. | رقم قطعة الأرض أو القسيمة المعين من الحكومة من سند الملكية. |
| 799 | Label | `landUse` | Permitted Land Use | الاستخدام المسموح للأرض |
| 801 | Option | `landUse (value="residential")` | Residential — Homes and apartments | سكني — المنازل والشقق |
| 802 | Option | `value="commercial"` | Commercial — Offices and retail | تجاري — المكاتب والتجزئة |
| 803 | Label | `-` | Industrial — Factories and warehouses | صناعي — المصانع والمستودعات |
| 804 | Label | `-` | Agricultural — Farming use | زراعي — للاستخدام الزراعي |
| 805 | Label | `-` | Mixed Use — Multiple permitted uses | استخدام مختلط — استخدامات متعددة مسموحة |
| 807 | Description | `-` | What the land is officially approved and zoned for by the municipality. | ما الذي تم 승인 وتصنيف الأرض له رسمياً من البلدية. |
| 814 | Label | `zoning` | Zoning Classification Code | رمز تصنيف الاستخدام |
| 814 | Description | `zoning` | Town planning zone code assigned by the municipality (e.g. R1, C2, I3). | رمز منطقة التخطيط العمراني المعين من البلدية (مثل R1، C2، I3). |
| 815 | Label | `frontage` | Road Frontage (metres) | واجه الطريق (أمتار) |
| 815 | Description | `frontage` | Width of the plot along the road frontage. Wider frontage is generally more valuable. | عرض قطعة الأرض على طول واجهة الطريق. الواجهة الأعرض عادةً أكثر قيمة. |
| 821 | Label | `depth` | Plot Depth (metres) | عمق قطعة الأرض (أمتار) |
| 821 | Description | `depth` | Depth of the land measured from front to back (perpendicular to the road). | عمق الأرض مقاساً من الأمام إلى الخلف (عمودي على الطريق). |
| 822 | Label | `roadWidth` | Adjoining Road Width (metres) | عرض الطريق المجاور (أمتار) |
| 822 | Description | `roadWidth` | Width of the road or street directly adjacent to the plot. | عرض الطريق أو الشارع المجاور مباشرة لقطعة الأرض. |
| 828 | Label | `numberOfRoads` | Number of Road-Facing Sides | عدد الجوانب المواجهة للطريق |
| 828 | Description | `numberOfRoads` | How many sides of the plot face a public road. Corner plots facing 2+ roads are typically more valuable. | كم جانب من قطعة الأرض يواجه طريقاً عاماً. القطع الزاوية المواجهة لـ 2+ طرق عادةً أكثر قيمة. |
| 829 | Label | `cornerPlot` | Corner Plot? | قطعة زاوية؟ |
| 829 | Description | `cornerPlot` | Tick if this plot sits on a street corner (two road-facing sides). Corner plots command a premium. | حدد إذا كانت قطعة الأرض تقع على زاوية الشارع (جانبان مواجهان للطريق). القطع الزاوية تحمل علاوة. |
| 835 | Label | `buildableArea` | Buildable / Construction Area (sqm) | مساحة قابلة للبناء / التشييد (م²) |
| 835 | Description | `buildableArea` | The area of the plot you are actually permitted to build on (after setbacks and municipality restrictions). | مساحة قطعة الأرض المسموح لك بالبناء عليها فعلياً (بعد الارتدادات وقيود البلدية). |
| 836 | Label | `far` | Floor Area Ratio (FAR) | نسبة المساحة الأرضية (FAR) |
| 836 | Description | `far` | The ratio of total built-up area allowed vs. the plot size — set by the municipality. e.g. FAR 2 on 500sqm = you can build 1,000sqm total. | نسبة إجمالي المساحة المبنية المسموحة مقابل حجم قطعة الأرض — تحددها البلدية. مثلاً FAR 2 على 500م² = يمكنك بناء 1000م² إجمالي. |
| 839 | Label | `allowedFloors` | Maximum Floors Permitted | الحد الأقصى للطوابق المسموحة |
| 839 | Description | `allowedFloors` | The maximum number of floors (storeys) that the planning authority allows on this plot. | الحد الأقصى لعدد الطوابق (الطبقات) الذي تسمح به سلطة التخطيط على هذه القطعة. |
| 847 | Label | `-` | Building Details | تفاصيل المبنى |
| 852 | Label | `numberOfFloors` | Total Floors in the Building | إجمالي الطوابق في المبنى |
| 852 | Description | `numberOfFloors` | How many floors does the entire building have (not just this unit)? | كم طابقاً يملكه المبنى بأكمله (وليس هذه الوحدة فقط)؟ |
| 853 | Label | `numberOfUnits` | Total Units in the Building | إجمالي الوحدات في المبنى |
| 853 | Description | `numberOfUnits` | Total number of apartments, offices, or units across the whole building. | إجمالي عدد الشقق أو المكاتب أو الوحدات عبر المبنى بأكمله. |
| 859 | Label | `numberOfParkingSpaces` | Total Building Parking Spaces | إجمالي مواقف سيارات المبنى |
| 859 | Description | `numberOfParkingSpaces` | Total parking capacity across the entire building (not just for this unit). | إجمالي سعة المواقف عبر المبنى بأكمله (وليس لهذه الوحدة فقط). |
| 863 | Label | `buildingCondition` | Building Condition | حالة المبنى |
| 865 | Option | `buildingCondition (value="excellent")` | Excellent — Very well maintained, like new | ممتاز — مُصان بشكل جيد جداً، كالجديد |
| 866 | Option | `value="good"` | Good — Well maintained with minor wear | جيد — مُصان بشكل جيد مع تآكل طفيف |
| 867 | Label | `-` | Fair — Functional but needs some upkeep | مقبول — يعمل لكنه يحتاج بعض الصيانة |
| 868 | Label | `-` | Poor — Requires significant work | ضعيف — يحتاج عملاً كبيراً |
| 870 | Description | `-` | The overall physical state and maintenance condition of the building. | الحالة المادية الشاملة وحالة صيانة المبنى. |
| 877 | Label | `elevatorCount` | Number of Elevators / Lifts | عدد المصاعد / المصعد |
| 877 | Description | `elevatorCount` | Total number of elevators or lifts serving the building. | إجمالي عدد المصاعد التي تخدم المبنى. |
| 878 | Label | `yearBuilt` | Year Built | سنة البناء |
| 878 | Description | `yearBuilt` | The year the building was completed and handed over (e.g. 2018). | السنة التي اكتمل فيها المبنى وتم تسليمه (مثل 2018). |
| 884 | Label | `yearRenovated` | Year Last Renovated | سنة آخر تجديد |
| 884 | Description | `yearRenovated` | The year of the most recent major renovation or refurbishment. | سنة أحدث تجديد أو تجديد رئيسي. |
| 888 | Label | `constructionStatus` | Construction Status | حالة البناء |
| 890 | Option | `constructionStatus (value="ready")` | Ready — Available to move in now | جاهز — متاح للانتقال الآن |
| 891 | Option | `value="under_construction"` | Under Construction — Currently being built | قيد البناء — قيد الإنشاء حالياً |
| 892 | Label | `-` | Off Plan — Not yet started, pre-launch | على المخطط — لم يبدأ بعد، ما قبل الإطلاق |
| 893 | Label | `-` | Renovation — Currently being renovated | تجديد — قيد التجديد حالياً |
| 895 | Description | `-` | The current construction or development stage of this property. | المرحلة الحالية للبناء أو التطوير لهذا العقار. |
| 905 | Label | `constructionQuality` | Finish Quality / Build Standard | جودة التشطيب / معيار البناء |
| 907 | Option | `constructionQuality (value="standard")` | Standard — Regular finishes and fittings | عادي — تشطيبات وتركيبات اعتيادية |
| 908 | Option | `value="high"` | High — Premium finishes and quality fittings | عالي — تشطيبات فاخرة وتركيبات عالية الجودة |
| 909 | Label | `-` | Luxury — Ultra-premium finishes, designer fittings | فاخر — تشطيبات فائقة الفخامة، تركيبات مصممة |
| 911 | Description | `-` | Overall quality of the interior finishes, materials, and fittings. | الجودة الشاملة لتشطيبات المواد والمعدات الداخلية. |
| 913 | Label | `architect` | Architect / Design Firm | المهندس المعماري / شركة التصميم |
| 913 | Description | `architect` | Name of the architect or architectural firm that designed the building. | اسم المهندس المعماري أو شركة الهندسة المعمارية التي صممت المبنى. |
| 922 | Label | `furnishing` | Furnishing Level | مستوى الأثاث |
| 924 | Option | `furnishing (value="unfurnished")` | Unfurnished — Empty, no furniture included | غير مفروش — فارغ، لا يشمل أثاثاً |
| 925 | Option | `value="semi_furnished"` | Semi-Furnished — Some fixtures and appliances included | شبه مفروش — بعض التركيبات والأجهزة مشمولة |
| 926 | Label | `-` | Fully Furnished — Complete furniture and appliances included | مفروش بالكامل — أثاث وأجهزة كاملة مشمولة |
| 928 | Description | `-` | Is the property being offered with or without furniture? | هل العقار معروض مع أو بدون أثاث؟ |
| 930 | Label | `furnishingDescription` | Furnishing Details | تفاصيل الأثاث |
| 930 | Description | `furnishingDescription` | Brief description of what furniture and appliances are included (e.g. "Fully equipped kitchen, king-size bed, sofa set, TV"). | وصف موجز للأثاث والأجهزة المشمولة (مثل "مطبخ مجهز بالكامل، سرير حجم كبير، طقم كنب، تلفزيون"). |
| 936 | Label | `floorNumberLevel` | This Unit's Floor Level | رقم طابق هذه الوحدة |
| 936 | Description | `floorNumberLevel` | Which floor is this specific unit on? (e.g. 1 = ground floor, 5 = fifth floor). Use 0 for basement. | أي طابق تقع عليه هذه الوحدة المحددة؟ (مثل 1 = الطابق الأرضي، 5 = الطابق الخامس). استخدم 0 للطابق السفلي. |
| 937 | Label | `totalFloors` | Building Total Floors (confirmed) | إجمالي طوابق المبنى (مؤكد) |
| 937 | Description | `totalFloors` | Total number of storeys in the building — for quick reference on this tab. | إجمالي عدد الطوابق في المبنى — للمرجع السريع في هذا التبويب. |
| 943 | Label | `tower` | Tower / Wing Name | اسم البرج / الجناح |
| 943 | Description | `tower` | For multi-tower developments — specify which tower or wing (e.g. Tower A, East Wing, Marina Tower). | للمشاريع متعددة الأبراج — حدد أي برج أو جناح (مثل برج A، الجناح الشرقي، برج المرسى). |
| 944 | Label | `buildingBlock` | Block / Phase | البلوك / المرحلة |
| 944 | Description | `buildingBlock` | Block number or development phase within a master community (e.g. Block 3, Phase 2). | رقم البلوك أو مرحلة التطوير داخل مجتمع رئيسي (مثل بلوك 3، مرحلة 2). |
| 950 | Label | `floorPlanAvailable` | Floor Plan Available? | مخطط الطابق متاح؟ |
| 951 | Description | `floorPlanAvailable` | Tick this if a floor plan document or image is available to share with buyers. Upload the actual file in the "Photos, Videos & Files" tab. | حدد هذا إذا كان مخطط الطابق أو الصورة متاحة للمشاركة مع المشترين. ارفع الملف الفعلي في تبويب "الصور والفيديوهات والملفات". |
| 959 | Label | `orientation` | Unit Orientation (Faces) | اتجاه الوحدة (يطل على) |
| 961 | Option | `orientation (value="north")` | North | شمال |
| 962 | Option | `orientation (value="south")` | South | جنوب |
| 963 | Option | `value="east"` | East (morning sun) | شرق (شمس الصباح) |
| 964 | Option | `value="west"` | West (afternoon sun) | غرب (شمس ما بعد الظهر) |
| 965 | Label | `-` | North-East | شمال شرق |
| 966 | Label | `-` | North-West | شمال غرب |
| 967 | Label | `-` | South-East | جنوب شرق |
| 968 | Label | `-` | South-West | جنوب غرب |
| 970 | Description | `-` | Which compass direction does the main facade or entrance of the unit face? | أي اتجاه بالبوصلة يطل عليه الواجهة الرئيسي أو مدخل الوحدة؟ |
| 975 | Label | `viewType` | View from Property | الإطلالة من العقار |
| 978 | Option | `viewType (value="sea")` | Sea / Ocean View | إطلالة بحر / محيط |
| 979 | Option | `value="mountain"` | Mountain View | إطلالة جبل |
| 980 | Option | `value="garden"` | Garden View | إطلالة حديقة |
| 981 | Label | `-` | Pool View | إطلالة مسبح |
| 982 | Label | `-` | City Skyline View | إطلالة أفق المدينة |
| 983 | Label | `-` | Street View | إطلالة شارع |
| 984 | Label | `-` | Community / Estate View | إطلالة مجتمع / عقار |
| 985 | Label | `-` | Park / Landscape View | إطلالة حديقة / منظر طبيعي |
| 987 | Description | `-` | What can be seen from this unit's main windows or balcony? Select all that apply. | ماذا يمكن رؤيته من نوافذ هذه الوحدة الرئيسية أو شرفتها؟ اختر كل ما ينطبق. |
| 996 | Label | `-` | Amenities & Extras | المرافق والإضافات |
| 1001 | Label | `amenities` | Community & Building Amenities | مرافق المجتمع والمبنى |
| 1004 | Description | `amenities` | Select all shared facilities and amenities available to residents (e.g. Swimming Pool, Gym, Sauna, Concierge, Kids Play Area). Managed in Catalog → Amenities. | اختر جميع المرافق والمرافق المشتركة المتاحة للمقيمين (مثل مسبح السباحة، صالة الألعاب، الساونا، الكونسيرج، منطقة لعب الأطفال). تُدار في الكتالوج ← المرافق. |
| 1009 | Label | `features` | Property Features & Unique Highlights | مميزات العقار والنقاط الفريدة |
| 1012 | Description | `features` | Select specific features of this individual unit that make it stand out (e.g. Private Pool, Smart Home, Marble Flooring, Sea View Balcony). Managed in Catalog → Features. | اختر مميزات محددة لهذه الوحدة الفردية التي تجعلها مميزة (مثل مسبح خاص، منزل ذكي، أرضيات رخام، شرفة بإطلالة بحرية). تُدار في الكتالوج ← المميزات. |
| 1016 | Label | `-` | Utility Connections (electricity, water, gas, internet) | توصيلات المرافق (كهرباء، ماء، غاز، إنترنت) |
| 1022 | Label | `utilities` | Utility Connections | توصيلات المرافق |
| 1023 | Description | `utilities` | Record the availability of each utility connection for this property. Add a row for each utility type. | سجل توفر كل توصيل مرفق لهذا العقار. أضف صفاً لكل نوع مرفق. |
| 1025 | Label | `utility` | Utility Type | نوع المرفق |
| 1025 | Description | `utility` | Select the type of utility (e.g. MECO Electricity, Haya Water, Ooredoo Internet). | اختر نوع المرفق (مثل كهرباء MECO، مياه طاقة، إنترنت أوريدو). |
| 1029 | Label | `availability` | Connection Status | حالة التوصيل |
| 1031 | Option | `availability (value="available")` | Available — Connected and working | متاح — متصل ويعمل |
| 1032 | Option | `value="not_available"` | Not Available — Not connected | غير متاح — غير متصل |
| 1033 | Option | `value="unknown"` | Unknown — Status not confirmed | غير معروف — الحالة غير مؤكدة |
| 1036 | Description | `-` | Is this utility currently connected and available at the property? | هل هذا المرفق متصل ومتوفر حالياً في العقار؟ |
| 1038 | Label | `details` | Additional Details | تفاصيل إضافية |
| 1038 | Description | `details` | Any extra notes (e.g. "Three-phase power", "Fibre optic ready", "Shared water tank"). | أي ملاحظات إضافية (مثل "كهرباء ثلاثية الطور"، "جاهز للألياف الضوئية"، "خزان ماء مشترك"). |
| 1048 | Label | `-` | Availability | التوفر |
| 1056 | Label | `availabilityStatus` | Current Availability | التوفر الحالي |
| 1058 | Option | `availabilityStatus (value="vacant")` | Vacant — Empty and available now | شاغر — فارغ ومتوفر الآن |
| 1059 | Option | `value="occupied"` | Occupied — Currently occupied | مشغول — مشغول حالياً |
| 1060 | Option | `value="available_soon"` | Available Soon — Will be free shortly | متوفر قريباً — سيكون متاحاً قريباً |
| 1061 | Label | `-` | Under Offer — Offer received, pending | تحت العرض — تم استلام عرض، قيد الانتظار |
| 1062 | Label | `-` | Reserved — Held for a specific buyer or renter | محجوز — محفوظ لمشتر أو مستأجر محدد |
| 1066 | Description | `-` | Is the property currently vacant and ready to move into, or is someone living/working in it? | هل العقار شاغر حالياً وجاهز للانتقال إليه، أم أن أحد يعيش/يعمل فيه؟ |
| 1071 | Label | `publicationStatus` | Publication / Workflow Status | حالة النشر / سير العمل |
| 1073 | Option | `publicationStatus (value="draft")` | Draft — Not submitted yet | مسودة — لم تُرسل بعد |
| 1074 | Option | `value="pending_review"` | Pending Review — Submitted, awaiting approval | قيد المراجعة — تم الإرسال، في انتظار الموافقة |
| 1075 | Label | `-` | Approved — Reviewed and cleared to publish | معتمد — تمت المراجعة ووُضِّح للنشر |
| 1076 | Label | `-` | Published — Live on the website | منشور — مباشر على الموقع |
| 1077 | Label | `-` | Paused — Temporarily hidden from website | متوقف — مخفي مؤقتاً من الموقع |
| 1078 | Label | `-` | Archived — Closed, no longer active | مؤرشف — مغلق، لم يعد نشطاً |
| 1083 | Description | `-` | Where is this listing in the review and publication workflow? Only admins can move beyond "Draft". | أين يقف هذا التدوين في سير عمل المراجعة والنشر؟ يمكن للمشرفين فقط التقدم بعد "مسودة". |
| 1093 | Label | `verificationStatus` | Listing Verification Status | حالة التحقق من التدوين |
| 1095 | Option | `verificationStatus (value="unverified")` | Unverified — Not yet checked | غير محقق — لم يتم التحقق بعد |
| 1096 | Option | `value="verified"` | Verified — Officially confirmed and approved | محقق — تم تأكيده واعتماده رسمياً |
| 1097 | Label | `-` | Rejected — Failed verification check | مرفوض — فشل في فحص التحقق |
| 1102 | Description | `-` | Has this listing been officially verified by the team? Only admins can verify listings. | هل تم التحقق من هذا التدوين رسمياً من الفريق؟ يمكن للمشرفين فقط التحقق من التدوينات. |
| 1107 | Label | `occupancyStatus` | Occupancy Status | حالة الإشغال |
| 1109 | Option | `occupancyStatus (value="vacant")` | Vacant — Nobody is living or working in it | شاغر — لا أحد يعيش أو يعمل فيه |
| 1110 | Option | `value="occupied"` | Occupied — Tenant or owner currently inside | مشغول — مستأجر أو مالك موجود حالياً |
| 1111 | Label | `-` | Available Soon — Current occupant is leaving | متوفر قريباً — المشغل الحالي يغادر |
| 1112 | Label | `-` | Under Offer — Being negotiated with a buyer | تحت العرض — قيد التفاوض مع مشتر |
| 1113 | Label | `-` | Reserved — Formally held for someone | محجوز — محفوظ رسمياً لشخص ما |
| 1115 | Description | `-` | Is anyone currently occupying this property? This helps agents schedule viewings. | هل يشغل أحد هذا العقار حالياً؟ يساعد هذا الوكلاء في جدولة المعاينات. |
| 1122 | Label | `availableFrom` | Available From Date | تاريخ التوفر من |
| 1122 | Description | `availableFrom` | The earliest date the property is available for move-in or takeover. | أقرب تاريخ يكون فيه العقار متاحاً للانتقال أو الاستلام. |
| 1123 | Label | `availableTo` | Available Until Date | تاريخ التوفر حتى |
| 1123 | Description | `availableTo` | For short-term rentals or time-limited offers — the last date this property is available. | للإيجارات قصيرة الأمد أو العروض المحددة بوقت — آخر تاريخ يكون فيه العقار متاحاً. |
| 1129 | Label | `tenantStatus` | Current Tenant Situation | حالة المستأجر الحالية |
| 1131 | Option | `tenantStatus (value="none")` | No Tenant — Property is unoccupied | لا يوجد مستأجر — العقار غير مشغول |
| 1132 | Option | `value="active"` | Active Tenant — Tenant currently in residence | مستأجر نشط — المستأجر مقيم حالياً |
| 1133 | Label | `-` | On Notice Period — Tenant has given notice and is leaving | في فترة الإشعار — المستأجر أبلغ بمغادرة |
| 1136 | Description | `-` | Is there a current tenant? Important for buyers who want immediate possession vs. investment buyers. | هل يوجد مستأجر حالي؟ مهم للمشترين الذين يريدون حيازة فورية مقابل مشتري الاستثمار. |
| 1143 | Label | `-` | Photos, Videos & Files | الصور والفيديوهات والملفات |
| 1148 | Label | `propertyMedia` | Property Photos | صور العقار |
| 1151 | Description | `propertyMedia` | Upload photos for this property. Add one row per photo. Tick "Set as Main Cover Photo" on ONE photo to use it as the hero/thumbnail image (only one photo can be the cover). Videos, floor plans and documents have their own sections below. | ارفع صوراً لهذا العقار. أضف صفاً لكل صورة. حدد "تحديد كصورة الغلاف الرئيسية" على صورة واحدة لاستخدامها كصورة رئيسية/مصغرة (صورة واحدة فقط يمكن أن تكون الغلاف). الفيديوهات ومخططات الطوابق والمستندات لها أقسامها الخاصة أدناه. |
| 1173 | Label | `media` | Upload Photo | رفع صورة |
| 1179 | Description | `-` | Click to upload a photo from your computer (JPG, PNG, WebP). PDFs and videos are not allowed in the photo gallery. | انقر لرفع صورة من جهازك (JPG, PNG, WebP). ملفات PDF والفيديوهات غير مسموحة في معرض الصور.',                     },                   },                 },                 { name: 'isPrimary', type: 'checkbox', label: { en: 'Set as Main Cover Photo?', ar: 'تحديد كصورة الغلاف الرئيسية؟ |
| 1185 | Description | `isPrimary` | Tick this to use this photo as the main hero/cover (thumbnail) image for this listing. | حدد هذا لاستخدام هذه الصورة كصورة رئيسية/غلاف (مصغرة) لهذا التدوين. |
| 1186 | Label | `sortOrder` | Display Order | ترتيب العرض |
| 1186 | Description | `sortOrder` | Controls the order photos appear in the gallery. 0 = first, 1 = second, etc. | يتحكم في ترتيب ظهور الصور في المعرض. 0 = الأول، 1 = الثاني، إلخ. |
| 1187 | Label | `caption` | Photo Caption | تعليق الصورة |
| 1187 | Description | `caption` | A short label shown under or on the photo (e.g. "Master Bedroom", "Pool Area", "Kitchen"). | تسمية قصيرة تظهر تحت أو على الصورة (مثل "غرفة النوم الرئيسية"، "منطقة المسبح"، "المطبخ"). |
| 1188 | Label | `altText` | Accessibility Description | وصف إمكانية الوصول |
| 1188 | Description | `altText` | A short plain-text description of the image for screen readers and SEO (e.g. "Bright open-plan living room with balcony and sea view"). | وصف قصير بالنص العادي للصورة لقارئات الشاشة وتحسين محركات البحث (مثل "غرفة معيشة مفتوحة مشرقة بشرفة وإطلالة بحرية"). |
| 1194 | Label | `videos` | Video Links (YouTube / Vimeo) | روابط الفيديو (يوتيوب / فيميو) |
| 1195 | Description | `videos` | Add links to video tours or promotional videos hosted on YouTube or Vimeo. Add one row per video. | أضف روابط لجولات الفيديو أو الفيديوهات الترويجية المستضافة على يوتيوب أو فيميو. أضف صفاً لكل فيديو. |
| 1197 | Label | `videoUrl` | Video URL | رابط الفيديو |
| 1197 | Description | `videoUrl` | Paste the full YouTube or Vimeo URL (e.g. https://www.youtube.com/watch?v=XXXXXX). | الصق رابط يوتيوب أو فيميو الكامل (مثل https://www.youtube.com/watch?v=XXXXXX). |
| 1201 | Label | `provider` | Video Platform | منصة الفيديو |
| 1203 | Option | `provider (value="youtube")` | YouTube | يوتيوب |
| 1204 | Option | `provider (value="vimeo")` | Vimeo | فيميو |
| 1205 | Option | `value="self_hosted"` | Self-Hosted Video File | ملف فيديو مستضاف ذاتياً |
| 1208 | Description | `-` | Which video platform is this video hosted on? | على أي منصة فيديو يستضاف هذا الفيديو؟ |
| 1213 | Label | `thumbnail` | Custom Thumbnail Image | صورة مصغرة مخصصة |
| 1218 | Description | `-` | Optional: Upload a custom thumbnail (JPG, PNG, WebP). If left blank, the YouTube/Vimeo thumbnail is used. | اختياري: ارفع صورة مصغرة مخصصة (JPG, PNG, WebP). إذا تُركت فارغة، يُستخدم المصغر من يوتيوب/فيميو.',                     },                   },                 },                 { name: 'duration', type: 'text', label: { en: 'Video Duration', ar: 'مدة الفيديو |
| 1224 | Description | `duration` | How long is the video? (e.g. 2:34 or "3 minutes"). Shown to visitors before they play. | ما مدة الفيديو؟ (مثل 2:34 أو "3 دقائق"). تُعرض للزوار قبل تشغيله. |
| 1225 | Label | `caption` | Video Title / Caption | عنوان / تعليق الفيديو |
| 1225 | Description | `caption` | A short title or description for this video (e.g. "Property Walkthrough Tour"). | عنوان أو وصف قصير لهذا الفيديو (مثل "جولة في العقار"). |
| 1231 | Label | `virtualTours` | Virtual / 360 Tour Links | روابط الجولات الافتراضية / 360 |
| 1232 | Description | `virtualTours` | Add links to 3D virtual tours (e.g. Matterport, Kuula). These create interactive walkthroughs buyers can explore online. | أضف روابط للجولات الافتراضية ثلاثية الأبعاد (مثل Matterport، Kuula). هذه تنشئ جولات تفاعلية يمكن للمشترين استكشافها عبر الإنترنت. |
| 1234 | Label | `tourUrl` | Virtual Tour URL | رابط الجولة الافتراضية |
| 1234 | Description | `tourUrl` | Paste the full link to the interactive virtual tour (e.g. https://my.matterport.com/show/?m=XXXXXX). | الصق الرابط الكامل للجولة الافتراضية التفاعلية (مثل https://my.matterport.com/show/?m=XXXXXX). |
| 1235 | Label | `provider` | Tour Platform | منصة الجولة |
| 1235 | Description | `provider` | Which platform hosts this tour? (e.g. Matterport, Kuula, Roundme, Pano2VR). | أي منصة تستضيف هذه الجولة؟ (مثل Matterport، Kuula، Roundme، Pano2VR). |
| 1239 | Label | `thumbnail` | Tour Preview Image | صورة معاينة الجولة |
| 1244 | Description | `-` | Upload a preview screenshot of the virtual tour (JPG, PNG, WebP) to show before the user launches it. | ارفع لقطة شاشة معاينة للجولة الافتراضية (JPG, PNG, WebP) لعرضها قبل أن يشغلها المستخدم.',                     },                   },                 },               ],             },             {               name: 'floorPlans',               type: 'array',               label: { en: 'Floor Plan Files', ar: 'ملفات مخططات الطوابق |
| 1256 | Description | `floorPlans` | Upload floor plan images or PDF files. Add one row per floor plan type. | ارفع صور مخططات الطوابق أو ملفات PDF. أضف صفاً لكل نوع مخطط طابق. |
| 1258 | Label | `title` | Floor Plan Name | اسم مخطط الطابق |
| 1258 | Description | `title` | e.g. "2-Bedroom Type A", "Studio Layout", "Master Suite Floor Plan". | مثل "شقة 2 غرفة نوع A"، "تخطيط الاستوديو"، "مخطط طابق الجناح الرئيسي". |
| 1262 | Label | `file` | Floor Plan File (Image or PDF) | ملف مخطط الطابق (صورة أو PDF) |
| 1268 | Description | `-` | Upload the floor plan as a JPG, PNG, WebP, or PDF file. | ارفع مخطط الطابق كملف JPG أو PNG أو WebP أو PDF.',                     },                   },                 },                 { name: 'floor', type: 'text', label: { en: 'Which Floor', ar: 'أي طابق |
| 1274 | Description | `floor` | Which floor does this plan cover? (e.g. "Ground Floor", "Floor 3", "All Floors"). | أي طابق يغطي هذا المخطط؟ (مثل "الطابق الأرضي"، "الطابق 3"، "جميع الطوابق"). |
| 1275 | Label | `area` | Area Shown in This Plan (sqm) | المساحة المعروضة في هذا المخطط (م²) |
| 1275 | Description | `area` | The total area covered by this floor plan in square metres. | إجمالي المساحة التي يغطيها مخطط الطابق هذا بالأمتار المربعة. |
| 1276 | Label | `bedrooms` | Bedrooms in This Layout | غرف النوم في هذا التخطيط |
| 1276 | Description | `bedrooms` | Number of bedrooms shown in this specific floor plan. | عدد غرف النوم المعروضة في مخطط الطابق المحدد هذا. |
| 1277 | Label | `bathrooms` | Bathrooms in This Layout | الحمامات في هذا التخطيط |
| 1277 | Description | `bathrooms` | Number of bathrooms shown in this specific floor plan. | عدد الحمامات المعروضة في مخطط الطابق المحدد هذا. |
| 1278 | Label | `sortOrder` | Display Order | ترتيب العرض |
| 1278 | Description | `sortOrder` | Controls order of floor plans displayed. 0 = shown first. | يتحكم في ترتيب مخططات الطوابق المعروضة. 0 = يُعرض أولاً. |
| 1284 | Label | `propertyDocuments` | Legal & Property Documents | المستندات القانونية والعقارية |
| 1285 | Description | `propertyDocuments` | Upload important documents such as title deeds, NOC letters, permits, or survey reports. Set who is allowed to download each document. | ارفع مستندات مهمة مثل سندات الملكية ورسائل NOC والتصاريح وتقارير المسح. حدد من مسموح له بتحميل كل مستند. |
| 1287 | Label | `documentType` | Document Type | نوع المستند |
| 1287 | Description | `documentType` | What kind of document is this? (e.g. Title Deed, NOC, Permit, Survey Report). Document types are managed in the Catalog section. | ما نوع هذا المستند؟ (مثل سند الملكية، NOC، تصريح، تقرير مسح). تُدار أنواع المستندات في قسم الكتالوج. |
| 1291 | Label | `accessLevel` | Who Can Download This? | من يمكنه تحميل هذا؟ |
| 1293 | Option | `accessLevel (value="public")` | Public — Anyone visiting the website | عام — أي شخص يزور الموقع |
| 1294 | Option | `value="customer"` | Registered Customer — Logged-in customers only | عميل مسجل — العملاء الذين سجلوا الدخول فقط |
| 1295 | Label | `-` | Agent — Agents and above only | وكيل — الوكلاء ومن فوق فقط |
| 1296 | Label | `-` | Manager — Managers and above only | مدير — المديرين ومن فوق فقط |
| 1297 | Label | `-` | Admin — Admin users only | مشرف — مستخدمي المشرف فقط |
| 1298 | Label | `-` | Super Admin — Super admins only | مشرف أعلى — المشرفين الأعلى فقط |
| 1301 | Description | `-` | Choose the minimum role required to view and download this document. Defaults to Public so documents appear on the listing — change to a higher role to restrict sensitive files (e.g. title deeds, NOCs). | اختر الحد الأدنى للدور المطلوب لعرض هذا المستند وتحميله. الافتراضي عام حتى تظهر المستندات في التدوين — غيّر إلى دور أعلى لتقييد الملفات الحساسة (مثل سندات الملكية، NOCs). |
| 1306 | Label | `file` | Document File | ملف المستند |
| 1312 | Description | `-` | Upload the document file (PDF or image). Videos are not allowed. | ارفع ملف المستند (PDF أو صورة). الفيديوهات غير مسموحة.',                     },                   },                 },                 { name: 'required', type: 'checkbox', label: { en: 'Required Document?', ar: 'مستند مطلوب؟ |
| 1318 | Description | `required` | Tick if this document is mandatory for this listing to be approved. | حدد إذا كان هذا المستند إلزامياً لقبول هذا التدوين. |
| 1326 | Label | `-` | Agent & Assignment | الوكيل والتعيين |
| 1331 | Label | `project` | Parent Development / Project | المشروع / التطوير الأم |
| 1331 | Description | `project` | If this unit belongs to a master development (e.g. Al Mouj Muscat, Muscat Hills), select it here. | إذا كانت هذه الوحدة تنتمي إلى تطوير رئيسي (مثل المعمورة مسقط، مسقط هيلز)، حددها هنا. |
| 1332 | Label | `developer` | Developer / Builder | المطور / المقاول |
| 1332 | Description | `developer` | Who built or is developing this property? Select from the developers list. | من بنا أو يطور هذا العقار؟ اختر من قائمة المطورين. |
| 1338 | Label | `agentAssignments` | Assigned Agents | الوكلاء المعينون |
| 1339 | Description | `agentAssignments` | Assign one or more agents to manage this listing. The "Primary" agent is the main contact. Add a row per agent. | عيّن وكيلاً واحداً أو أكثر لإدارة هذا التدوين. الوكيل "الأساسي" هو جهة الاتصال الرئيسية. أضف صفاً لكل وكيل. |
| 1341 | Label | `agent` | Agent | الوكيل |
| 1341 | Description | `agent` | Select an agent from the team. Only users with the "Agent" role appear here. | اختر وكيلاً من الفريق. يظهر هنا فقط المستخدمون ذوو دور "وكيل". |
| 1345 | Label | `assignmentType` | Agent Role on This Listing | دور الوكيل في هذا التدوين |
| 1347 | Option | `assignmentType (value="primary")` | Primary — Main agent, handles viewings and negotiations | أساسي — الوكيل الرئيسي، يتعامل مع المعاينات والتفاوض |
| 1348 | Option | `value="secondary"` | Secondary — Backup agent or co-listing agent | ثانوي — وكيل احتياطي أو وكيل مشارك في التدوين |
| 1351 | Description | `-` | Is this agent the primary handler or a supporting agent? | هل هذا الوكيل هو المعالج الأساسي أم وكيل داعم؟ |
| 1353 | Label | `assignedBy` | Assigned By (Admin Record) | عُيِّن بواسطة (سجل المشرف) |
| 1353 | Description | `assignedBy` | Auto-recorded: which admin or manager assigned this agent. Read-only for agents. | مسجل تلقائياً: أي مشرف أو مدير عيّن هذا الوكيل. للقراءة فقط للوكلاء. |
| 1354 | Label | `assignedAt` | Assigned On Date | تاريخ التعيين |
| 1354 | Description | `assignedAt` | The date this agent was assigned to the listing. | تاريخ تعيين هذا الوكيل للتدوين. |
| 1355 | Label | `isPrimary` | Is Primary Agent? | هل هو وكيل أساسي؟ |
| 1355 | Description | `isPrimary` | Auto-managed: reflects whether this row is the primary agent. Only one can be primary. | مُدار تلقائياً: يعكس ما إذا كان هذا الصف هو الوكيل الأساسي. يمكن لواحد فقط أن يكون أساسياً. |
| 1379 | Label | `assignedAgent` | Primary Agent (Auto-Synced) | الوكيل الأساسي (متزامن تلقائياً) |
| 1384 | Description | `-` | Automatically populated from the "Assigned Agents" list above — always reflects the primary agent. Do not edit manually. | تم ملؤه تلقائياً من قائمة "الوكلاء المعينون" أعلاه — يعكس دائماً الوكيل الأساسي. لا تعدّله يدوياً. |
| 1389 | Label | `ownerId` | Property Owner (Staff Only) | مالك العقار (للموظفين فقط) |
| 1389 | Description | `ownerId` | The user account that owns this property (the individual, company, or developer account). Internal staff tracking only — never shown publicly. | حساب المستخدم الذي يملك هذا العقار (حساب الفرد أو الشركة أو المطور). للتتبع الداخلي للموظفين فقط — لا يُعرض علناً أبداً. |
| 1393 | Label | `ownerType` | Owner Category (Staff Only) | فئة المالك (للموظفين فقط) |
| 1395 | Option | `ownerType (value="individual")` | Individual / Private Owner | فرد / مالك خاص |
| 1396 | Option | `value="company"` | Company / Corporate Owner | شركة / مالك اعتباري |
| 1397 | Option | `value="developer"` | Developer | مطور |
| 1400 | Description | `-` | The type of owner selected above — an individual person, a company, or a developer. This is the only "ownership type" field; do not look for a second one. | نوع المالك المحدد أعلاه — شخص فردي أو شركة أو مطور. هذا هو حقل "نوع الملكية" الوحيد؛ لا تبحث عن الثاني. |
| 1406 | Label | `-` | Legal References (Staff & Admin Only) | المراجع القانونية (للموظفين والمشرفين فقط) |
| 1412 | Label | `titleDeedReference` | Title Deed Reference Number | رقم مرجع سند الملكية |
| 1412 | Description | `titleDeedReference` | The official property title deed number issued by the land registry. | رقم سند الملكية العقاري الرسمي الصادر من دائرة الأراضي. |
| 1413 | Label | `municipalityReference` | Municipality Reference Number | رقم مرجع البلدية |
| 1413 | Description | `municipalityReference` | The municipality or government registration/approval reference number. | رقم مرجع التسجيل/الموافقة من البلدية أو الحكومة. |
| 1419 | Label | `propertyRegistrationNumber` | Property Registration Number | رقم تسجيل العقار |
| 1419 | Description | `propertyRegistrationNumber` | Formal registration number with the land registry or property authority. | رقم التسجيل الرسمي لدى دائرة الأراضي أو سلطة العقارات. |
| 1420 | Label | `ownerReference` | Owner's Reference Code | رمز مرجع المالك |
| 1420 | Description | `ownerReference` | Internal code for the owner's file or CRM record. | رمز داخلي لملف المالك أو سجل CRM. |
| 1426 | Label | `legalStatus` | Legal Status of the Property | الحالة القانونية للعقار |
| 1428 | Option | `legalStatus (value="clear")` | Clear — No disputes, clean title | صافي — لا خلافات، سند نظيف |
| 1429 | Option | `value="disputed"` | Disputed — Under legal challenge or dispute | م متنازع عليه — تحت طائلة التحدي أو الخلاف القانوني |
| 1430 | Label | `-` | Pending — Awaiting legal resolution | قيد الانتظار — في انتظار الحل القانوني |
| 1433 | Description | `-` | The current legal standing of the property title. Only staff with internal access can view and edit. | الوضع القانوني الحالي لسند العقار. يمكن فقط للموظفين ذوي الوصول الداخلي العرض والتعديل. |
| 1442 | Label | `-` | Internal / Admin Only | داخلي / للموظفين فقط |
| 1447 | Label | `reference` | System Reference Code | رمز المرجع النظامي |
| 1450 | Description | `reference` | Auto-generated unique ID for this listing (e.g. PROP-00123). Cannot be edited. Used for quick identification across the system. | معرف فريد مُنشأ تلقائياً لهذا التدوين (مثل PROP-00123). لا يمكن تعديله. يُستخدم للتعرف السريع عبر النظام. |
| 1456 | Label | `propertyCondition` | Property Condition | حالة العقار |
| 1458 | Option | `propertyCondition (value="new")` | New — Brand new, never occupied | جديد — جديد تماماً، لم يسكن فيه أحد |
| 1459 | Option | `value="excellent"` | Excellent — Like new, very well maintained | ممتاز — كالجديد، مُصان بشكل جيد جداً |
| 1460 | Label | `-` | Good — Good condition with normal wear | جيد — حالة جيدة مع تآكل طبيعي |
| 1461 | Label | `-` | Needs Renovation — Requires refurbishment | يحتاج تجديد — يتطلب تجديداً |
| 1462 | Label | `-` | Under Renovation — Currently being renovated | قيد التجديد — قيد التجديد حالياً |
| 1464 | Description | `-` | The overall physical condition of the property at the time of listing. | الحالة المادية الشاملة للعقار وقت التدوين. |
| 1469 | Label | `statusHistory` | Status Change History (Automatic Log) | سجل تغيير الحالة (سجل تلقائي) |
| 1470 | Description | `statusHistory` | An automatic audit trail of all listing status changes. This is filled in automatically — you cannot edit it. | مسار تدقيق تلقائي لجميع تغييرات حالة التدوين. يتم ملؤه تلقائياً — لا يمكنك تعديله. |
| 1473 | Label | `from` | Changed From | تغيير من |
| 1474 | Label | `to` | Changed To | تغيير إلى |
| 1475 | Label | `changedBy` | Changed By | غيّر بواسطة |
| 1476 | Label | `changedAt` | Changed On | تاريخ التغيير |
| 1477 | Label | `reason` | Reason for Change | سبب التغيير |
| 1483 | Label | `featured` | Feature This Listing? | تمييز هذا التدوين؟ |
| 1483 | Description | `featured` | Tick to highlight this property on the homepage, featured sections, and top of search results. | حدد لتمييز هذا العقار على الصفحة الرئيسية والأقسام المميزة وأعلى نتائج البحث. |
| 1484 | Label | `featuredUntil` | Featured Until Date | تاريخ انتهاء التمييز |
| 1484 | Description | `featuredUntil` | Set an expiry date for the featured promotion — the listing will stop being featured after this date. | حدد تاريخ انتهاء للترقية المميزة — سيتوقف التدوين عن كونه مميزاً بعد هذا التاريخ. |
| 1490 | Label | `publishedAt` | Published On (Auto-Set) | تاريخ النشر (تلقائي) |
| 1490 | Description | `publishedAt` | Automatically recorded when the listing goes live. Cannot be edited. | مسجل تلقائياً عندما يصبح التدوين مباشراً. لا يمكن تعديله. |
| 1491 | Label | `expiresAt` | Listing Expiry Date | تاريخ انتهاء صلاحية التدوين |
| 1491 | Description | `expiresAt` | When should this listing automatically expire and be removed from the website? | متى يجب أن ينتهي هذا التدوين تلقائياً ويُزال من الموقع؟ |
| 1497 | Label | `verifiedAt` | Verified On (Admin Only) | تاريخ التحقق (للمشرفين فقط) |
| 1497 | Description | `verifiedAt` | Date and time this listing was officially verified by the admin team. | التاريخ والوقت الذي تم فيه التحقق من هذا التدوين رسمياً من فريق المشرفين. |
| 1498 | Label | `customFieldValues` | Extra Custom Data (Advanced — Developers Only) | بيانات مخصصة إضافية (متقدم — للمطورين فقط) |
| 1498 | Description | `customFieldValues` | Advanced: store additional custom data as key-value pairs, keyed by field names defined in Property Custom Fields. Hidden from the editor UI; only used by developers via the API. | متقدم: خزّن بيانات مخصصة إضافية كأزواج مفتاح-قيمة، بمفاتيح أسماء الحقول المعرفة في الحقول المخصصة للعقار. مخفي من واجهة المحرر؛ لا يستخدمه إلا المطورون عبر API. |
| 1504 | Label | `internalNotes` | Internal Notes (Staff Only — Never Shown Publicly) | ملاحظات داخلية (للموظفين فقط — لا تُعرض علناً أبداً) |
| 1504 | Description | `internalNotes` | Private notes about this property for internal team use. e.g. "Owner prefers viewings on weekdays only" or "Motivated seller". | ملاحظات خاصة حول هذا العقار لاستخدام الفريق الداخلي. مثل "المالك يفضل المعاينات أيام الأسبوع فقط" أو "بائع متحمس". |
| 1505 | Label | `rejectionReason` | Rejection Reason (Staff Only) | سبب الرفض (للموظفين فقط) |
| 1505 | Description | `rejectionReason` | If this listing was rejected during review, record the reason here. The agent will be informed separately. | إذا تم رفض هذا التدوين أثناء المراجعة، سجّل السبب هنا. سيتم إخطار الوكيل بشكل منفصل. |
| 1511 | Label | `-` | Ratings & Reviews | التقييمات والمراجعات |

---

## `PropertyCustomFields.ts` (`slug: 'property-custom-fields'`)

**Total Hardcoded Instances:** 34

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 23 | Label | `-` | Definition | التعريف |
| 30 | Description | `key` | Stable machine key used in the property customFieldValues JSON (e.g. ceiling_height). | مفتاح آلي ثابت يُستخدم في JSON لحقول العقار المخصصة (مثال: ceiling_height). |
| 40 | Option | `fieldType (value="text")` | Text | نص |
| 41 | Option | `fieldType (value="textarea")` | Textarea | منطقة نص |
| 42 | Option | `value="number"` | Number | رقم |
| 43 | Option | `value="decimal"` | Decimal | عشري |
| 44 | Label | `-` | Boolean | منطقي |
| 45 | Label | `-` | Select | اختيار |
| 46 | Label | `-` | Multi Select | اختيار متعدد |
| 47 | Label | `-` | Radio | زر راديو |
| 48 | Label | `-` | Checkbox | مربع اختيار |
| 49 | Label | `-` | Date | تاريخ |
| 50 | Label | `-` | Date/Time | تاريخ/وقت |
| 51 | Label | `-` | Time | وقت |
| 52 | Label | `-` | URL | رابط |
| 53 | Label | `-` | Email | بريد إلكتروني |
| 54 | Label | `-` | Phone | هاتف |
| 55 | Label | `-` | Measurement | قياس |
| 56 | Label | `-` | Image | صورة |
| 57 | Label | `-` | File | ملف |
| 64 | Option | `status (value="active")` | Active | نشط |
| 65 | Option | `status (value="inactive")` | Inactive | غير نشط |
| 87 | Description | `unit` | Display unit, e.g. m, sqm, OMR. | وحدة العرض، مثل: م، م²، ر.ع. |
| 91 | Option | `visibility (value="public")` | Public | عام |
| 92 | Option | `visibility (value="agent")` | Agent | وكيل |
| 93 | Option | `value="internal"` | Internal | داخلي |
| 99 | Label | `-` | Options & Rules | الخيارات والقواعد |
| 102 | Label | `options` | Options | الخيارات |
| 103 | Description | `options` | For select / multi_select / radio field types. | لأنواع الحقول: اختيار / اختيار متعدد / زر راديو. |
| 105 | Label | `label` | Label | التسمية |
| 106 | Label | `value` | Value | القيمة |
| 109 | Label | `validationRules` | Validation rules | قواعد التحقق |
| 110 | Description | `validationRules` | Optional rule object, e.g. { "min": 0, "max": 100, "pattern": "..." }. | كائن قواعد اختياري، مثل: { "min": 0, "max": 100, "pattern": "..." }. |
| 113 | Description | `propertyTypes` | Restrict this custom field to specific property types. | تقييد هذا الحقل المخصص لأنواع عقارات معينة. |

---

## `PropertyTypes.ts` (`slug: 'property-types'`)

**Total Hardcoded Instances:** 3

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 39 | Option | `category (value="residential")` | Residential | سكني |
| 40 | Option | `category (value="commercial")` | Commercial | تجاري |
| 41 | Option | `category (value="land")` | Land | أرض |

---

## `SavedSearches.ts` (`slug: 'saved-searches'`)

**Total Hardcoded Instances:** 8

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 38 | Label | `-` | Search | البحث |
| 48 | Option | `purpose (value="sale")` | Sale | بيع |
| 49 | Option | `purpose (value="rent")` | Rent | إيجار |
| 64 | Label | `location` | Criteria | المعايير |
| 87 | Option | `furnishing (value="unfurnished")` | Unfurnished | غير مفروش |
| 88 | Option | `furnishing (value="semi_furnished")` | Semi Furnished | مفروش جزئياً |
| 89 | Option | `value="fully_furnished"` | Fully Furnished | مفروش بالكامل |
| 97 | Label | `-` | Alerts | التنبيهات |

---

## `Users.ts` (`slug: 'users'`)

**Total Hardcoded Instances:** 27

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 118 | Label | `rbacFieldsNote` | Profile | الملف الشخصي |
| 135 | Option | `preferredLanguage (value="en")` | English | إنجليزي |
| 136 | Option | `preferredLanguage (value="ar")` | Arabic | عربي |
| 148 | Label | `avatar` | Role & Status | الدور والحالة |
| 149 | Description | `avatar` | The Super Admin flag, "Roles" (permission groups), and Manager above are RBAC controls managed by the Roles & Permissions system and are hidden from this form. "Primary role" below is this user\'s platform role — it drives login access, the admin dashboard, and what they can see across the portal. | علامة السوبر أدمن، "الأدوار" (مجموعات الصلاحيات)، والمدير أعلاه هي عناصر تحكم RBAC يديرها نظام الأدوار والصلاحيات وتُخفي من هذا النموذج. "الدور الرئيسي" أدناه هو دور المستخدم في المنصة — يحدد الوصول للوحة التحكم وما يمكنهم رؤيته عبر البوابة. |
| 159 | Option | `role (value="super_admin")` | Super Admin | مدير أعلى |
| 160 | Option | `role (value="admin")` | Admin | مدير النظام |
| 161 | Option | `value="agent"` | Agent | وكيل |
| 162 | Option | `value="customer"` | Customer | عميل |
| 169 | Description | `-` | Platform role used for access control and the dashboard. Distinct from the "Roles" (permission groups) field above. | دور المنصة المستخدم للتحكم في الوصول ولوحة التحكم. يختلف عن حقل "الأدوار" (مجموعات الصلاحيات) أعلاه. |
| 176 | Option | `status (value="pending")` | Pending | قيد الانتظار |
| 177 | Option | `status (value="active")` | Active | نشط |
| 178 | Option | `value="suspended"` | Suspended | معلّق |
| 179 | Option | `value="disabled"` | Disabled | معطّل |
| 194 | Option | `dataScope (value="all")` | All assigned data | جميع البيانات المسندة |
| 195 | Option | `dataScope (value="assigned_only")` | Assigned only | المسندة فقط |
| 208 | Label | `-` | Preferences | التفضيلات |
| 218 | Option | `buyRentPreference (value="buy")` | Buy | شراء |
| 219 | Option | `buyRentPreference (value="rent")` | Rent | إيجار |
| 220 | Option | `value="either"` | Either | أي منهما |
| 239 | Label | `preferredLocations` | Internal / MFA | داخلي / المصادقة الثنائية |
| 243 | Label | `-` | MFA | المصادقة الثنائية |
| 261 | Description | `mfaSecret` | Base32 TOTP secret. Keep confidential. | سر Base32 TOTP. حافظ على سريته. |
| 269 | Label | `-` | Verification & audit | التحقق والتدقيق |
| 283 | Label | `-` | Consent & Data Rights | الموافقة وحقوق البيانات |
| 324 | Label | `-` | Erasure | الحذف |
| 333 | Description | `deletionRequestedAt` | Set when the user requests erasure. A 30-day grace period applies, after which the retention job anonymises or deletes the record. | يُعيَّن عند طلب صاحب البيانات الحذف. تُطبَّق فترة سماح 30 يومًا، وبعدها تعمل مهمة الاستبقاء على إخفاء هوية السجل أو حذفه.',                     },                   },                   label: labels['users'].fields['deletionRequestedAt'],                 },               ],             },           ],         },         {           label: { en: 'Ratings & Reviews', ar: 'التقييمات والمراجعات |

---

## `ViewingRequests.ts` (`slug: 'viewing-requests'`)

**Total Hardcoded Instances:** 14

| Line | Context | Field / Target | English (`en`) | Arabic (`ar`) |
| :---: | :---: | :--- | :--- | :--- |
| 148 | Label | `-` | Request | الطلب |
| 179 | Option | `status (value="requested")` | Requested | مطلوب |
| 180 | Option | `status (value="pending_confirmation")` | Pending Confirmation | في انتظار التأكيد |
| 181 | Option | `value="confirmed"` | Confirmed | مؤكّد |
| 182 | Label | `-` | Rescheduled | تم إعادة الجدولة |
| 183 | Label | `-` | Cancelled | ملغى |
| 184 | Label | `-` | Completed | مكتمل |
| 185 | Label | `-` | No Show | لم يحضر |
| 196 | Label | `-` | Customer | العميل |
| 205 | Option | `interestLevel (value="very_interested")` | Very Interested | مهتم جداً |
| 206 | Option | `interestLevel (value="interested")` | Interested | مهتم |
| 207 | Option | `value="maybe"` | Maybe | ربما |
| 208 | Label | `-` | Not Interested | غير مهتم |
| 217 | Label | `nextAction` | Internal | داخلي |

---

