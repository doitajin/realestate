# Real Estate Listing Portal — Payload CMS Architecture & Collections

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**CMS:** Payload CMS  
**Database:** PostgreSQL + PostGIS  
**Frontend:** Next.js App Router  
**Document:** 43 — Payload CMS Architecture & Collections  
**Version:** 1.0

---

## 1. Purpose

This document defines how Payload CMS will be used as the content management and operational administration layer for the real estate portal.

Payload is responsible for:

```text
Content management
Property management
Project management
Location management
Media management
User management
CRM administration
Publishing workflow
SEO content
Localization
Access control
Audit/version support
```

Payload is **not** intended to replace every application service.

Complex workflows such as:

```text
Viewing conflict detection
Notification orchestration
Lead scoring
External provider integrations
```

should remain in dedicated application services.

---

# 2. Architectural Position

```text
                    Next.js
                       │
             ┌─────────┴─────────┐
             ▼                   ▼
       Public Website       Customer/Agent UI
             │                   │
             └─────────┬─────────┘
                       ▼
                Application Layer
                       │
             ┌─────────┴─────────┐
             ▼                   ▼
        Payload CMS          Services
             │                   │
             └─────────┬─────────┘
                       ▼
                PostgreSQL
                  + PostGIS
```

---

# 3. Payload Responsibilities

Payload should manage:

```text
Properties
Projects
Locations
Amenities
Features
Media
Pages
Navigation
SEO settings
Users
Content blocks
Publishing
Drafts
Versions
```

---

# 4. Application-Service Responsibilities

Keep complex business logic outside ordinary CMS configuration.

Examples:

```text
Viewing availability
Viewing booking
Booking conflicts
Lead assignment rules
Notification queue
WhatsApp/SMS delivery
Saved-search matching
Analytics aggregation
```

---

# 5. Payload Configuration

Recommended entry point:

```text
src/payload.config.ts
```

Conceptual configuration:

```text
buildConfig({
  collections: [],
  globals: [],
  plugins: [],
  localization: {},
  admin: {},
  editor: {},
  db: postgresAdapter(...)
})
```

---

# 6. Database Adapter

Use:

```text
PostgreSQL adapter
```

with:

```text
PostGIS extension
```

The same PostgreSQL database is the source of truth for the application.

---

# 7. Localization

Support:

```text
English
Arabic
```

Recommended:

```text
defaultLocale: en
fallbackLocale: en
```

Exact configuration should follow the installed Payload version.

---

# 8. Locale Codes

Recommended:

```text
en
ar
```

Do not use multiple aliases for the same language.

---

# 9. RTL

Arabic frontend should render:

```text
dir="rtl"
```

English:

```text
dir="ltr"
```

Payload content itself should remain language-neutral; the frontend determines layout direction.

---

# 10. Collection Overview

Core Payload collections:

```text
Users
Properties
Projects
Locations
Amenities
Features
Media
Pages
Leads
Viewings
Notifications
Notification Templates
Saved Searches
```

Some operational collections may instead be managed primarily through custom application screens.

---

# 11. Users Collection

Collection:

```text
users
```

Enable Payload authentication.

Fields:

```text
name
email
password
phone
role
status
preferredLanguage
timezone
avatar
```

---

# 12. User Roles

Initial roles:

```text
customer
agent
admin
super_admin
```

---

# 13. User Access

Customer:

```text
Own profile
Own favorites
Own saved searches
Own enquiries
Own viewings
```

Agent:

```text
Assigned properties
Assigned leads
Own availability
Own viewings
```

Admin:

```text
All operational records
```

Super Admin:

```text
All records
System configuration
Roles
Security settings
```

---

# 14. Users Collection Access

Never rely only on the frontend to hide records.

Payload access functions must enforce:

```text
read
create
update
delete
```

permissions.

---

# 15. User Lifecycle

```text
pending
active
suspended
disabled
```

Suspended/disabled users must not authenticate successfully.

---

# 16. Customer Profile

A separate:

```text
customer_profiles
```

collection/table may be used if customer-specific data grows.

Do not duplicate:

```text
email
password
```

from Users.

---

# 17. Properties Collection

Collection:

```text
properties
```

This is the primary real estate inventory collection.

---

# 18. Property Fields

Core:

```text
reference
title
slug
description
shortDescription
purpose
category
propertyType
status
visibility
price
currency
pricePeriod
bedrooms
bathrooms
areaSqm
plotAreaSqm
furnishing
condition
completionStatus
location
project
assignedAgent
coordinates
locationPrecision
featured
publishedAt
```

---

# 19. Property Localized Fields

Potentially localize:

```text
title
shortDescription
description
```

Potentially localize:

```text
marketingHighlights
```

Do not localize:

```text
price
bedrooms
coordinates
reference
status
```

---

# 20. Property Purpose

Options:

```text
sale
rent
```

---

# 21. Property Category

Options:

```text
residential
commercial
land
```

---

# 22. Property Type

Initial options:

```text
apartment
villa
townhouse
penthouse
studio
office
shop
warehouse
building
land
farm
```

Make this configurable if the business requires frequent changes.

---

# 23. Property Status

Options:

```text
draft
pending_review
approved
published
reserved
sold
rented
archived
```

---

# 24. Property Workflow

Recommended:

```text
Draft
 ↓
Pending Review
 ↓
Approved
 ↓
Published
 ↓
Reserved/Sold/Rented
 ↓
Archived
```

---

# 25. Draft/Publish

Use Payload draft functionality where appropriate.

Draft content must not appear on public pages.

---

# 26. Property Publishing Rule

Before publishing, validate:

```text
Title
Description
Purpose
Property type
Price
Location
Main image
Required property details
SEO data
```

---

# 27. Property Access

Public:

```text
Published properties only
```

Agent:

```text
Assigned properties
```

Admin:

```text
All properties
```

---

# 28. Property Relationship: Location

Relationship:

```text
properties.location → locations
```

Use:

```text
hasOne
```

equivalent Payload relationship configuration.

---

# 29. Property Relationship: Project

Optional:

```text
properties.project → projects
```

---

# 30. Property Relationship: Agent

Optional:

```text
properties.assignedAgent → users
```

Restrict selectable users to:

```text
agent
```

where possible.

---

# 31. Property Coordinates

Use a custom field structure such as:

```text
latitude
longitude
locationPrecision
```

and maintain the database/PostGIS representation through application logic or a dedicated field strategy.

---

# 32. PostGIS Integration

Payload fields can expose:

```text
latitude
longitude
```

while the database layer maintains:

```text
GEOGRAPHY(POINT,4326)
```

Do not assume Payload's standard admin field automatically provides a spatial database type.

---

# 33. Property Media

Use Payload Media collection.

Property relationship:

```text
properties.media
```

or a dedicated relationship structure.

Support:

```text
gallery
floor plan
brochure
video
virtual tour
```

---

# 34. Media Collection

Collection:

```text
media
```

Fields:

```text
alt
caption
type
property
project
```

Payload upload configuration should control:

```text
MIME types
file sizes
image sizes
responsive variants
```

---

# 35. Image Sizes

Generate appropriate variants:

```text
thumbnail
card
medium
large
```

Exact dimensions should be based on the final UI.

---

# 36. Media Security

Validate:

```text
MIME type
extension
file size
```

Never trust the extension alone.

---

# 37. Project Collection

Collection:

```text
projects
```

Fields:

```text
reference
name
slug
description
developerName
location
status
completionStatus
coordinates
featured
publishedAt
heroImage
gallery
```

---

# 38. Project Localized Fields

Localize:

```text
name
description
highlights
```

---

# 39. Project Relationships

```text
project.location → locations
project.properties → properties
```

The property side may be the authoritative relationship.

Avoid maintaining duplicate manual property arrays unless needed for presentation.

---

# 40. Location Collection

Collection:

```text
locations
```

Fields:

```text
name
slug
type
parent
code
description
coordinates
isActive
sortOrder
```

---

# 41. Location Hierarchy

Example:

```text
Governorate
 └── Wilayat
      └── City
           └── Area
                └── Neighborhood
```

Use:

```text
parent
```

relationship.

---

# 42. Location Types

```text
governorate
wilayat
city
area
neighborhood
landmark
```

---

# 43. Location SEO

Each public location page can have:

```text
SEO title
SEO description
OG image
canonical
```

---

# 44. Amenities Collection

Collection:

```text
amenities
```

Fields:

```text
name
slug
category
icon
isActive
sortOrder
```

Localized:

```text
name
```

---

# 45. Features Collection

Collection:

```text
features
```

Fields:

```text
name
slug
category
isActive
sortOrder
```

---

# 46. Property Amenities

Use relationship:

```text
properties.amenities → amenities[]
```

Many-to-many.

---

# 47. Property Features

Use:

```text
properties.features → features[]
```

Many-to-many.

---

# 48. Lead Collection

Collection:

```text
leads
```

Fields:

```text
reference
customer
property
project
source
status
priority
assignedAgent
score
purpose
budget
requirements
message
preferredContactMethod
nextFollowUpAt
lastContactedAt
convertedAt
lostAt
lostReason
```

---

# 49. Lead Access

Customer:

```text
Own customer-facing records
```

Agent:

```text
Assigned leads
```

Admin:

```text
All leads
```

---

# 50. Lead Status

```text
new
assigned
contacted
qualified
viewing_requested
viewing_scheduled
negotiating
converted
lost
```

---

# 51. Lead Workflow

Do not allow arbitrary status transitions.

Implement service validation:

```text
Current status
+
Requested status
=
Allowed transition?
```

---

# 52. Lead Activities

Collection:

```text
lead_activities
```

Fields:

```text
lead
type
subject
description
outcome
createdBy
occurredAt
duration
metadata
```

---

# 53. Lead Follow-ups

Collection:

```text
lead_follow_ups
```

Fields:

```text
lead
assignedTo
type
title
description
priority
status
dueAt
completedAt
createdBy
```

---

# 54. Lead Notes

Collection:

```text
lead_notes
```

Fields:

```text
lead
note
createdBy
createdAt
updatedAt
```

---

# 55. Lead Assignment History

Collection:

```text
lead_assignment_history
```

Use it for:

```text
Previous agent
New agent
Changed by
Reason
Date
```

---

# 56. Lead Status History

Collection:

```text
lead_status_history
```

Use it for:

```text
Previous status
New status
Changed by
Reason
Timestamp
```

---

# 57. Viewing Collection

Collection:

```text
viewings
```

Fields:

```text
reference
lead
customer
property
agent
startAt
endAt
timezone
status
type
customerNotes
agentNotes
internalNotes
cancellationReason
rescheduleReason
confirmedAt
cancelledAt
completedAt
```

---

# 58. Viewing Access

Customer:

```text
Own viewings
```

Agent:

```text
Assigned viewings
```

Admin:

```text
All viewings
```

---

# 59. Viewing Status

```text
requested
pending_confirmation
confirmed
rescheduled
cancelled
completed
no_show
```

Exact statuses should match the business workflow.

---

# 60. Viewing Booking Logic

Do not implement concurrency-sensitive booking only inside a simple Payload collection create operation.

Use:

```text
ViewingService
```

with:

```text
Transaction
Conflict check
Locking
Create
History
Queue notification
```

---

# 61. Agent Availability

Collection:

```text
agent_availability
```

Fields:

```text
agent
dayOfWeek
startTime
endTime
timezone
enabled
```

---

# 62. Agent Blocked Times

Collection:

```text
agent_blocked_times
```

Fields:

```text
agent
startAt
endAt
type
reason
createdBy
```

---

# 63. Notifications

Collection:

```text
notifications
```

Fields:

```text
recipient
channel
type
template
subject
body
payload
status
provider
providerMessageId
scheduledAt
sentAt
deliveredAt
failedAt
readAt
attempts
errorCode
errorMessage
```

---

# 64. Notification Templates

Collection:

```text
notification_templates
```

Fields:

```text
name
event
channel
language
subject
body
variables
version
enabled
```

---

# 65. Notification Template Localization

Support:

```text
English
Arabic
```

Templates should be versioned.

---

# 66. Notification Preferences

Collection:

```text
notification_preferences
```

Fields:

```text
user
emailEnabled
whatsappEnabled
smsEnabled
inAppEnabled
propertyAlerts
viewingUpdates
marketing
```

---

# 67. Saved Searches

Collection:

```text
saved_searches
```

Fields:

```text
user
name
filters
emailEnabled
whatsappEnabled
smsEnabled
lastMatchedAt
```

---

# 68. Favorites

Collection:

```text
favorites
```

Relationship:

```text
user
property
```

Enforce uniqueness:

```text
user + property
```

---

# 69. Pages Collection

Collection:

```text
pages
```

Fields:

```text
title
slug
content
hero
blocks
seo
status
```

---

# 70. Page Builder

Use reusable blocks:

```text
Hero
PropertyGrid
PropertySearch
ProjectGrid
LocationGrid
CTA
RichText
Image
Gallery
FAQ
Testimonials
Contact
```

Do not allow unrestricted arbitrary HTML from editors.

---

# 71. Globals

Recommended globals:

```text
site_settings
header
footer
seo_settings
contact_settings
```

---

# 72. Site Settings

Fields:

```text
companyName
logo
favicon
defaultLanguage
phone
email
address
socialLinks
defaultSEO
```

---

# 73. Header Global

Manage:

```text
Logo
Navigation
CTA
Language switcher
```

---

# 74. Footer Global

Manage:

```text
Footer navigation
Contact
Social links
Legal links
Copyright
```

---

# 75. SEO Global

Fields:

```text
defaultTitle
defaultDescription
defaultOGImage
robots
```

Do not allow editors to accidentally disable indexing for the entire site without elevated permission.

---

# 76. Contact Settings

Fields:

```text
phone
WhatsApp
email
address
workingHours
mapCoordinates
```

---

# 77. Rich Text

Use Payload's supported rich-text editor.

Recommended:

```text
Lexical
```

depending on the installed Payload version.

---

# 78. Rich Text Security

Sanitize/validate rendered output according to the rendering system.

Do not render arbitrary unsafe HTML directly.

---

# 79. Custom Blocks

Blocks should have:

```text
Stable slug/type
Explicit fields
Validation
Preview behavior
```

---

# 80. Property SEO Fields

Property SEO group:

```text
metaTitle
metaDescription
ogImage
canonicalURL
noIndex
```

Defaults can be generated from:

```text
Property title
Location
Property type
```

---

# 81. Draft Preview

Editors should be able to preview:

```text
Draft property
Draft project
Draft page
```

without making it publicly indexable.

---

# 82. Preview Security

Preview links must be:

```text
Authenticated
Signed
or
Secret-token protected
```

Do not create permanently public draft URLs.

---

# 83. Versions

Enable versions where editorial history matters.

Recommended:

```text
Pages
Properties
Projects
```

Potentially:

```text
Locations
```

if content history is important.

---

# 84. Autosave

Use autosave carefully.

Good for:

```text
Long content editing
Property descriptions
Pages
```

Avoid excessive database writes.

---

# 85. Publishing Workflow

Recommended property workflow:

```text
Draft
 ↓
Pending Review
 ↓
Approved
 ↓
Published
```

---

# 86. Admin Review

Admin should see:

```text
Missing fields
Media completeness
SEO completeness
Location
Price
Agent
```

before publishing.

---

# 87. Access Control

Payload access functions should be organized:

```text
src/access/
```

Example:

```text
isAuthenticated
isAdmin
isSuperAdmin
isAgent
canReadProperty
canUpdateProperty
canReadLead
canUpdateLead
```

---

# 88. Access Control Rule

Never duplicate complicated authorization logic across dozens of collections.

Centralize reusable permission functions.

---

# 89. Field-Level Access

Use field-level access where needed.

Example:

```text
internalNotes
```

should be visible only to:

```text
agent
admin
super_admin
```

depending on business policy.

---

# 90. Internal Fields

Examples:

```text
internalNotes
leadScore
assignmentHistory
privateCoordinates
providerMessageId
```

must never leak to public APIs.

---

# 91. Hooks

Useful hooks:

```text
beforeValidate
beforeChange
afterChange
afterRead
afterDelete
```

Use hooks for focused data lifecycle tasks.

---

# 92. Before Validate

Good use:

```text
Normalize phone
Normalize slug
Validate references
Normalize values
```

---

# 93. Before Change

Good use:

```text
Set derived fields
Validate publishing requirements
Normalize structured data
```

---

# 94. After Change

Good use:

```text
Audit event
Cache invalidation
Search revalidation
Queue non-critical background job
```

---

# 95. Hook Rule

Do not perform slow external API calls directly inside a database lifecycle hook.

Instead:

```text
Save
 ↓
Queue job
 ↓
Worker
 ↓
External API
```

---

# 96. Payload Jobs

Use Payload's jobs/queue features where suitable for:

```text
Background processing
Scheduled tasks
```

Alternatively use the project's Redis/BullMQ worker architecture.

Do not operate two competing queue systems without a reason.

---

# 97. Admin UI Customization

Customize Payload admin for:

```text
Property workflow
Lead visibility
Publishing
Media
Navigation
```

Do not turn Payload Admin into a completely separate CRM unless needed.

---

# 98. Custom Admin Views

Potential custom views:

```text
Property review
Lead dashboard
Viewing calendar
```

For highly interactive CRM workflows, a custom Next.js dashboard may be preferable.

---

# 99. Payload vs Custom Dashboard

Use Payload Admin for:

```text
CRUD
Content
Configuration
Reference data
Publishing
```

Use Next.js application UI for:

```text
CRM
Calendar
Analytics
Complex workflows
```

---

# 100. Media Library

Payload Media should provide:

```text
Upload
Preview
Alt text
Metadata
Search
Relationship
```

---

# 101. Media Alt Text

Required for public images where applicable.

Fallback should not blindly use the filename.

---

# 102. Relationship Depth

Do not request excessively deep relationship population.

Prefer:

```text
depth: 0/1
```

for performance.

Use explicit queries for complex data.

---

# 103. Payload API

Use Payload Local API inside server-side application code where appropriate.

Use REST/GraphQL endpoints only when external/client access requires them.

---

# 104. Client-Side Payload Access

Do not expose privileged Payload Local API capabilities to the browser.

Browser requests should pass through controlled application APIs.

---

# 105. Public Property API

Frontend should receive:

```text
Public Property DTO
```

not the raw Payload document.

---

# 106. Data Transformation

Recommended:

```text
Payload document
 ↓
Service
 ↓
Public DTO
 ↓
Next.js
```

This prevents internal fields from leaking.

---

# 107. SEO Data

Keep SEO data close to the content collection.

Example:

```text
seo:
  title
  description
  image
  canonical
  noIndex
```

---

# 108. Navigation

Navigation can be managed through:

```text
header global
footer global
```

or a dedicated navigation collection if dynamic menus become complex.

---

# 109. Localization of Navigation

Support:

```text
English labels
Arabic labels
```

while preserving stable internal link targets.

---

# 110. Content Relationships

Avoid circular content relationships.

Example:

```text
Property → Project
Project → Properties
```

The frontend can query properties by project rather than storing both directions as manually editable arrays.

---

# 111. Slug Generation

Generate from:

```text
localized title
```

while preserving existing slugs when editing unless explicitly changed.

---

# 112. Slug Collision

If slug exists:

```text
Generate deterministic suffix
```

or require editor correction.

Never silently overwrite an existing public page.

---

# 113. Reference Generation

References:

```text
PROP-000001
PROJ-000001
LEAD-000001
VIEW-000001
```

must be generated server-side.

---

# 114. Audit Strategy

Record important actions:

```text
Property publish
Property archive
Property price change
Agent assignment
Lead assignment
Lead status change
Viewing cancellation
Role changes
```

Payload versioning alone is not a substitute for business audit logs.

---

# 115. Price History

When property price changes:

```text
Create price history
```

Do not overwrite history.

---

# 116. Property Assignment History

When agent changes:

```text
Create assignment history
```

---

# 117. Status History

When status changes:

```text
Create status history
```

---

# 118. Database Transactions

For complex workflows use:

```text
PostgreSQL transaction
```

Do not assume separate Payload operations are automatically atomic across multiple business operations.

---

# 119. Property Publish Transaction

Recommended:

```text
Validate
 ↓
Update status
 ↓
Set publishedAt
 ↓
Create history
 ↓
Create audit
 ↓
Commit
```

Then:

```text
Revalidate/cache invalidation
```

can happen after successful persistence.

---

# 120. Payload Hooks vs Services

Use:

```text
Hooks → small lifecycle behavior
Services → complex business logic
```

This keeps the architecture maintainable.

---

# 121. Validation Strategy

Three layers:

```text
UI validation
API validation
Database constraints
```

API/server validation remains authoritative.

---

# 122. Admin Form Validation

Use:

```text
Required fields
Conditional fields
Numeric validation
Relationship validation
```

Example:

```text
Rent → pricePeriod may be required
Land → bedrooms may be irrelevant
```

---

# 123. Conditional Fields

Potential:

```text
pricePeriod
plotArea
completionStatus
developer
floorNumber
parkingSpaces
```

show based on property type/purpose.

---

# 124. Property-Specific Details

Do not create dozens of nullable columns if requirements become highly variable.

Possible structured field:

```text
propertyDetails
```

for less frequently queried attributes.

Core search fields should remain relational/indexed.

---

# 125. Custom Field Groups

Example:

```text
residentialDetails
commercialDetails
landDetails
```

Use only where it improves maintainability.

---

# 126. Admin Filters

Property admin should support:

```text
Status
Purpose
Type
Location
Agent
Project
Price
Featured
Updated date
```

---

# 127. Lead Admin Filters

Support:

```text
Status
Priority
Agent
Source
Property
Created date
Follow-up date
```

---

# 128. Viewing Admin Filters

Support:

```text
Date
Agent
Property
Status
Customer
```

---

# 129. Localization QA

Every localized field must have a fallback strategy.

Test:

```text
English only
Arabic only
Both
Missing Arabic
Missing English
```

---

# 130. Payload Security

Protect:

```text
Admin panel
API
Preview
Media management
User management
```

with authentication and authorization.

---

# 131. Admin MFA

Strongly recommended for:

```text
Admin
Super Admin
```

especially before production.

---

# 132. API Rate Limiting

Public Payload endpoints should not be exposed without considering:

```text
Rate limiting
Caching
Access control
```

Prefer controlled application APIs for public functionality.

---

# 133. Payload GraphQL

GraphQL is optional.

Do not enable it simply because Payload supports it.

Use it only if the project has a clear requirement.

---

# 134. Payload REST

Payload REST may be useful for:

```text
Internal tools
CMS integrations
Trusted backend operations
```

The public frontend can use the project's application API instead.

---

# 135. Payload Admin URL

Choose a non-conflicting route:

```text
/admin-cms
```

if the custom admin dashboard uses:

```text
/admin
```

---

# 136. Admin Branding

Customize:

```text
Logo
Favicon
Brand name
Colors
```

to match the real estate company.

---

# 137. CMS Editor Roles

Suggested:

```text
Content Editor
Property Manager
Agent
Admin
Super Admin
```

These can map to the broader system roles or become separate permissions if required.

---

# 138. Content Editor

Can manage:

```text
Pages
Blogs
SEO content
Navigation
Media
```

but not:

```text
Users
Security
System settings
```

unless explicitly permitted.

---

# 139. Property Manager

Can manage:

```text
Properties
Projects
Locations
Media
```

and publishing according to approval policy.

---

# 140. Agent CMS Access

Agents should not automatically receive unrestricted Payload Admin access.

Prefer:

```text
Custom agent dashboard
```

for CRM operations.

---

# 141. Admin Dashboard Boundary

The application should have:

```text
CMS administration
```

and:

```text
Business operations
```

as separate conceptual areas.

---

# 142. Payload Collection Naming

Use clear names:

```text
properties
projects
locations
amenities
features
media
leads
viewings
pages
users
```

---

# 143. Code Organization

Recommended:

```text
src/
├── collections/
│   ├── Users.ts
│   ├── Properties.ts
│   ├── Projects.ts
│   ├── Locations.ts
│   ├── Amenities.ts
│   ├── Features.ts
│   ├── Media.ts
│   ├── Leads.ts
│   ├── Viewings.ts
│   └── Pages.ts
│
├── globals/
│   ├── SiteSettings.ts
│   ├── Header.ts
│   ├── Footer.ts
│   └── SEOSettings.ts
│
├── access/
├── hooks/
├── fields/
├── blocks/
└── services/
```

---

# 144. Reusable Fields

Create:

```text
src/fields/
```

Examples:

```text
seoFields
addressFields
coordinatesFields
auditFields
localizedTextFields
```

---

# 145. Reusable Blocks

Create:

```text
src/blocks/
```

Examples:

```text
Hero
PropertyGrid
Search
CTA
FAQ
RichText
Gallery
Testimonials
```

---

# 146. Services

Create:

```text
src/services/
```

Examples:

```text
PropertyService
LeadService
ViewingService
NotificationService
SearchService
```

---

# 147. Hooks

Create:

```text
src/hooks/
```

Examples:

```text
normalizeProperty
recordPriceHistory
recordAssignmentHistory
invalidatePropertyCache
```

---

# 148. Access Functions

Create:

```text
src/access/
```

Examples:

```text
isAuthenticated
isAdmin
isSuperAdmin
isAssignedAgent
canReadLead
canUpdateLead
```

---

# 149. Payload Testing

Test:

```text
Collection validation
Access control
Hooks
Relationships
Draft/publish
Localization
Media
```

---

# 150. Payload Migration Strategy

All production schema changes must use version-controlled migrations.

Never manually edit the production database to "fix" a Payload collection.

---

# 151. Payload Upgrade Strategy

Before upgrading Payload:

```text
Backup
Read migration notes
Test locally
Run test suite
Deploy to staging
Run regression
Production backup
Upgrade
Verify
```

---

# 152. Payload Upgrade Rule

Pin Payload versions.

Avoid:

```text
latest
```

for production.

---

# 153. CMS Backup

Database backup covers:

```text
Content
Relationships
Users
Metadata
```

Object storage backup covers:

```text
Images
Documents
Media
```

Both are required.

---

# 154. Content Recovery

Test:

```text
Restore database
Restore media
Verify relationships
Verify public pages
```

---

# 155. Payload Definition of Done

```text
[ ] PostgreSQL adapter
[ ] Users
[ ] Properties
[ ] Projects
[ ] Locations
[ ] Amenities
[ ] Features
[ ] Media
[ ] Leads
[ ] Viewings
[ ] Pages
[ ] Globals
[ ] Localization
[ ] Access control
[ ] Draft/publish
[ ] Versions
[ ] Preview
[ ] Hooks
[ ] Services
[ ] SEO
[ ] Admin configuration
[ ] Audit
[ ] Migrations
[ ] Tests
```

---

# 156. Final Payload Architecture

```text
                 Payload CMS
                      │
        ┌─────────────┼─────────────┐
        ▼             ▼             ▼
   Collections      Globals      Media
        │             │             │
        └─────────────┼─────────────┘
                      ▼
                 PostgreSQL
                   + PostGIS

Application Services
        │
        ├── Lead Service
        ├── Viewing Service
        ├── Search Service
        └── Notification Service
```

---

# 157. Final Architectural Rule

Payload CMS is the:

```text
Content + operational data management layer
```

It is not the entire application.

The project should remain a:

```text
Modular monolith
```

with clear boundaries:

```text
Next.js
Payload
Services
PostgreSQL
Redis
Object Storage
```

This provides a strong foundation without prematurely introducing microservices.

---

# 158. Next Document

```text
44-authentication-authorization-and-rbac.md
```

It should define:

```text
Authentication
Registration
Login
Logout
Sessions
Password reset
Email verification
MFA
Roles
Permissions
Customer access
Agent access
Admin access
Super Admin access
Payload access control
API authorization
Frontend route protection
IDOR prevention
Session security
Account suspension
Audit
