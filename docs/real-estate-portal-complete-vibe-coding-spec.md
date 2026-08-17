# Real Estate Listing Portal — Complete Vibe Coding Specification

> Single-company real estate listing portal for Oman using Next.js, Payload CMS, PostgreSQL/PostGIS, Redis and object storage.

This document consolidates the complete AI/vibe-coding specification into one authoritative file. Use this file as the primary project context when working with Codex, Kilo Code, OpenCode or similar coding agents.

---

## 0. AI Coding Instructions (AGENTS.md)

# AGENTS.md — Real Estate Listing Portal

## Project

Build a **single-company real estate listing portal for Oman** using a modular-monolith architecture.
There are **no external real-estate agencies** in the product model. The company owns the property inventory and manages its own agents, leads, customers and viewings.

## Stack

- Next.js (App Router) + React + TypeScript
- Payload CMS
- PostgreSQL + PostGIS
- Redis for queues/cache where required
- S3-compatible object storage for media
- Docker for local/staging/production consistency
- Playwright for E2E testing
- Vitest/Jest-style unit/integration testing; use one test runner consistently
- Zod for application validation where appropriate

## Source of truth

Read the relevant numbered specification before implementing a feature. These documents are authoritative for the current project:

1. `01-project-overview.md`
2. `02-requirements.md`
3. `03-architecture.md`
4. `04-database-schema.md`
5. `05-payload-cms.md`
6. `06-api-specification.md`
7. `07-auth-rbac.md`
8. `08-property-module.md`
9. `09-search-module.md`
10. `10-lead-crm-module.md`
11. `11-viewing-booking-module.md`
12. `12-notification-module.md`
13. `13-frontend-ui-system.md`
14. `14-testing.md`
15. `15-development-roadmap.md`

If two specifications conflict, prefer the more implementation-specific document and flag the conflict before making a destructive architectural change.

## Core architecture rules

- Keep the application as a modular monolith unless there is a demonstrated need to split a service.
- Payload is the CMS/content and operational administration layer; it is not the entire business-logic layer.
- Put complex business rules in services, not giant Payload hooks.
- PostgreSQL is the source of truth for business data.
- PostGIS is used for geographic queries.
- Redis is not a source of truth.
- Store uploaded media in object storage, not on the application filesystem in production.
- Keep public DTOs separate from internal database/Payload documents.
- Never expose internal CRM notes, audit data, provider IDs, secrets or private fields to public clients.

## Product boundary

The system includes:

- Public property discovery
- Property details
- Projects and locations
- Customer accounts
- Favorites and saved searches
- Enquiries/leads
- Agent CRM
- Viewing availability and booking
- Notifications
- Admin/CMS operations
- English and Arabic/RTL

The system does not model:

- Independent agencies
- Multi-agency tenancy
- Agency subscriptions
- Agency billing

## Security rules

- Server/API authorization is authoritative; frontend hiding is not security.
- Prevent IDOR and mass-assignment vulnerabilities.
- Use secure HTTP-only sessions/cookies where appropriate.
- Never put secrets in client-side code or `NEXT_PUBLIC_*` variables.
- Validate all external input server-side.
- Enforce ownership/assignment rules at the API/database layer.
- Do not expose raw stack traces or sensitive data in production responses.
- Protect admin and super-admin access with strong authentication and MFA where supported.

## Database rules

- Use UUIDs for primary identifiers where specified by the database contract.
- Use foreign keys and database constraints for integrity.
- Add indexes based on actual query patterns.
- Use PostGIS spatial indexes for geographic searches.
- Use transactions for multi-record business operations.
- Viewing booking must be concurrency-safe: never rely on a client-side availability check alone.
- Do not manually alter production schema outside the migration process.

## Coding rules

- TypeScript strict mode.
- Avoid `any` unless explicitly justified.
- Prefer small, composable modules.
- Keep business logic out of UI components.
- Keep components accessible and responsive.
- Use semantic HTML.
- Use logical CSS properties for RTL support.
- Reuse shared validation and domain types.
- Do not introduce a new library when existing project capabilities solve the problem.
- Do not refactor unrelated modules while implementing a feature.

## Next.js rules

- Prefer Server Components for public, SEO-sensitive pages and server-side data fetching.
- Use Client Components only for interaction/state that requires them.
- Use URL search parameters as the source of truth for public property filters.
- Do not fetch large datasets to the browser merely to calculate dashboard aggregates.
- Use proper loading, empty, error and not-found states.
- Protect authenticated routes server-side.

## Payload rules

- Keep collection configuration modular under `src/collections/`.
- Centralize reusable access functions under `src/access/`.
- Keep reusable fields under `src/fields/` and blocks under `src/blocks/`.
- Use hooks for focused lifecycle behavior only.
- Use services for complex workflows.
- Do not make slow external API calls directly inside database lifecycle hooks; queue background work instead.
- Use draft/publish and localization where specified.

## Property rules

A property belongs to the company inventory. It can be assigned to an internal agent. Public visibility depends on publication status.

Typical lifecycle:

`draft → pending_review → approved → published → reserved/sold/rented → archived`

Do not publish incomplete inventory.

## Search rules

Support combinations of:

- Purpose
- Property type
- Location
- Price
- Bedrooms/bathrooms
- Area
- Amenities/features
- Project
- Map radius/bounds
- Keyword

Search results must be paginated and use indexed queries. Do not load the entire inventory into the browser.

## Viewing rules

Booking is a transactional operation:

1. Validate property and agent availability.
2. Re-check conflicts inside a transaction/appropriate lock.
3. Create the booking atomically.
4. Record history/audit information.
5. Queue notifications after persistence succeeds.

The system must prevent double booking under concurrent requests.

## Testing rules

Critical business logic requires automated coverage, especially:

- Authorization
- Property publication
- Lead status transitions
- Viewing availability
- Concurrent viewing booking
- Notification idempotency
- Search filtering

Every new feature should include appropriate unit/integration/E2E tests.

## Development workflow

For each feature:

1. Read the relevant specs.
2. Inspect existing implementation before creating new abstractions.
3. Plan the smallest coherent change.
4. Implement backend/data model first when required.
5. Implement UI against typed APIs/services.
6. Add tests.
7. Run lint/typecheck/tests/build as applicable.
8. Review security and authorization.
9. Update documentation only when the architecture or contract actually changed.

## Do not

- Do not invent fields or workflows that contradict the specifications.
- Do not add agencies or multi-agency functionality.
- Do not introduce microservices prematurely.
- Do not store production uploads locally.
- Do not bypass migrations.
- Do not trust client-side permissions.
- Do not implement booking as a simple non-transactional CRUD create.
- Do not expose Payload's privileged Local API directly to untrusted browsers.
- Do not silently change an established API/database contract.

## Definition of done

A feature is complete when it has:

- Correct implementation
- Server-side validation
- Authorization
- Appropriate tests
- Loading/empty/error UI states
- Responsive behavior
- Arabic/RTL consideration where applicable
- No obvious security regression
- Passing lint/typecheck/tests/build as applicable

---

## 01-project-overview.md

# Real Estate Listing Portal — Project Startup Checklist & Pre-Development Plan

**Project Type:** Single-company real estate listing portal  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Status:** Pre-development planning

---

# 1. Current Project Documents

The project already has:

```text
1. Functional Specification
2. Module Architecture
3. Database Structure
```

The next objective is to convert these specifications into an implementation-ready project.

---

# 2. Recommended MVP Scope

Do not build every planned feature in the first release.

## Public Website

```text
Homepage
Property Search
Property Listing
Property Details
Buy
Rent
Location Pages
Agent Profiles
Developer Profiles
Project Pages
Blog
Contact
FAQ
About
Arabic / English
SEO
```

## Customer

```text
Registration
Login
Profile
Favorites
Saved Searches
Property Enquiries
Viewing Requests
Notifications
```

## Agent

```text
Login
Dashboard
Assigned Properties
Create Property
Edit Property
Upload Media
Property Status
Enquiries
Lead Follow-up
Viewing Requests
Basic Analytics
Profile
```

## Admin

```text
Dashboard
Properties
Property Approval
Agents
Customers
Developers
Projects
Project Units
Locations
Amenities
Enquiries / Leads
Viewing Requests
Media
Pages
Blog
SEO
Analytics
Reports
Settings
Audit Logs
```

---

# 3. Final User Roles

The system uses four primary roles.

```text
SUPER ADMIN
    |
    +-- Full system access
    |
ADMIN
    |
    +-- Operational management
    |
AGENT
    |
    +-- Assigned properties
    +-- Leads
    +-- Viewings
    |
CUSTOMER
    |
    +-- Search
    +-- Favorites
    +-- Saved Searches
    +-- Enquiries
    +-- Viewings
```

---

# 4. User Permission Matrix

Before implementation, finalize the exact permissions.

| Module | Super Admin | Admin | Agent | Customer |
|---|---:|---:|---:|---:|
| Users | Full | Limited | Own profile | Own profile |
| Properties | Full | Full | Assigned/Create | Read |
| Property Approval | Yes | Yes | No | No |
| Property Status | Full | Full | Limited | No |
| Agents | Full | Full | Read | Read |
| Customers | Full | Full | Assigned leads | Own data |
| Developers | Full | Full | Read | Read |
| Projects | Full | Full | Read | Read |
| Locations | Full | Full | Read | Read |
| Amenities | Full | Full | Read | Read |
| Enquiries | Full | Full | Assigned | Own |
| Lead Assignment | Yes | Yes | No | No |
| Viewing Requests | Full | Full | Assigned | Own |
| Media | Full | Full | Own/assigned | Own uploads if required |
| Pages | Full | Full | No | No |
| Blog | Full | Full | No/optional | Read |
| SEO | Full | Full | No | No |
| Analytics | Full | Full | Own | No |
| Settings | Full | Limited | Own profile | Own profile |
| Audit Logs | Full | Limited | No | No |

These permissions should be implemented using Payload access functions.

---

# 5. Property Approval Workflow

Recommended workflow:

```text
Agent
  |
  v
Draft
  |
  v
Submit for Review
  |
  v
Pending Review
  |
  +------------------+
  |                  |
  v                  v
Approved           Rejected
  |                  |
  v                  |
Published <----------+
```

After publishing:

```text
Published
    |
    +---- Paused
    |
    +---- Reserved
    |
    +---- Sold
    |
    +---- Rented
    |
    +---- Expired
```

Rejected properties should contain a rejection reason.

---

# 6. Lead Workflow

The lead management workflow should be finalized before development.

```text
NEW
 |
 v
CONTACTED
 |
 v
QUALIFIED
 |
 v
VIEWING SCHEDULED
 |
 v
NEGOTIATION
 |
 v
CONVERTED
```

Alternative outcomes:

```text
NEW
 ├── SPAM
 └── CLOSED

CONTACTED
 └── CLOSED

QUALIFIED
 └── CLOSED
```

Each status change should be logged.

---

# 7. Lead Assignment

Because this is a single-company portal:

```text
Customer
   |
   v
Enquiry
   |
   v
Admin / Automatic Assignment
   |
   v
Company Agent
```

Administrators should be able to:

- Assign lead
- Reassign lead
- View assignment history
- Add internal notes
- Change lead priority
- Change lead status

Assignment history:

```text
Lead #1001

Agent A
  ↓
Agent B
  ↓
Agent C
```

---

# 8. Property Search UX

The property search is one of the most important parts of the application.

## Primary Search

```text
Buy | Rent

Location

Property Type

Price Range

Bedrooms
```

## Advanced Filters

```text
Bathrooms
Built-up Area
Plot Area
Furnished
Amenities
Developer
Project
Agent
Property Status
Verified
Featured
```

## Sorting

```text
Relevance
Newest
Price: Low → High
Price: High → Low
Area: Low → High
Area: High → Low
Most Viewed
```

---

# 9. Search Results UX

Recommended desktop layout:

```text
+-------------------------------------------------------+
| Search Bar                                            |
+-------------------------------------------------------+
| Filters            | Results                          |
|                    |                                  |
| Buy / Rent         | 24 Properties                    |
| Location           |                                  |
| Price              | Property Card                   |
| Bedrooms           | Property Card                   |
| Type               | Property Card                   |
| Amenities          | Property Card                   |
|                    |                                  |
+--------------------+----------------------------------+
```

Map mode:

```text
+------------------------+-----------------------------+
|                        |                             |
| Property Results       |             MAP             |
|                        |                             |
| Property Card          |       ●       ●             |
| Property Card          |   ●             ●           |
| Property Card          |          ●                  |
|                        |                             |
+------------------------+-----------------------------+
```

---

# 10. Property Card Specification

Every property card should support:

```text
Primary Image
Favorite
Listing Type
Property Type
Property Title
Location
Price
Bedrooms
Bathrooms
Area
Agent
Featured / Verified Badge
```

Example:

```text
+--------------------------------+
|                                |
|         PROPERTY IMAGE         |
|                                |
| SALE                     ♡     |
+--------------------------------+
| Modern 2 Bedroom Apartment     |
| Al Khuwair, Muscat             |
|                                |
| OMR 75,000                     |
|                                |
| 2 Beds | 2 Baths | 120 sqm     |
|                                |
| Agent Name                     |
+--------------------------------+
```

---

# 11. Property Detail Page

Recommended order:

```text
Breadcrumb
    ↓
Image Gallery
    ↓
Property Title
Price
Location
    ↓
Quick Facts
    ↓
Description
    ↓
Amenities
    ↓
Property Details
    ↓
Floor Plan
    ↓
Video / Virtual Tour
    ↓
Map
    ↓
Assigned Agent
    ↓
Similar Properties
    ↓
Enquiry Form
```

Primary actions:

```text
Call
WhatsApp
Email
Enquire
Schedule Viewing
Favorite
Share
Report
```

---

# 12. Public Page Architecture

Recommended Next.js routes:

```text
/
├── buy/
├── rent/
│
├── properties/
│   ├── page.tsx
│   ├── search/
│   └── [slug]/
│
├── projects/
│   ├── page.tsx
│   └── [slug]/
│
├── developers/
│   ├── page.tsx
│   └── [slug]/
│
├── agents/
│   ├── page.tsx
│   └── [slug]/
│
├── locations/
│   └── [slug]/
│
├── blog/
│   ├── page.tsx
│   └── [slug]/
│
├── about/
├── contact/
├── faq/
│
├── login/
├── register/
│
├── favorites/
├── saved-searches/
│
└── dashboard/
    ├── properties/
    ├── enquiries/
    ├── viewing-requests/
    ├── analytics/
    └── settings/
```

---

# 13. Payload Collections

The implementation should use the following collections.

## Core

```text
Users
Properties
PropertyTypes
Amenities
Countries
Governorates
Cities
Areas
Neighborhoods
Agents
Developers
Projects
ProjectUnits
Media
```

## Customer / Lead

```text
Favorites
SavedSearches
Enquiries
EnquiryNotes
EnquiryAssignments
ViewingRequests
Notifications
```

## Property History

```text
PropertyStatusHistory
PropertyPriceHistory
PropertyEvents
PropertyReports
```

## CMS

```text
Pages
Posts
Categories
FAQs
Testimonials
Redirects
```

## System

```text
AuditLogs
```

Payload Globals:

```text
SiteSettings
SEOSettings
```

---

# 14. Payload Collection Specification — Next Step

Before coding, create a detailed specification for every collection.

Each collection should define:

```text
Collection Name
Purpose

Fields
    ├── Name
    ├── Type
    ├── Required
    ├── Default
    └── Validation

Relationships

Access Control

Hooks

Admin UI

Indexes

Localization

Upload Configuration
```

Example:

```text
Properties

Fields:
- title
- title_ar
- slug
- reference_number
- property_type
- listing_purpose
- listing_status
- price
- currency
- bedrooms
- bathrooms
- area
- location
- agent
- developer
- project
- amenities
- media
```

This should be the next technical specification document.

---

# 15. Database

The database structure has already been defined.

Core relationships:

```text
User
 ├── Agent
 ├── Favorites
 ├── Saved Searches
 ├── Enquiries
 └── Viewing Requests

Agent
 ├── Properties
 ├── Enquiries
 └── Viewing Requests

Property
 ├── Property Type
 ├── Location
 ├── Agent
 ├── Developer
 ├── Project
 ├── Amenities
 ├── Media
 ├── Enquiries
 ├── Favorites
 ├── Viewing Requests
 ├── Price History
 ├── Status History
 ├── Events
 └── Reports
```

---

# 16. Map Architecture

Use a provider abstraction.

```text
MapService
   |
   +-- Google Maps
   |
   +-- Mapbox
   |
   +-- OpenStreetMap
```

The database should store:

```text
latitude
longitude
location_point
```

PostGIS should provide:

- Radius search
- Nearby properties
- Distance calculations
- Geographic filtering

---

# 17. Search Architecture

## MVP

Use:

```text
Next.js
   ↓
Payload
   ↓
PostgreSQL
   +
PostGIS
```

Use PostgreSQL indexes for:

- Property type
- Location
- Price
- Bedrooms
- Status
- Purpose
- Published date

## Future

If search volume becomes large:

```text
PostgreSQL
    ↓
Search Index
    ↓
Meilisearch / Typesense
```

Do not introduce a dedicated search engine until the application needs it.

---

# 18. Media Architecture

Do not store large property media files directly on the application server.

Recommended:

```text
Payload
   ↓
S3 / Cloudflare R2
   ↓
CDN
   ↓
Visitor
```

Media processing:

```text
Original
   |
   +-- Large
   +-- Medium
   +-- Small
   +-- Thumbnail
```

Recommended image formats:

```text
AVIF
WebP
JPEG fallback where required
```

---

# 19. SEO Architecture

SEO should be considered during development, not after launch.

## SEO entities

```text
Properties
Locations
Projects
Developers
Agents
Blog Posts
Pages
```

## Property URL

```text
/properties/modern-2-bedroom-apartment-al-khuwair
```

## Location URLs

```text
/properties/for-sale/muscat
/properties/for-rent/muscat
/properties/for-sale/al-khuwair
```

## Property type URLs

```text
/villas-for-sale/muscat
/apartments-for-rent/muscat
/offices-for-rent/muscat
```

---

# 20. SEO Features

Implement:

```text
Meta title
Meta description
Canonical URL
Open Graph
Twitter/X metadata
JSON-LD
Breadcrumbs
XML Sitemap
Robots.txt
301 redirects
Localized metadata
```

Structured data should be generated only when it accurately represents the page content.

---

# 21. Internationalization

Recommended initial languages:

```text
English
Arabic
```

Localized fields:

```text
title
title_ar

description
description_ar

name
name_ar
```

URL strategy:

```text
/en/...
/ar/...
```

Arabic RTL layout must be considered from the beginning.

---

# 22. Design System

Before frontend development, define:

## Colors

```text
Primary
Secondary
Accent
Background
Surface
Text
Muted Text
Border
Success
Warning
Error
```

## Typography

Recommended candidates:

```text
Inter
Poppins
Montserrat
```

Arabic font should be selected separately if necessary.

## Core Components

```text
Button
Input
Select
Textarea
Checkbox
Radio
Switch
Modal
Drawer
Dropdown
Tabs
Badge
Card
Property Card
Agent Card
Project Card
Gallery
Map
Search Bar
Filter Panel
Pagination
Table
Toast
Dialog
```

---

# 23. Agent Dashboard

Recommended:

```text
Dashboard
│
├── Overview
│
├── Properties
│   ├── Assigned
│   ├── Draft
│   ├── Published
│   └── Expired
│
├── Leads
│   ├── New
│   ├── Contacted
│   ├── Qualified
│   ├── Viewing
│   └── Converted
│
├── Viewing Requests
│
├── Analytics
│
└── Profile
```

---

# 24. Admin Dashboard

```text
Dashboard
│
├── Properties
│   ├── All
│   ├── Pending
│   ├── Published
│   ├── Reserved
│   ├── Sold
│   └── Expired
│
├── Leads
│
├── Viewing Requests
│
├── Agents
│
├── Customers
│
├── Developers
│
├── Projects
│
├── Locations
│
├── Amenities
│
├── Media
│
├── Website
│   ├── Pages
│   ├── Blog
│   ├── FAQs
│   └── Testimonials
│
├── SEO
├── Analytics
├── Reports
└── Settings
```

---

# 25. Customer Account

```text
Dashboard
│
├── Profile
├── Favorites
├── Saved Searches
├── Enquiries
├── Viewing Requests
└── Notifications
```

---

# 26. Notifications

At minimum:

## Customer

```text
Saved search match
Viewing confirmation
Viewing reschedule
Property status change
Price change
```

## Agent

```text
New enquiry
New viewing request
Lead reassigned
Property approved
Property rejected
Property expiring
```

## Admin

```text
New property submitted
New lead
Reported property
Viewing request
System alerts
```

---

# 27. Communication Integrations

## Email

Use an email provider for:

```text
Lead notifications
Account verification
Password reset
Viewing confirmation
Saved search alerts
```

## WhatsApp

Optional initial integration:

```text
Property Page
    ↓
WhatsApp Button
    ↓
Pre-filled message
    ↓
Company / Assigned Agent
```

Advanced:

```text
WhatsApp Business API
    ↓
Lead creation
    ↓
Agent assignment
```

---

# 28. Analytics

Track:

```text
Property Views
Favorites
Shares
Phone Clicks
WhatsApp Clicks
Email Clicks
Enquiries
Viewing Requests
Searches
Filter Usage
Agent Page Views
Project Views
```

Lead source:

```text
Google
Facebook
Instagram
WhatsApp
Direct
Campaign
QR Code
```

Capture:

```text
utm_source
utm_medium
utm_campaign
utm_content
```

---

# 29. Performance

The application should prioritize:

```text
Fast LCP
Low CLS
Low JavaScript payload
Optimized images
Server rendering
Caching
CDN
Pagination
Database indexes
```

Next.js should use:

```text
Server Components
ISR
Cache
Revalidation
Image Optimization
```

Use client components only where interaction requires them.

---

# 30. Caching Strategy

Cache:

```text
Property detail pages
Location pages
Project pages
Developer pages
Agent pages
Blog pages
CMS pages
```

Avoid aggressive caching for:

```text
Customer dashboard
Agent dashboard
Enquiries
Lead status
Payments if added later
Private account information
```

After Payload updates:

```text
Payload Hook
    ↓
Revalidate Next.js page
    ↓
Fresh content
```

---

# 31. Security

Required:

```text
HTTPS
Secure cookies
Password hashing
RBAC
Access control
Rate limiting
Input validation
File validation
Upload limits
API authentication
Audit logging
Admin 2FA
Private document storage
Webhook validation
```

Never expose private documents through public storage URLs.

---

# 32. Development Environment

Recommended:

```text
Git
GitHub / GitLab
Node.js
pnpm
Next.js
Payload CMS
PostgreSQL
PostGIS
Docker
```

Development environments:

```text
Development
     ↓
Staging
     ↓
Production
```

Keep databases and secrets separate between environments.

---

# 33. Environment Variables

Example:

```env
DATABASE_URI=

PAYLOAD_SECRET=

NEXT_PUBLIC_SERVER_URL=

S3_BUCKET=
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_ENDPOINT=

MAP_PROVIDER=
MAP_API_KEY=

SMTP_HOST=
SMTP_USER=
SMTP_PASSWORD=

WHATSAPP_API_KEY=

SEARCH_URL=
SEARCH_API_KEY=
```

Never commit secrets to Git.

Use:

```text
.env.local
```

for local development and a secure environment-variable manager for production.

---

# 34. Production Infrastructure

Recommended initial architecture:

```text
                    Cloudflare
                         |
                         v
                    Next.js
                         |
                         v
                   Payload CMS
                         |
              +----------+----------+
              |                     |
              v                     v
        PostgreSQL              S3 / R2
        + PostGIS                Media
              |
              v
        Optional Search
```

Recommended:

```text
CDN
Managed PostgreSQL
Object Storage
Automated Backups
Monitoring
Error Tracking
CI/CD
```

---

# 35. Backup Strategy

Database:

```text
Daily full backup
Point-in-time recovery where available
Defined retention policy
```

Media:

```text
Object storage versioning
Optional replication
```

Backups must be tested through actual restoration.

---

# 36. Monitoring

Monitor:

```text
CPU
Memory
Disk
Database
API latency
Error rate
Search latency
Background jobs
Email failures
Authentication failures
Media processing
```

Use an error tracking system such as Sentry or equivalent.

---

# 37. Testing Strategy

## Unit Tests

Test:

```text
Permissions
Validation
Property status
Lead status
Lead assignment
Search filters
Business rules
```

## Integration Tests

Test:

```text
Payload API
Database
Authentication
Media
Search
Notifications
```

## E2E Tests

Critical flow:

```text
Customer registration
      ↓
Property search
      ↓
Property details
      ↓
Favorite
      ↓
Enquiry
      ↓
Admin receives lead
      ↓
Agent assigned
      ↓
Agent contacts customer
      ↓
Viewing requested
      ↓
Viewing confirmed
```

Agent flow:

```text
Agent login
      ↓
Create property
      ↓
Upload media
      ↓
Submit
      ↓
Admin approval
      ↓
Published
```

---

# 38. Sample Data

Before frontend development, prepare realistic seed data.

Minimum:

```text
10 Properties
5 Agents
10 Locations
10 Amenities
2 Developers
2 Projects
20 Project Units
5 Blog Posts
5 FAQs
5 Testimonials
```

This makes it possible to test:

```text
Search
Filters
Property Cards
Property Details
Map
Agent Pages
Project Pages
SEO
Pagination
```

---

# 39. Development Phases

## Phase 1 — Project Foundation

```text
Next.js
Payload
PostgreSQL
PostGIS
Authentication
RBAC
Git
Environment configuration
```

## Phase 2 — Core CMS

```text
Users
Agents
Locations
Property Types
Amenities
Media
Properties
```

## Phase 3 — Property Website

```text
Homepage
Property Listing
Search
Filters
Property Details
Agent Pages
Location Pages
Project Pages
```

## Phase 4 — Lead Management

```text
Enquiries
Lead Assignment
Lead Notes
Viewing Requests
Notifications
WhatsApp
```

## Phase 5 — Customer Features

```text
Favorites
Saved Searches
Customer Account
Notifications
```

## Phase 6 — SEO & Content

```text
Blog
Pages
FAQs
Testimonials
SEO
Sitemap
Redirects
Structured Data
Arabic
```

## Phase 7 — Analytics

```text
Property Views
Lead Analytics
Agent Analytics
Search Analytics
Source Tracking
```

## Phase 8 — Advanced

```text
Dedicated Search Engine
AI Search
AI Description Generator
Recommendations
CRM Integration
Mobile App
```

---

# 40. What Should Not Be Built Initially

Avoid:

```text
Microservices
Kubernetes
Kafka
Elasticsearch
Multiple databases
Multi-tenancy
Agency marketplace
Agency subscriptions
White-label system
Complex billing
Native mobile application
```

Start with a modular monolith.

---

# 41. Recommended Project Structure

```text
real-estate-platform/
│
├── src/
│   ├── app/
│   │   ├── (frontend)/
│   │   ├── (dashboard)/
│   │   └── api/
│   │
│   ├── collections/
│   │   ├── Users.ts
│   │   ├── Properties.ts
│   │   ├── PropertyTypes.ts
│   │   ├── Amenities.ts
│   │   ├── Locations.ts
│   │   ├── Agents.ts
│   │   ├── Developers.ts
│   │   ├── Projects.ts
│   │   ├── ProjectUnits.ts
│   │   ├── Enquiries.ts
│   │   ├── EnquiryNotes.ts
│   │   ├── EnquiryAssignments.ts
│   │   ├── ViewingRequests.ts
│   │   ├── Favorites.ts
│   │   ├── SavedSearches.ts
│   │   ├── Notifications.ts
│   │   └── Media.ts
│   │
│   ├── globals/
│   │   ├── SiteSettings.ts
│   │   └── SEOSettings.ts
│   │
│   ├── components/
│   ├── services/
│   ├── hooks/
│   ├── access/
│   ├── lib/
│   └── utilities/
│
├── payload.config.ts
├── package.json
├── tsconfig.json
├── next.config.ts
└── .env.local
```

---

# 42. Service Layer

Business logic should not be placed entirely inside React components.

Recommended:

```text
services/
├── property.service.ts
├── search.service.ts
├── location.service.ts
├── enquiry.service.ts
├── lead.service.ts
├── viewing.service.ts
├── notification.service.ts
├── media.service.ts
├── analytics.service.ts
└── recommendation.service.ts
```

Example:

```text
Property Page
     ↓
property.service.ts
     ↓
Payload / PostgreSQL
```

---

# 43. Payload Hooks

## Properties

### beforeValidate

```text
Generate slug
Generate reference number
Normalize data
Validate required fields
```

### beforeChange

```text
Permission checks
Business rules
Status validation
```

### afterChange

```text
Search indexing
Next.js revalidation
Notifications
Price history
Status history
Analytics updates
```

### afterDelete

```text
Search removal
Cache invalidation
Relationship cleanup
```

---

# 44. Recommended API Specification — Next Document

Create a separate `api-specification.md`.

It should define:

```text
GET    /api/properties
GET    /api/properties/:slug
GET    /api/properties/search
GET    /api/properties/nearby

POST   /api/properties/:id/enquiry
POST   /api/properties/:id/viewing
POST   /api/properties/:id/favorite
DELETE /api/properties/:id/favorite

GET    /api/agents/:id/properties

GET    /api/search/suggestions

GET    /api/enquiries
PATCH  /api/enquiries/:id
POST   /api/enquiries/:id/assign
POST   /api/enquiries/:id/notes
```

Every endpoint should define:

```text
Authentication
Request
Response
Validation
Errors
Permissions
Rate Limits
```

---

# 45. Recommended Documents Before Coding

The project should ultimately have these technical documents:

```text
01-project-overview.md
02-functional-specification.md
03-database-structure.md
04-payload-collections-spec.md
05-api-specification.md
06-user-permissions.md
07-property-search-spec.md
08-lead-management-spec.md
09-frontend-page-spec.md
10-ui-design-system.md
11-seo-specification.md
12-notification-specification.md
13-deployment-architecture.md
14-testing-strategy.md
15-development-roadmap.md
```

Already available:

```text
Functional Specification
Database Structure
Project Architecture
```

Next priority:

```text
Payload Collections Specification
```

---

# 46. Final Pre-Development Checklist

Before writing production code:

```text
[ ] MVP scope finalized
[ ] User roles finalized
[ ] Permissions finalized
[ ] Property workflow finalized
[ ] Lead workflow finalized
[ ] Database structure finalized
[ ] Payload collections defined
[ ] API structure defined
[ ] Public page structure defined
[ ] Admin dashboard defined
[ ] Agent dashboard defined
[ ] Customer dashboard defined
[ ] Search UX defined
[ ] Map provider selected
[ ] Media storage selected
[ ] Email provider selected
[ ] WhatsApp strategy selected
[ ] SEO strategy defined
[ ] Arabic/English strategy defined
[ ] Design system defined
[ ] Sample data prepared
[ ] Git repository created
[ ] Development environment configured
[ ] Staging environment planned
[ ] Production architecture planned
[ ] Backup strategy defined
[ ] Monitoring planned
[ ] Testing strategy defined
```

---

# 47. Recommended Immediate Next Step

The project is now ready for the next technical stage.

The correct order is:

```text
Functional Specification
        ↓
Database Structure
        ↓
Payload Collection Specification
        ↓
Permissions
        ↓
API Specification
        ↓
Frontend Page Specification
        ↓
UI Design
        ↓
Project Setup
        ↓
Payload Implementation
        ↓
Next.js Implementation
        ↓
Testing
        ↓
Deployment
```

The **next file to create should be `payload-collections-spec.md`**.

It should contain the exact Payload configuration for every collection, including:

```text
Collection
Fields
Field types
Relationships
Required fields
Validation
Access functions
Hooks
Admin UI
Localization
Upload configuration
Indexes
```

Once that document is completed, the project can move directly into actual Payload + Next.js implementation.

---

## 02-requirements.md

# Real Estate Listing Portal — Project Startup Checklist & Pre-Development Plan

**Project Type:** Single-company real estate listing portal  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Status:** Pre-development planning

---

# 1. Current Project Documents

The project already has:

```text
1. Functional Specification
2. Module Architecture
3. Database Structure
```

The next objective is to convert these specifications into an implementation-ready project.

---

# 2. Recommended MVP Scope

Do not build every planned feature in the first release.

## Public Website

```text
Homepage
Property Search
Property Listing
Property Details
Buy
Rent
Location Pages
Agent Profiles
Developer Profiles
Project Pages
Blog
Contact
FAQ
About
Arabic / English
SEO
```

## Customer

```text
Registration
Login
Profile
Favorites
Saved Searches
Property Enquiries
Viewing Requests
Notifications
```

## Agent

```text
Login
Dashboard
Assigned Properties
Create Property
Edit Property
Upload Media
Property Status
Enquiries
Lead Follow-up
Viewing Requests
Basic Analytics
Profile
```

## Admin

```text
Dashboard
Properties
Property Approval
Agents
Customers
Developers
Projects
Project Units
Locations
Amenities
Enquiries / Leads
Viewing Requests
Media
Pages
Blog
SEO
Analytics
Reports
Settings
Audit Logs
```

---

# 3. Final User Roles

The system uses four primary roles.

```text
SUPER ADMIN
    |
    +-- Full system access
    |
ADMIN
    |
    +-- Operational management
    |
AGENT
    |
    +-- Assigned properties
    +-- Leads
    +-- Viewings
    |
CUSTOMER
    |
    +-- Search
    +-- Favorites
    +-- Saved Searches
    +-- Enquiries
    +-- Viewings
```

---

# 4. User Permission Matrix

Before implementation, finalize the exact permissions.

| Module | Super Admin | Admin | Agent | Customer |
|---|---:|---:|---:|---:|
| Users | Full | Limited | Own profile | Own profile |
| Properties | Full | Full | Assigned/Create | Read |
| Property Approval | Yes | Yes | No | No |
| Property Status | Full | Full | Limited | No |
| Agents | Full | Full | Read | Read |
| Customers | Full | Full | Assigned leads | Own data |
| Developers | Full | Full | Read | Read |
| Projects | Full | Full | Read | Read |
| Locations | Full | Full | Read | Read |
| Amenities | Full | Full | Read | Read |
| Enquiries | Full | Full | Assigned | Own |
| Lead Assignment | Yes | Yes | No | No |
| Viewing Requests | Full | Full | Assigned | Own |
| Media | Full | Full | Own/assigned | Own uploads if required |
| Pages | Full | Full | No | No |
| Blog | Full | Full | No/optional | Read |
| SEO | Full | Full | No | No |
| Analytics | Full | Full | Own | No |
| Settings | Full | Limited | Own profile | Own profile |
| Audit Logs | Full | Limited | No | No |

These permissions should be implemented using Payload access functions.

---

# 5. Property Approval Workflow

Recommended workflow:

```text
Agent
  |
  v
Draft
  |
  v
Submit for Review
  |
  v
Pending Review
  |
  +------------------+
  |                  |
  v                  v
Approved           Rejected
  |                  |
  v                  |
Published <----------+
```

After publishing:

```text
Published
    |
    +---- Paused
    |
    +---- Reserved
    |
    +---- Sold
    |
    +---- Rented
    |
    +---- Expired
```

Rejected properties should contain a rejection reason.

---

# 6. Lead Workflow

The lead management workflow should be finalized before development.

```text
NEW
 |
 v
CONTACTED
 |
 v
QUALIFIED
 |
 v
VIEWING SCHEDULED
 |
 v
NEGOTIATION
 |
 v
CONVERTED
```

Alternative outcomes:

```text
NEW
 ├── SPAM
 └── CLOSED

CONTACTED
 └── CLOSED

QUALIFIED
 └── CLOSED
```

Each status change should be logged.

---

# 7. Lead Assignment

Because this is a single-company portal:

```text
Customer
   |
   v
Enquiry
   |
   v
Admin / Automatic Assignment
   |
   v
Company Agent
```

Administrators should be able to:

- Assign lead
- Reassign lead
- View assignment history
- Add internal notes
- Change lead priority
- Change lead status

Assignment history:

```text
Lead #1001

Agent A
  ↓
Agent B
  ↓
Agent C
```

---

# 8. Property Search UX

The property search is one of the most important parts of the application.

## Primary Search

```text
Buy | Rent

Location

Property Type

Price Range

Bedrooms
```

## Advanced Filters

```text
Bathrooms
Built-up Area
Plot Area
Furnished
Amenities
Developer
Project
Agent
Property Status
Verified
Featured
```

## Sorting

```text
Relevance
Newest
Price: Low → High
Price: High → Low
Area: Low → High
Area: High → Low
Most Viewed
```

---

# 9. Search Results UX

Recommended desktop layout:

```text
+-------------------------------------------------------+
| Search Bar                                            |
+-------------------------------------------------------+
| Filters            | Results                          |
|                    |                                  |
| Buy / Rent         | 24 Properties                    |
| Location           |                                  |
| Price              | Property Card                   |
| Bedrooms           | Property Card                   |
| Type               | Property Card                   |
| Amenities          | Property Card                   |
|                    |                                  |
+--------------------+----------------------------------+
```

Map mode:

```text
+------------------------+-----------------------------+
|                        |                             |
| Property Results       |             MAP             |
|                        |                             |
| Property Card          |       ●       ●             |
| Property Card          |   ●             ●           |
| Property Card          |          ●                  |
|                        |                             |
+------------------------+-----------------------------+
```

---

# 10. Property Card Specification

Every property card should support:

```text
Primary Image
Favorite
Listing Type
Property Type
Property Title
Location
Price
Bedrooms
Bathrooms
Area
Agent
Featured / Verified Badge
```

Example:

```text
+--------------------------------+
|                                |
|         PROPERTY IMAGE         |
|                                |
| SALE                     ♡     |
+--------------------------------+
| Modern 2 Bedroom Apartment     |
| Al Khuwair, Muscat             |
|                                |
| OMR 75,000                     |
|                                |
| 2 Beds | 2 Baths | 120 sqm     |
|                                |
| Agent Name                     |
+--------------------------------+
```

---

# 11. Property Detail Page

Recommended order:

```text
Breadcrumb
    ↓
Image Gallery
    ↓
Property Title
Price
Location
    ↓
Quick Facts
    ↓
Description
    ↓
Amenities
    ↓
Property Details
    ↓
Floor Plan
    ↓
Video / Virtual Tour
    ↓
Map
    ↓
Assigned Agent
    ↓
Similar Properties
    ↓
Enquiry Form
```

Primary actions:

```text
Call
WhatsApp
Email
Enquire
Schedule Viewing
Favorite
Share
Report
```

---

# 12. Public Page Architecture

Recommended Next.js routes:

```text
/
├── buy/
├── rent/
│
├── properties/
│   ├── page.tsx
│   ├── search/
│   └── [slug]/
│
├── projects/
│   ├── page.tsx
│   └── [slug]/
│
├── developers/
│   ├── page.tsx
│   └── [slug]/
│
├── agents/
│   ├── page.tsx
│   └── [slug]/
│
├── locations/
│   └── [slug]/
│
├── blog/
│   ├── page.tsx
│   └── [slug]/
│
├── about/
├── contact/
├── faq/
│
├── login/
├── register/
│
├── favorites/
├── saved-searches/
│
└── dashboard/
    ├── properties/
    ├── enquiries/
    ├── viewing-requests/
    ├── analytics/
    └── settings/
```

---

# 13. Payload Collections

The implementation should use the following collections.

## Core

```text
Users
Properties
PropertyTypes
Amenities
Countries
Governorates
Cities
Areas
Neighborhoods
Agents
Developers
Projects
ProjectUnits
Media
```

## Customer / Lead

```text
Favorites
SavedSearches
Enquiries
EnquiryNotes
EnquiryAssignments
ViewingRequests
Notifications
```

## Property History

```text
PropertyStatusHistory
PropertyPriceHistory
PropertyEvents
PropertyReports
```

## CMS

```text
Pages
Posts
Categories
FAQs
Testimonials
Redirects
```

## System

```text
AuditLogs
```

Payload Globals:

```text
SiteSettings
SEOSettings
```

---

# 14. Payload Collection Specification — Next Step

Before coding, create a detailed specification for every collection.

Each collection should define:

```text
Collection Name
Purpose

Fields
    ├── Name
    ├── Type
    ├── Required
    ├── Default
    └── Validation

Relationships

Access Control

Hooks

Admin UI

Indexes

Localization

Upload Configuration
```

Example:

```text
Properties

Fields:
- title
- title_ar
- slug
- reference_number
- property_type
- listing_purpose
- listing_status
- price
- currency
- bedrooms
- bathrooms
- area
- location
- agent
- developer
- project
- amenities
- media
```

This should be the next technical specification document.

---

# 15. Database

The database structure has already been defined.

Core relationships:

```text
User
 ├── Agent
 ├── Favorites
 ├── Saved Searches
 ├── Enquiries
 └── Viewing Requests

Agent
 ├── Properties
 ├── Enquiries
 └── Viewing Requests

Property
 ├── Property Type
 ├── Location
 ├── Agent
 ├── Developer
 ├── Project
 ├── Amenities
 ├── Media
 ├── Enquiries
 ├── Favorites
 ├── Viewing Requests
 ├── Price History
 ├── Status History
 ├── Events
 └── Reports
```

---

# 16. Map Architecture

Use a provider abstraction.

```text
MapService
   |
   +-- Google Maps
   |
   +-- Mapbox
   |
   +-- OpenStreetMap
```

The database should store:

```text
latitude
longitude
location_point
```

PostGIS should provide:

- Radius search
- Nearby properties
- Distance calculations
- Geographic filtering

---

# 17. Search Architecture

## MVP

Use:

```text
Next.js
   ↓
Payload
   ↓
PostgreSQL
   +
PostGIS
```

Use PostgreSQL indexes for:

- Property type
- Location
- Price
- Bedrooms
- Status
- Purpose
- Published date

## Future

If search volume becomes large:

```text
PostgreSQL
    ↓
Search Index
    ↓
Meilisearch / Typesense
```

Do not introduce a dedicated search engine until the application needs it.

---

# 18. Media Architecture

Do not store large property media files directly on the application server.

Recommended:

```text
Payload
   ↓
S3 / Cloudflare R2
   ↓
CDN
   ↓
Visitor
```

Media processing:

```text
Original
   |
   +-- Large
   +-- Medium
   +-- Small
   +-- Thumbnail
```

Recommended image formats:

```text
AVIF
WebP
JPEG fallback where required
```

---

# 19. SEO Architecture

SEO should be considered during development, not after launch.

## SEO entities

```text
Properties
Locations
Projects
Developers
Agents
Blog Posts
Pages
```

## Property URL

```text
/properties/modern-2-bedroom-apartment-al-khuwair
```

## Location URLs

```text
/properties/for-sale/muscat
/properties/for-rent/muscat
/properties/for-sale/al-khuwair
```

## Property type URLs

```text
/villas-for-sale/muscat
/apartments-for-rent/muscat
/offices-for-rent/muscat
```

---

# 20. SEO Features

Implement:

```text
Meta title
Meta description
Canonical URL
Open Graph
Twitter/X metadata
JSON-LD
Breadcrumbs
XML Sitemap
Robots.txt
301 redirects
Localized metadata
```

Structured data should be generated only when it accurately represents the page content.

---

# 21. Internationalization

Recommended initial languages:

```text
English
Arabic
```

Localized fields:

```text
title
title_ar

description
description_ar

name
name_ar
```

URL strategy:

```text
/en/...
/ar/...
```

Arabic RTL layout must be considered from the beginning.

---

# 22. Design System

Before frontend development, define:

## Colors

```text
Primary
Secondary
Accent
Background
Surface
Text
Muted Text
Border
Success
Warning
Error
```

## Typography

Recommended candidates:

```text
Inter
Poppins
Montserrat
```

Arabic font should be selected separately if necessary.

## Core Components

```text
Button
Input
Select
Textarea
Checkbox
Radio
Switch
Modal
Drawer
Dropdown
Tabs
Badge
Card
Property Card
Agent Card
Project Card
Gallery
Map
Search Bar
Filter Panel
Pagination
Table
Toast
Dialog
```

---

# 23. Agent Dashboard

Recommended:

```text
Dashboard
│
├── Overview
│
├── Properties
│   ├── Assigned
│   ├── Draft
│   ├── Published
│   └── Expired
│
├── Leads
│   ├── New
│   ├── Contacted
│   ├── Qualified
│   ├── Viewing
│   └── Converted
│
├── Viewing Requests
│
├── Analytics
│
└── Profile
```

---

# 24. Admin Dashboard

```text
Dashboard
│
├── Properties
│   ├── All
│   ├── Pending
│   ├── Published
│   ├── Reserved
│   ├── Sold
│   └── Expired
│
├── Leads
│
├── Viewing Requests
│
├── Agents
│
├── Customers
│
├── Developers
│
├── Projects
│
├── Locations
│
├── Amenities
│
├── Media
│
├── Website
│   ├── Pages
│   ├── Blog
│   ├── FAQs
│   └── Testimonials
│
├── SEO
├── Analytics
├── Reports
└── Settings
```

---

# 25. Customer Account

```text
Dashboard
│
├── Profile
├── Favorites
├── Saved Searches
├── Enquiries
├── Viewing Requests
└── Notifications
```

---

# 26. Notifications

At minimum:

## Customer

```text
Saved search match
Viewing confirmation
Viewing reschedule
Property status change
Price change
```

## Agent

```text
New enquiry
New viewing request
Lead reassigned
Property approved
Property rejected
Property expiring
```

## Admin

```text
New property submitted
New lead
Reported property
Viewing request
System alerts
```

---

# 27. Communication Integrations

## Email

Use an email provider for:

```text
Lead notifications
Account verification
Password reset
Viewing confirmation
Saved search alerts
```

## WhatsApp

Optional initial integration:

```text
Property Page
    ↓
WhatsApp Button
    ↓
Pre-filled message
    ↓
Company / Assigned Agent
```

Advanced:

```text
WhatsApp Business API
    ↓
Lead creation
    ↓
Agent assignment
```

---

# 28. Analytics

Track:

```text
Property Views
Favorites
Shares
Phone Clicks
WhatsApp Clicks
Email Clicks
Enquiries
Viewing Requests
Searches
Filter Usage
Agent Page Views
Project Views
```

Lead source:

```text
Google
Facebook
Instagram
WhatsApp
Direct
Campaign
QR Code
```

Capture:

```text
utm_source
utm_medium
utm_campaign
utm_content
```

---

# 29. Performance

The application should prioritize:

```text
Fast LCP
Low CLS
Low JavaScript payload
Optimized images
Server rendering
Caching
CDN
Pagination
Database indexes
```

Next.js should use:

```text
Server Components
ISR
Cache
Revalidation
Image Optimization
```

Use client components only where interaction requires them.

---

# 30. Caching Strategy

Cache:

```text
Property detail pages
Location pages
Project pages
Developer pages
Agent pages
Blog pages
CMS pages
```

Avoid aggressive caching for:

```text
Customer dashboard
Agent dashboard
Enquiries
Lead status
Payments if added later
Private account information
```

After Payload updates:

```text
Payload Hook
    ↓
Revalidate Next.js page
    ↓
Fresh content
```

---

# 31. Security

Required:

```text
HTTPS
Secure cookies
Password hashing
RBAC
Access control
Rate limiting
Input validation
File validation
Upload limits
API authentication
Audit logging
Admin 2FA
Private document storage
Webhook validation
```

Never expose private documents through public storage URLs.

---

# 32. Development Environment

Recommended:

```text
Git
GitHub / GitLab
Node.js
pnpm
Next.js
Payload CMS
PostgreSQL
PostGIS
Docker
```

Development environments:

```text
Development
     ↓
Staging
     ↓
Production
```

Keep databases and secrets separate between environments.

---

# 33. Environment Variables

Example:

```env
DATABASE_URI=

PAYLOAD_SECRET=

NEXT_PUBLIC_SERVER_URL=

S3_BUCKET=
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_ENDPOINT=

MAP_PROVIDER=
MAP_API_KEY=

SMTP_HOST=
SMTP_USER=
SMTP_PASSWORD=

WHATSAPP_API_KEY=

SEARCH_URL=
SEARCH_API_KEY=
```

Never commit secrets to Git.

Use:

```text
.env.local
```

for local development and a secure environment-variable manager for production.

---

# 34. Production Infrastructure

Recommended initial architecture:

```text
                    Cloudflare
                         |
                         v
                    Next.js
                         |
                         v
                   Payload CMS
                         |
              +----------+----------+
              |                     |
              v                     v
        PostgreSQL              S3 / R2
        + PostGIS                Media
              |
              v
        Optional Search
```

Recommended:

```text
CDN
Managed PostgreSQL
Object Storage
Automated Backups
Monitoring
Error Tracking
CI/CD
```

---

# 35. Backup Strategy

Database:

```text
Daily full backup
Point-in-time recovery where available
Defined retention policy
```

Media:

```text
Object storage versioning
Optional replication
```

Backups must be tested through actual restoration.

---

# 36. Monitoring

Monitor:

```text
CPU
Memory
Disk
Database
API latency
Error rate
Search latency
Background jobs
Email failures
Authentication failures
Media processing
```

Use an error tracking system such as Sentry or equivalent.

---

# 37. Testing Strategy

## Unit Tests

Test:

```text
Permissions
Validation
Property status
Lead status
Lead assignment
Search filters
Business rules
```

## Integration Tests

Test:

```text
Payload API
Database
Authentication
Media
Search
Notifications
```

## E2E Tests

Critical flow:

```text
Customer registration
      ↓
Property search
      ↓
Property details
      ↓
Favorite
      ↓
Enquiry
      ↓
Admin receives lead
      ↓
Agent assigned
      ↓
Agent contacts customer
      ↓
Viewing requested
      ↓
Viewing confirmed
```

Agent flow:

```text
Agent login
      ↓
Create property
      ↓
Upload media
      ↓
Submit
      ↓
Admin approval
      ↓
Published
```

---

# 38. Sample Data

Before frontend development, prepare realistic seed data.

Minimum:

```text
10 Properties
5 Agents
10 Locations
10 Amenities
2 Developers
2 Projects
20 Project Units
5 Blog Posts
5 FAQs
5 Testimonials
```

This makes it possible to test:

```text
Search
Filters
Property Cards
Property Details
Map
Agent Pages
Project Pages
SEO
Pagination
```

---

# 39. Development Phases

## Phase 1 — Project Foundation

```text
Next.js
Payload
PostgreSQL
PostGIS
Authentication
RBAC
Git
Environment configuration
```

## Phase 2 — Core CMS

```text
Users
Agents
Locations
Property Types
Amenities
Media
Properties
```

## Phase 3 — Property Website

```text
Homepage
Property Listing
Search
Filters
Property Details
Agent Pages
Location Pages
Project Pages
```

## Phase 4 — Lead Management

```text
Enquiries
Lead Assignment
Lead Notes
Viewing Requests
Notifications
WhatsApp
```

## Phase 5 — Customer Features

```text
Favorites
Saved Searches
Customer Account
Notifications
```

## Phase 6 — SEO & Content

```text
Blog
Pages
FAQs
Testimonials
SEO
Sitemap
Redirects
Structured Data
Arabic
```

## Phase 7 — Analytics

```text
Property Views
Lead Analytics
Agent Analytics
Search Analytics
Source Tracking
```

## Phase 8 — Advanced

```text
Dedicated Search Engine
AI Search
AI Description Generator
Recommendations
CRM Integration
Mobile App
```

---

# 40. What Should Not Be Built Initially

Avoid:

```text
Microservices
Kubernetes
Kafka
Elasticsearch
Multiple databases
Multi-tenancy
Agency marketplace
Agency subscriptions
White-label system
Complex billing
Native mobile application
```

Start with a modular monolith.

---

# 41. Recommended Project Structure

```text
real-estate-platform/
│
├── src/
│   ├── app/
│   │   ├── (frontend)/
│   │   ├── (dashboard)/
│   │   └── api/
│   │
│   ├── collections/
│   │   ├── Users.ts
│   │   ├── Properties.ts
│   │   ├── PropertyTypes.ts
│   │   ├── Amenities.ts
│   │   ├── Locations.ts
│   │   ├── Agents.ts
│   │   ├── Developers.ts
│   │   ├── Projects.ts
│   │   ├── ProjectUnits.ts
│   │   ├── Enquiries.ts
│   │   ├── EnquiryNotes.ts
│   │   ├── EnquiryAssignments.ts
│   │   ├── ViewingRequests.ts
│   │   ├── Favorites.ts
│   │   ├── SavedSearches.ts
│   │   ├── Notifications.ts
│   │   └── Media.ts
│   │
│   ├── globals/
│   │   ├── SiteSettings.ts
│   │   └── SEOSettings.ts
│   │
│   ├── components/
│   ├── services/
│   ├── hooks/
│   ├── access/
│   ├── lib/
│   └── utilities/
│
├── payload.config.ts
├── package.json
├── tsconfig.json
├── next.config.ts
└── .env.local
```

---

# 42. Service Layer

Business logic should not be placed entirely inside React components.

Recommended:

```text
services/
├── property.service.ts
├── search.service.ts
├── location.service.ts
├── enquiry.service.ts
├── lead.service.ts
├── viewing.service.ts
├── notification.service.ts
├── media.service.ts
├── analytics.service.ts
└── recommendation.service.ts
```

Example:

```text
Property Page
     ↓
property.service.ts
     ↓
Payload / PostgreSQL
```

---

# 43. Payload Hooks

## Properties

### beforeValidate

```text
Generate slug
Generate reference number
Normalize data
Validate required fields
```

### beforeChange

```text
Permission checks
Business rules
Status validation
```

### afterChange

```text
Search indexing
Next.js revalidation
Notifications
Price history
Status history
Analytics updates
```

### afterDelete

```text
Search removal
Cache invalidation
Relationship cleanup
```

---

# 44. Recommended API Specification — Next Document

Create a separate `api-specification.md`.

It should define:

```text
GET    /api/properties
GET    /api/properties/:slug
GET    /api/properties/search
GET    /api/properties/nearby

POST   /api/properties/:id/enquiry
POST   /api/properties/:id/viewing
POST   /api/properties/:id/favorite
DELETE /api/properties/:id/favorite

GET    /api/agents/:id/properties

GET    /api/search/suggestions

GET    /api/enquiries
PATCH  /api/enquiries/:id
POST   /api/enquiries/:id/assign
POST   /api/enquiries/:id/notes
```

Every endpoint should define:

```text
Authentication
Request
Response
Validation
Errors
Permissions
Rate Limits
```

---

# 45. Recommended Documents Before Coding

The project should ultimately have these technical documents:

```text
01-project-overview.md
02-functional-specification.md
03-database-structure.md
04-payload-collections-spec.md
05-api-specification.md
06-user-permissions.md
07-property-search-spec.md
08-lead-management-spec.md
09-frontend-page-spec.md
10-ui-design-system.md
11-seo-specification.md
12-notification-specification.md
13-deployment-architecture.md
14-testing-strategy.md
15-development-roadmap.md
```

Already available:

```text
Functional Specification
Database Structure
Project Architecture
```

Next priority:

```text
Payload Collections Specification
```

---

# 46. Final Pre-Development Checklist

Before writing production code:

```text
[ ] MVP scope finalized
[ ] User roles finalized
[ ] Permissions finalized
[ ] Property workflow finalized
[ ] Lead workflow finalized
[ ] Database structure finalized
[ ] Payload collections defined
[ ] API structure defined
[ ] Public page structure defined
[ ] Admin dashboard defined
[ ] Agent dashboard defined
[ ] Customer dashboard defined
[ ] Search UX defined
[ ] Map provider selected
[ ] Media storage selected
[ ] Email provider selected
[ ] WhatsApp strategy selected
[ ] SEO strategy defined
[ ] Arabic/English strategy defined
[ ] Design system defined
[ ] Sample data prepared
[ ] Git repository created
[ ] Development environment configured
[ ] Staging environment planned
[ ] Production architecture planned
[ ] Backup strategy defined
[ ] Monitoring planned
[ ] Testing strategy defined
```

---

# 47. Recommended Immediate Next Step

The project is now ready for the next technical stage.

The correct order is:

```text
Functional Specification
        ↓
Database Structure
        ↓
Payload Collection Specification
        ↓
Permissions
        ↓
API Specification
        ↓
Frontend Page Specification
        ↓
UI Design
        ↓
Project Setup
        ↓
Payload Implementation
        ↓
Next.js Implementation
        ↓
Testing
        ↓
Deployment
```

The **next file to create should be `payload-collections-spec.md`**.

It should contain the exact Payload configuration for every collection, including:

```text
Collection
Fields
Field types
Relationships
Required fields
Validation
Access functions
Hooks
Admin UI
Localization
Upload configuration
Indexes
```

Once that document is completed, the project can move directly into actual Payload + Next.js implementation.

---

## 03-architecture.md

# Real Estate Listing Portal — Property Data Model & Workflow Specification

**Project:** Single-Company Real Estate Listing Portal  
**Architecture:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 31 — Property Data Model & Workflow  
**Version:** 1.0

---

## 1. Purpose

This document defines the complete property domain model and the lifecycle of a real estate listing.

The property model must support:

```text
Sale
Rent
Residential
Commercial
Land
New projects
Resale
Featured listings
Property media
Location
Map coordinates
Amenities
Features
Agent assignment
Approval
Publication
Price history
Status history
SEO
```

The system is for a **single real estate company**.

There is no multi-agency marketplace model.

---

# 2. Property Lifecycle

Recommended lifecycle:

```text
Draft
  ↓
Pending Review
  ↓
Changes Requested ─────┐
  ↓                    │
Approved               │
  ↓                    │
Published              │
  ↓                    │
Available ─────────────┘
  ↓
Reserved
  ↓
Sold / Rented
  ↓
Archived
```

A property can also be:

```text
Paused
Expired
Rejected
```

depending on business rules.

---

# 3. Property Status

Recommended values:

```text
draft
pending_review
changes_requested
approved
published
paused
reserved
sold
rented
expired
rejected
archived
```

---

# 4. Status Definitions

## Draft

Property is being prepared.

Not publicly visible.

---

## Pending Review

Property has been submitted for internal review.

Not publicly visible.

---

## Changes Requested

Reviewer requires corrections.

Not publicly visible.

---

## Approved

Property passed review but is not necessarily live.

---

## Published

Property is publicly available.

---

## Paused

Temporarily removed from public search.

Example:

```text
Owner unavailable
Documentation pending
Temporary hold
```

---

## Reserved

Property is temporarily reserved.

Public visibility depends on company policy.

---

## Sold

Property has been sold.

Usually removed from active sale search.

---

## Rented

Rental transaction completed.

---

## Expired

Listing validity period ended.

---

## Rejected

Listing failed internal review.

---

## Archived

No longer operational.

---

# 5. Status Transition Rules

Allowed transitions should be explicit.

Example:

```text
draft → pending_review

pending_review → approved
pending_review → changes_requested
pending_review → rejected

changes_requested → pending_review

approved → published

published → paused
published → reserved
published → sold
published → rented
published → expired

paused → published
paused → archived

reserved → published
reserved → sold
reserved → rented

expired → published
expired → archived

sold → archived
rented → archived
```

Do not allow arbitrary status changes from the public frontend.

---

# 6. Property Reference Number

Every property should have a unique human-readable reference.

Example:

```text
PROP-000001
PROP-000002
PROP-000003
```

Optional business prefix:

```text
RE-000001
```

The reference must never be reused.

---

# 7. Reference Generation

Generate the reference on creation.

Recommended:

```text
Database-backed sequence
```

rather than relying on random numbers.

Example:

```text
PROP-000125
```

---

# 8. Property Title

Required:

```text
title
```

Example:

```text
3-Bedroom Sea View Villa in Al Mouj
```

For bilingual content:

```text
title.en
title.ar
```

depending on the selected Payload localization model.

---

# 9. Property Slug

Required for public properties:

```text
slug
```

Example:

```text
3-bedroom-sea-view-villa-al-mouj
```

Must be unique.

---

# 10. Slug Rules

Normalize:

```text
Lowercase
Latin characters
Numbers
Hyphens
```

Avoid:

```text
Spaces
Special characters
Duplicate hyphens
```

---

# 11. Slug Changes

If a published property slug changes:

```text
Old URL
 ↓
301 redirect
 ↓
New URL
```

Maintain redirect history.

---

# 12. Purpose

Property purpose:

```text
sale
rent
```

Future:

```text
lease
commercial_sale
commercial_rent
```

Only implement additional purposes if the business requires them.

---

# 13. Property Category

Recommended:

```text
residential
commercial
land
```

---

# 14. Property Type

Examples:

```text
Apartment
Villa
Townhouse
Penthouse
Office
Retail
Warehouse
Commercial Building
Land
Farm
Building
Hotel Apartment
```

Property types should be stored as configurable master data.

---

# 15. Property Type Model

Collection:

```text
property-types
```

Fields:

```text
name
slug
category
icon
description
enabled
sortOrder
```

Localized fields:

```text
name.en
name.ar
description.en
description.ar
```

---

# 16. Property Purpose + Type

A property type may support different purposes.

Example:

```text
Apartment
 → Sale
 → Rent
```

Business rules should define allowed combinations.

---

# 17. Pricing

Fields:

```text
price
currency
priceType
```

Currency:

```text
OMR
```

---

# 18. Price Type

For sale:

```text
total
```

For rent:

```text
monthly
yearly
weekly
daily
```

Only expose rental frequencies supported by the business.

---

# 19. Price Display

Examples:

```text
OMR 85,000
OMR 750/month
OMR 9,000/year
```

Frontend must use locale-aware formatting.

---

# 20. Original Price

Optional:

```text
originalPrice
```

Useful for:

```text
Price reduction
```

---

# 21. Price History

Collection:

```text
property-price-history
```

Fields:

```text
property
oldPrice
newPrice
currency
changedBy
reason
createdAt
```

---

# 22. Price Change Reason

Examples:

```text
Market adjustment
Owner request
Promotion
Negotiation
Correction
```

---

# 23. Property Specifications

Core:

```text
bedrooms
bathrooms
livingRooms
parkingSpaces
area
plotArea
floor
totalFloors
yearBuilt
```

Not every property type requires every field.

---

# 24. Area

Use:

```text
area
areaUnit
```

Primary:

```text
sqm
```

Optional:

```text
sqft
```

Do not store converted values independently unless required.

---

# 25. Plot Area

For villas/buildings/land:

```text
plotArea
```

This may be null for apartments.

---

# 26. Bedrooms

Integer:

```text
0+
```

Studio may be:

```text
0
```

or:

```text
studio = true
```

Choose one canonical approach.

---

# 27. Bathrooms

Can support:

```text
0.5
1
2
3
```

depending on business rules.

Use numeric type where half bathrooms are meaningful.

---

# 28. Parking

Fields:

```text
parkingSpaces
coveredParking
```

Optional future:

```text
privateParking
visitorParking
```

---

# 29. Furnishing

Enum:

```text
unfurnished
semi_furnished
fully_furnished
```

---

# 30. Property Condition

Optional:

```text
new
excellent
good
needs_renovation
under_construction
```

---

# 31. Floor

For apartments:

```text
floor
```

Possible special values:

```text
ground
basement
penthouse
```

Store these consistently rather than mixing arbitrary strings.

---

# 32. Orientation

Optional:

```text
north
south
east
west
north_east
north_west
south_east
south_west
```

---

# 33. Completion Status

For new developments:

```text
ready
under_construction
off_plan
```

---

# 34. Handover Date

Optional:

```text
handoverDate
```

Useful for:

```text
Off-plan
Under construction
```

---

# 35. Property Description

Fields:

```text
shortDescription
description
```

Recommended:

```text
shortDescription
```

for cards/SEO summaries.

```text
description
```

for the full page.

---

# 36. Property Highlights

Structured list:

```text
highlights[]
```

Examples:

```text
Sea View
Private Pool
5 Minutes from Beach
Fully Furnished
```

---

# 37. Amenities

Relationship:

```text
property → amenities
```

Examples:

```text
Swimming Pool
Gym
Security
Parking
Garden
Elevator
```

---

# 38. Features

Relationship:

```text
property → features
```

Examples:

```text
Sea View
Balcony
Maid Room
Walk-in Closet
Smart Home
```

---

# 39. Property Media

Relationship:

```text
property → property-media → media
```

Media can include:

```text
Images
Floor Plans
Videos
Documents
```

---

# 40. Primary Image

Property must have:

```text
primaryMedia
```

before publication.

Recommended validation:

```text
Published property
AND
primary image exists
```

---

# 41. Minimum Images

Recommended:

```text
3 images
```

for published properties.

This should be configurable.

---

# 42. Location

Property location should reference:

```text
location
```

rather than storing only free-text location.

---

# 43. Location Hierarchy

Example:

```text
Oman
 ↓
Muscat Governorate
 ↓
Muscat
 ↓
Al Mouj
```

---

# 44. Address

Optional fields:

```text
addressLine
buildingName
buildingNumber
unitNumber
```

Do not expose private address information if company policy requires approximate locations.

---

# 45. Coordinates

Fields:

```text
latitude
longitude
```

and/or:

```text
PostGIS geography(Point, 4326)
```

---

# 46. Coordinate Precision

Property can have:

```text
exact
approximate
hidden
```

location visibility.

---

# 47. Public Map Location

If approximate location is required:

```text
Public coordinate
```

can differ from:

```text
Internal coordinate
```

Do not overwrite the accurate internal location.

---

# 48. Location Privacy

Recommended fields:

```text
latitude
longitude
publicLatitude
publicLongitude
locationVisibility
```

Values:

```text
exact
approximate
hidden
```

---

# 49. Project Relationship

Optional:

```text
project
```

Used for:

```text
Apartment developments
Villa communities
Off-plan projects
Master-planned communities
```

---

# 50. Developer Relationship

Optional:

```text
developer
```

Used primarily for:

```text
New projects
Off-plan properties
Developer inventory
```

---

# 51. Agent Assignment

Property may have:

```text
assignedAgent
```

Relationship:

```text
properties.assignedAgent → users
```

The user must have:

```text
role = agent
```

---

# 52. Multiple Agents

MVP:

```text
One primary assigned agent
```

Future:

```text
Multiple agents
```

Only introduce multiple assignment if operational requirements justify it.

---

# 53. Internal Owner/Contact

Optional internal fields:

```text
ownerName
ownerPhone
ownerEmail
```

These must never be included in public API responses.

---

# 54. Internal Notes

Field:

```text
internalNotes
```

Visible only to authorized staff.

Never expose through public property API.

---

# 55. Listing Source

Optional:

```text
source
```

Examples:

```text
Direct
Website
Walk-in
Referral
Import
```

---

# 56. Source Details

Optional:

```text
sourceReference
```

Useful for:

```text
Import
External CRM
Internal lead source
```

---

# 57. Listing Date

Fields:

```text
listedAt
```

and:

```text
publishedAt
```

These are different concepts.

---

# 58. Expiry

Optional:

```text
expiresAt
```

When:

```text
expiresAt < now
```

the property can become:

```text
expired
```

through a scheduled job.

---

# 59. Featured Listing

Fields:

```text
isFeatured
featuredFrom
featuredUntil
```

Do not use:

```text
isFeatured = true
```

without an expiry strategy if featured listings are paid/limited.

---

# 60. New Listing

Can be derived from:

```text
publishedAt
```

rather than storing:

```text
isNew
```

Example:

```text
publishedAt within last 14 days
```

---

# 61. Verification

Optional:

```text
isVerified
verifiedAt
verifiedBy
```

Only display a verified badge if the business has a defined verification process.

---

# 62. Property SEO

Fields:

```text
seo.title
seo.description
seo.image
seo.noIndex
```

Optional:

```text
canonicalUrl
```

---

# 63. SEO Defaults

If SEO fields are empty:

```text
Generate from property data
```

Example:

```text
3 Bedroom Villa for Sale in Al Mouj | Company Name
```

---

# 64. SEO Validation

Before publishing:

```text
Title exists or can be generated
Description exists or can be generated
Primary image exists
Slug exists
```

---

# 65. Property Schema

Conceptual:

```text
Property
├── id
├── reference
├── title
├── slug
├── purpose
├── category
├── propertyType
├── price
├── currency
├── priceType
├── originalPrice
├── bedrooms
├── bathrooms
├── livingRooms
├── parkingSpaces
├── area
├── plotArea
├── floor
├── totalFloors
├── yearBuilt
├── furnishing
├── condition
├── completionStatus
├── handoverDate
├── description
├── highlights
├── location
├── coordinates
├── project
├── developer
├── assignedAgent
├── media
├── amenities
├── features
├── status
├── listedAt
├── publishedAt
├── expiresAt
├── featured
├── verification
├── seo
├── internalNotes
├── createdAt
└── updatedAt
```

---

# 66. Property Database Indexes

Recommended indexes:

```text
reference
slug
status
purpose
propertyType
price
bedrooms
bathrooms
area
location
project
developer
assignedAgent
publishedAt
expiresAt
isFeatured
```

---

# 67. Composite Indexes

Likely useful:

```text
status + purpose
status + propertyType
status + price
status + publishedAt
location + status
project + status
assignedAgent + status
```

Exact indexes should be confirmed using real query patterns.

---

# 68. Spatial Index

For PostGIS:

```text
GIST index
```

on the property geography/geometry field.

---

# 69. Property Search Query

Typical:

```text
WHERE status = 'published'
AND purpose = 'sale'
AND propertyType = 'villa'
AND price BETWEEN ...
AND bedrooms >= ...
```

plus:

```text
location
distance
```

when required.

---

# 70. Publication Validation

Before:

```text
approved → published
```

validate:

```text
Reference exists
Title exists
Slug exists
Purpose exists
Property type exists
Price valid
Location valid
Primary image exists
Required media exists
Description exists
Agent assigned where required
SEO valid
```

---

# 71. Approval Workflow

Recommended:

```text
Agent creates draft
 ↓
Agent submits
 ↓
Admin reviews
 ↓
Changes requested
       OR
Approved
 ↓
Published
```

---

# 72. Who Can Submit

Agent:

```text
Create
Edit
Submit
```

Customer:

```text
No property creation
```

Admin:

```text
Create
Edit
Approve
Publish
```

---

# 73. Who Can Publish

Recommended:

```text
Admin
Super Admin
```

Agents should not publish directly unless the company explicitly wants auto-publication.

---

# 74. Rejection

Reviewer can reject with:

```text
reason
```

Store:

```text
property-review-history
```

---

# 75. Changes Requested

Reviewer can request:

```text
Media correction
Price correction
Description correction
Location correction
Missing information
```

Property returns to:

```text
changes_requested
```

---

# 76. Review History

Collection:

```text
property-review-history
```

Fields:

```text
property
reviewer
action
reason
createdAt
```

Actions:

```text
submitted
approved
rejected
changes_requested
published
```

---

# 77. Status History

Collection:

```text
property-status-history
```

Fields:

```text
property
fromStatus
toStatus
changedBy
reason
createdAt
```

---

# 78. Assignment History

Collection:

```text
property-assignment-history
```

Fields:

```text
property
previousAgent
newAgent
changedBy
reason
createdAt
```

---

# 79. Price History

Collection:

```text
property-price-history
```

Used for:

```text
Price reduction
Price increase
Market adjustment
```

---

# 80. Public Price History

Business decision:

```text
Visible
Hidden
```

If visible, frontend can show:

```text
Price reduced
```

without necessarily exposing every historical value.

---

# 81. Property Reservation

When reserved:

```text
status = reserved
```

Optional:

```text
reservedUntil
```

---

# 82. Reservation Expiry

Scheduled job:

```text
reservedUntil < now
```

Then:

```text
reserved → published
```

unless manually resolved.

---

# 83. Sold/Rented

When transaction completes:

```text
published → sold
```

or:

```text
published → rented
```

Store:

```text
transactionCompletedAt
```

optional.

---

# 84. Sold Property Visibility

Business options:

```text
Remove from public website
```

or:

```text
Keep as historical listing
```

Recommended:

```text
No longer appears in active search
```

but may remain accessible through a non-indexed/archive policy if business value exists.

---

# 85. Property Archive

Archive when:

```text
Sold
Rented
Expired
Cancelled
```

and no further operational activity is required.

---

# 86. Property Deletion

Avoid hard deletion for important historical records.

Recommended:

```text
Archive
```

instead of:

```text
DELETE
```

---

# 87. Soft Delete

If required:

```text
deletedAt
```

But do not use soft delete as a replacement for proper lifecycle statuses.

---

# 88. Property Duplicate Prevention

Possible duplicate matching:

```text
Owner/contact
Location
Property type
Area
Price
```

Do not automatically reject duplicates without review.

Instead:

```text
Potential duplicate
```

can be flagged to admin.

---

# 89. Property Numbering

Reference number should remain stable even if:

```text
Title changes
Price changes
Agent changes
Status changes
```

---

# 90. Property Validation

Examples:

```text
price > 0
area > 0
bedrooms >= 0
bathrooms >= 0
parkingSpaces >= 0
```

---

# 91. Sale Validation

If:

```text
purpose = sale
```

require:

```text
sale price
```

---

# 92. Rental Validation

If:

```text
purpose = rent
```

require:

```text
rental price
priceType
```

---

# 93. Land Validation

For:

```text
propertyType = land
```

likely require:

```text
plotArea
location
```

Bedrooms/bathrooms can be null.

---

# 94. Apartment Validation

Likely require:

```text
area
bedrooms
bathrooms
floor
```

Exact requirements can vary.

---

# 95. Villa Validation

Likely require:

```text
area
plotArea
bedrooms
bathrooms
```

Optional:

```text
parking
garden
pool
```

---

# 96. Commercial Validation

Fields may include:

```text
businessType
floor
parking
area
```

Do not force residential-only fields.

---

# 97. Conditional Fields

The admin form should dynamically show fields based on:

```text
Category
Property type
Purpose
Completion status
```

Example:

```text
Off-plan
 → Handover date
 → Project
 → Developer
```

---

# 98. Property Search Facets

Potential facets:

```text
Purpose
Property type
Location
Project
Bedrooms
Bathrooms
Price
Area
Furnishing
Amenities
Features
```

---

# 99. Sort Options

Recommended:

```text
Newest
Price low to high
Price high to low
Area low to high
Area high to low
Featured
```

Avoid arbitrary sorting without business purpose.

---

# 100. Default Sort

Recommended:

```text
Featured first
+
Newest
```

only if featured properties are part of the business model.

Otherwise:

```text
Newest first
```

---

# 101. Property Availability

Active availability:

```text
published
```

Potentially:

```text
reserved
```

depending on product rules.

---

# 102. Search Visibility

Property should be publicly searchable only when:

```text
status = published
```

and:

```text
visibility = public
```

if a separate visibility field is implemented.

---

# 103. Property Visibility

Possible:

```text
public
private
unlisted
```

Use:

```text
unlisted
```

for properties accessible by direct URL but excluded from search, if required.

---

# 104. Unlisted Properties

Useful for:

```text
VIP clients
Direct campaigns
Private sales
Preview links
```

Must still enforce authorization if the property is truly private.

---

# 105. Preview

Admin/agent can preview:

```text
Draft property
```

using a secure preview mechanism.

Do not make draft content publicly indexable.

---

# 106. Property Cache

When property changes:

```text
Invalidate:
Property page
Search result cache
Location cache
Project cache
Sitemap
```

where applicable.

---

# 107. Property Events

Recommended domain events:

```text
property.created
property.updated
property.submitted
property.approved
property.rejected
property.published
property.paused
property.reserved
property.sold
property.rented
property.expired
property.archived
property.price_changed
property.agent_changed
```

---

# 108. Event Consumers

Events may trigger:

```text
Notifications
Cache invalidation
Search indexing
Analytics
Audit
Sitemap update
```

---

# 109. Property API

Public:

```text
GET /api/v1/properties
GET /api/v1/properties/:slug
```

Internal:

```text
POST /api/v1/properties
PATCH /api/v1/properties/:id
POST /api/v1/properties/:id/submit
POST /api/v1/properties/:id/approve
POST /api/v1/properties/:id/publish
POST /api/v1/properties/:id/pause
POST /api/v1/properties/:id/reserve
POST /api/v1/properties/:id/mark-sold
POST /api/v1/properties/:id/mark-rented
```

---

# 110. Public Property Response

Should contain:

```text
Reference
Title
Slug
Purpose
Type
Price
Specifications
Location
Public media
Amenities
Features
Project
Developer
Public agent
SEO
```

Never include:

```text
Owner contact
Internal notes
Commission
Review history
Private documents
Internal audit information
```

---

# 111. Property API Security

Use:

```text
Authentication
Authorization
Validation
Rate limiting
Pagination
Field filtering
```

---

# 112. Business Rule Location

Property rules should live in:

```text
src/services/properties/
```

Example:

```text
property.service.ts
property-workflow.service.ts
property-validation.service.ts
property-search.service.ts
property-publication.service.ts
```

---

# 113. Recommended Service Structure

```text
services/properties/
├── property.service.ts
├── property-validation.service.ts
├── property-workflow.service.ts
├── property-publication.service.ts
├── property-search.service.ts
├── property-price.service.ts
├── property-assignment.service.ts
└── property-history.service.ts
```

---

# 114. Transaction Safety

Status changes involving:

```text
Reservation
Sale
Rental
Assignment
```

should use database transactions where multiple records are updated.

---

# 115. Concurrency

Example:

```text
Two agents try to reserve same property
```

The backend must ensure:

```text
Only one succeeds.
```

Do not rely only on frontend state.

---

# 116. Property Number Uniqueness

Database constraint:

```text
UNIQUE(reference)
```

---

# 117. Slug Uniqueness

Database constraint:

```text
UNIQUE(slug)
```

for the relevant published namespace.

---

# 118. Publication Audit

Every publication should record:

```text
publishedBy
publishedAt
```

---

# 119. Verification Audit

Record:

```text
verifiedBy
verifiedAt
```

if verification is enabled.

---

# 120. Property Data Quality Score

Optional future feature:

```text
dataCompleteness
```

Example:

```text
92%
```

based on:

```text
Images
Description
Location
Specifications
Amenities
SEO
```

Useful for agent/admin dashboards.

---

# 121. Listing Quality Checklist

Before publication:

```text
[ ] Title
[ ] Description
[ ] Property type
[ ] Purpose
[ ] Price
[ ] Area
[ ] Bedrooms
[ ] Bathrooms where applicable
[ ] Location
[ ] Coordinates
[ ] Primary image
[ ] Minimum images
[ ] Amenities/features
[ ] Assigned agent
[ ] SEO
[ ] Review completed
```

---

# 122. Property Definition of Done

```text
[ ] Property collection
[ ] Property reference
[ ] Slug
[ ] Purpose
[ ] Category
[ ] Type
[ ] Pricing
[ ] Specifications
[ ] Location
[ ] PostGIS coordinates
[ ] Project
[ ] Developer
[ ] Agent
[ ] Media
[ ] Amenities
[ ] Features
[ ] Workflow
[ ] Status history
[ ] Price history
[ ] Assignment history
[ ] Review history
[ ] SEO
[ ] Validation
[ ] Search indexes
[ ] Public API
[ ] Internal API
[ ] Cache invalidation
[ ] Audit
[ ] Tests
```

---

# 123. Recommended Implementation Order

```text
1. Property types
2. Master data
3. Property collection
4. Reference generation
5. Pricing
6. Specifications
7. Locations
8. PostGIS
9. Media relationship
10. Amenities/features
11. Project/developer relationships
12. Agent assignment
13. Validation
14. Workflow
15. Status history
16. Price history
17. Review history
18. Publication
19. Public API
20. Search
21. SEO
22. Cache invalidation
23. Audit
24. Tests
```

---

# 124. Next Document

```text
32-location-and-geospatial-architecture.md
```

It should define:

```text
Oman location hierarchy
Governorates
Wilayats/cities
Areas/neighborhoods
Property coordinates
PostGIS
Radius search
Map bounding boxes
Nearby properties
Location pages
Geocoding
Map provider
Approximate locations
Location privacy
Spatial indexes
Geospatial APIs
```

---

## 04-database-schema.md

# Real Estate Listing Portal — Database Implementation Specification

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 39 — Database Implementation Specification  
**Version:** 1.0

---

## 1. Purpose

This document converts the conceptual database architecture into an implementation-level database contract.

The database is the source of truth for:

```text
Properties
Projects
Locations
Customers
Leads
Viewings
Users
Notifications
Content
Media metadata
Audit logs
```

The application uses:

```text
PostgreSQL
+
PostGIS
```

Payload CMS uses the same PostgreSQL database.

---

# 2. Database Architecture

```text
Next.js
   │
   ▼
Application Services
   │
   ▼
Payload CMS / Database Layer
   │
   ▼
PostgreSQL
   │
   └── PostGIS
```

---

# 3. Database Principles

Use:

```text
UUID primary keys
Foreign keys
Explicit constraints
Indexes
Transactions
UTC timestamps
PostGIS geography/geometry
```

Avoid:

```text
Unbounded text in indexed columns
Arbitrary JSON for core relational data
Database-level business logic that belongs in services
Hard deletion of important CRM history
```

---

# 4. Primary Key Strategy

Recommended:

```text
UUID
```

Example:

```text
id UUID PRIMARY KEY
```

Use UUIDs for:

```text
users
properties
projects
locations
leads
viewings
notifications
```

---

# 5. Public References

Human-readable references should be separate from UUIDs.

Examples:

```text
PROP-000001
LEAD-000001
VIEW-000001
```

Use unique constraints.

---

# 6. Timestamp Standard

All database timestamps should be stored as:

```text
TIMESTAMPTZ
```

Use:

```text
created_at
updated_at
```

for most entities.

---

# 7. Timezone Standard

Store:

```text
UTC
```

for timestamps.

Store IANA timezone where scheduling context matters:

```text
Asia/Muscat
```

---

# 8. Soft Delete Strategy

Do not use soft deletion for every table automatically.

Recommended:

```text
Properties → archived/status
Users → disabled
Leads → lost/closed
Viewings → cancelled
Content → draft/archived
```

Use:

```text
deleted_at
```

only where actual soft-delete behavior provides value.

---

# 9. Core Tables

Primary relational tables:

```text
users
locations
projects
properties
property_media
property_amenities
property_features
customers
leads
lead_activities
lead_follow_ups
lead_assignment_history
lead_status_history
lead_notes
viewings
agent_availability
agent_blocked_times
viewing_status_history
viewing_change_history
notifications
notification_templates
notification_preferences
saved_searches
favorites
audit_logs
```

Payload may create additional internal tables depending on configuration.

---

# 10. Users

Table:

```text
users
```

Core fields:

```text
id UUID PK
name VARCHAR(160)
email VARCHAR(255) UNIQUE
phone VARCHAR(40)
password
role VARCHAR(30)
status VARCHAR(30)
preferred_language VARCHAR(10)
timezone VARCHAR(64)
avatar_id UUID NULL
last_login_at TIMESTAMPTZ NULL
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Payload authentication fields should follow the Payload implementation.

---

# 11. User Role

Allowed:

```text
customer
agent
admin
super_admin
```

Use a database enum or validated application field.

---

# 12. User Status

Allowed:

```text
pending
active
suspended
disabled
```

---

# 13. Locations

Table:

```text
locations
```

Fields:

```text
id UUID PK
parent_id UUID NULL FK locations.id
name VARCHAR(160)
slug VARCHAR(180) UNIQUE
type VARCHAR(40)
code VARCHAR(80) NULL
latitude DECIMAL(10,7) NULL
longitude DECIMAL(10,7) NULL
center GEOGRAPHY(POINT,4326) NULL
description TEXT NULL
is_active BOOLEAN
sort_order INTEGER
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 14. Location Types

Recommended:

```text
governorate
wilayat
city
area
neighborhood
landmark
```

---

# 15. Location Hierarchy

Example:

```text
Muscat Governorate
 └── Seeb Wilayat
      └── Al Mouj
```

Use:

```text
parent_id
```

for hierarchy.

---

# 16. Location Constraints

Recommended:

```text
name NOT NULL
slug NOT NULL
type NOT NULL
is_active NOT NULL
```

---

# 17. Location Indexes

```text
INDEX locations_parent_id_idx(parent_id)
INDEX locations_type_idx(type)
INDEX locations_active_idx(is_active)
INDEX locations_center_gist_idx USING GIST(center)
```

---

# 18. Projects

Table:

```text
projects
```

Fields:

```text
id UUID PK
name VARCHAR(200)
slug VARCHAR(220) UNIQUE
reference VARCHAR(50) UNIQUE
description TEXT NULL
location_id UUID NULL FK locations.id
developer_name VARCHAR(200) NULL
status VARCHAR(40)
completion_status VARCHAR(40) NULL
latitude DECIMAL(10,7) NULL
longitude DECIMAL(10,7) NULL
center GEOGRAPHY(POINT,4326) NULL
featured BOOLEAN
published_at TIMESTAMPTZ NULL
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 19. Project Status

Recommended:

```text
draft
active
completed
archived
```

---

# 20. Properties

Table:

```text
properties
```

Core fields:

```text
id UUID PK
reference VARCHAR(50) UNIQUE
title VARCHAR(255)
slug VARCHAR(280) UNIQUE
description TEXT
short_description TEXT NULL
purpose VARCHAR(20)
category VARCHAR(40)
property_type VARCHAR(60)
status VARCHAR(30)
visibility VARCHAR(30)
price NUMERIC(15,3)
currency CHAR(3)
price_period VARCHAR(20) NULL
bedrooms SMALLINT NULL
bathrooms SMALLINT NULL
area_sqm NUMERIC(12,2) NULL
plot_area_sqm NUMERIC(12,2) NULL
furnishing VARCHAR(30) NULL
condition VARCHAR(30) NULL
completion_status VARCHAR(30) NULL
location_id UUID NULL FK locations.id
project_id UUID NULL FK projects.id
assigned_agent_id UUID NULL FK users.id
latitude DECIMAL(10,7) NULL
longitude DECIMAL(10,7) NULL
coordinates GEOGRAPHY(POINT,4326) NULL
is_featured BOOLEAN
published_at TIMESTAMPTZ NULL
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 21. Property Purpose

Allowed:

```text
sale
rent
```

---

# 22. Property Category

Allowed:

```text
residential
commercial
land
```

---

# 23. Property Type

Initial examples:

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

The final list should be configurable.

---

# 24. Property Status

Recommended:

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

# 25. Property Visibility

Recommended:

```text
public
private
```

---

# 26. Rental Price Period

Allowed:

```text
monthly
yearly
weekly
daily
```

Only use periods required by the business.

---

# 27. Property Constraints

Examples:

```text
price >= 0
area_sqm > 0 when supplied
plot_area_sqm > 0 when supplied
bedrooms >= 0
bathrooms >= 0
```

---

# 28. Property Indexes

Recommended:

```text
INDEX properties_status_idx(status)
INDEX properties_purpose_idx(purpose)
INDEX properties_type_idx(property_type)
INDEX properties_location_idx(location_id)
INDEX properties_project_idx(project_id)
INDEX properties_agent_idx(assigned_agent_id)
INDEX properties_price_idx(price)
INDEX properties_published_idx(published_at)
```

---

# 29. Composite Property Indexes

Potential:

```text
(status, purpose)
(status, property_type)
(status, location_id)
(status, published_at)
(status, price)
```

Only retain indexes validated by actual query patterns.

---

# 30. Property Spatial Index

```text
GIST(properties_coordinates_gist_idx)
```

on:

```text
coordinates
```

---

# 31. Property Search Vector

Recommended field:

```text
search_vector TSVECTOR
```

Potential content:

```text
reference
title
short_description
description
property type
location
project
features
amenities
```

---

# 32. Search Vector Index

```text
GIN(search_vector)
```

---

# 33. Property Media

Table:

```text
property_media
```

Fields:

```text
id UUID PK
property_id UUID FK
media_id UUID
type VARCHAR(30)
sort_order INTEGER
is_primary BOOLEAN
caption VARCHAR(255) NULL
created_at TIMESTAMPTZ
```

If Payload Media already owns the relationship, avoid duplicating it unnecessarily.

---

# 34. Media Types

```text
image
video
floor_plan
brochure
virtual_tour
```

---

# 35. Property Media Indexes

```text
INDEX property_media_property_idx(property_id)
INDEX property_media_sort_idx(property_id, sort_order)
```

---

# 36. Amenities

Table:

```text
amenities
```

Fields:

```text
id UUID PK
name VARCHAR(120)
slug VARCHAR(140) UNIQUE
category VARCHAR(80)
icon VARCHAR(100) NULL
is_active BOOLEAN
sort_order INTEGER
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 37. Property Amenities

Junction:

```text
property_amenities
```

Fields:

```text
property_id UUID FK
amenity_id UUID FK
PRIMARY KEY(property_id, amenity_id)
```

---

# 38. Property Features

Table:

```text
features
```

Fields:

```text
id UUID PK
name VARCHAR(120)
slug VARCHAR(140) UNIQUE
category VARCHAR(80)
is_active BOOLEAN
sort_order INTEGER
```

---

# 39. Property Features Junction

```text
property_features
```

Fields:

```text
property_id UUID FK
feature_id UUID FK
PRIMARY KEY(property_id, feature_id)
```

---

# 40. Customers

Customer data can use the authenticated user.

Recommended:

```text
users.role = customer
```

Additional customer profile table:

```text
customer_profiles
```

Fields:

```text
id UUID PK
user_id UUID UNIQUE FK users.id
preferred_contact_method VARCHAR(30)
preferred_language VARCHAR(10)
country VARCHAR(100) NULL
notes TEXT NULL
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Do not duplicate:

```text
email
password
```

from users.

---

# 41. Leads

Table:

```text
leads
```

Fields:

```text
id UUID PK
reference VARCHAR(50) UNIQUE
customer_id UUID NULL FK users.id
property_id UUID NULL FK properties.id
project_id UUID NULL FK projects.id
source_id UUID NULL
status VARCHAR(40)
priority VARCHAR(20)
assigned_agent_id UUID NULL FK users.id
score SMALLINT NULL
purpose VARCHAR(20) NULL
min_budget NUMERIC(15,3) NULL
max_budget NUMERIC(15,3) NULL
min_bedrooms SMALLINT NULL
max_bedrooms SMALLINT NULL
min_area_sqm NUMERIC(12,2) NULL
max_area_sqm NUMERIC(12,2) NULL
requirements JSONB NULL
message TEXT NULL
preferred_contact_method VARCHAR(30) NULL
next_follow_up_at TIMESTAMPTZ NULL
last_contacted_at TIMESTAMPTZ NULL
first_contacted_at TIMESTAMPTZ NULL
converted_at TIMESTAMPTZ NULL
lost_at TIMESTAMPTZ NULL
lost_reason_id UUID NULL
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 42. Lead Sources

Table:

```text
lead_sources
```

Fields:

```text
id UUID PK
name VARCHAR(100)
slug VARCHAR(120) UNIQUE
type VARCHAR(40)
is_active BOOLEAN
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 43. Lead Attribution

Optional fields:

```text
source_detail
campaign
utm_source
utm_medium
utm_campaign
utm_content
utm_term
landing_page
referrer
```

These can be columns or JSONB depending on analytics requirements.

---

# 44. Lead Status

Allowed:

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

# 45. Lead Priority

```text
low
normal
high
urgent
```

---

# 46. Lead Score Constraint

If implemented:

```text
score >= 0
AND
score <= 100
```

---

# 47. Lead Activities

Table:

```text
lead_activities
```

Fields:

```text
id UUID PK
lead_id UUID FK
type VARCHAR(40)
subject VARCHAR(255) NULL
description TEXT NULL
outcome VARCHAR(100) NULL
created_by UUID FK users.id
occurred_at TIMESTAMPTZ
duration_seconds INTEGER NULL
metadata JSONB NULL
created_at TIMESTAMPTZ
```

---

# 48. Lead Follow-ups

Table:

```text
lead_follow_ups
```

Fields:

```text
id UUID PK
lead_id UUID FK
assigned_to UUID FK users.id
type VARCHAR(40)
title VARCHAR(255)
description TEXT NULL
priority VARCHAR(20)
status VARCHAR(20)
due_at TIMESTAMPTZ
completed_at TIMESTAMPTZ NULL
created_by UUID FK users.id
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 49. Lead Assignment History

```text
lead_assignment_history
```

Fields:

```text
id UUID PK
lead_id UUID FK
previous_agent_id UUID NULL FK users.id
new_agent_id UUID NULL FK users.id
changed_by UUID FK users.id
reason TEXT NULL
created_at TIMESTAMPTZ
```

---

# 50. Lead Status History

```text
lead_status_history
```

Fields:

```text
id UUID PK
lead_id UUID FK
from_status VARCHAR(40) NULL
to_status VARCHAR(40)
changed_by UUID FK users.id
reason TEXT NULL
created_at TIMESTAMPTZ
```

---

# 51. Lead Notes

```text
lead_notes
```

Fields:

```text
id UUID PK
lead_id UUID FK
note TEXT
created_by UUID FK users.id
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 52. Lost Reasons

```text
lead_lost_reasons
```

Fields:

```text
id UUID PK
name VARCHAR(150)
slug VARCHAR(170) UNIQUE
is_active BOOLEAN
sort_order INTEGER
```

---

# 53. Viewings

Table:

```text
viewings
```

Fields:

```text
id UUID PK
reference VARCHAR(50) UNIQUE
lead_id UUID NULL FK leads.id
customer_id UUID NULL FK users.id
property_id UUID FK properties.id
agent_id UUID FK users.id
start_at TIMESTAMPTZ
end_at TIMESTAMPTZ
timezone VARCHAR(64)
status VARCHAR(40)
type VARCHAR(40)
customer_notes TEXT NULL
agent_notes TEXT NULL
internal_notes TEXT NULL
cancellation_reason TEXT NULL
reschedule_reason TEXT NULL
confirmed_at TIMESTAMPTZ NULL
cancelled_at TIMESTAMPTZ NULL
completed_at TIMESTAMPTZ NULL
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 54. Viewing Constraints

Required:

```text
end_at > start_at
```

---

# 55. Viewing Indexes

```text
INDEX viewings_agent_start_idx(agent_id, start_at)
INDEX viewings_property_start_idx(property_id, start_at)
INDEX viewings_customer_start_idx(customer_id, start_at)
INDEX viewings_lead_idx(lead_id)
INDEX viewings_status_idx(status)
```

---

# 56. Active Viewing Conflict

Only active statuses should block a slot.

Example:

```text
requested
pending_confirmation
confirmed
rescheduled
```

Cancelled/completed historical records should not block availability.

---

# 57. Agent Availability

```text
agent_availability
```

Fields:

```text
id UUID PK
agent_id UUID FK users.id
day_of_week SMALLINT
start_time TIME
end_time TIME
timezone VARCHAR(64)
enabled BOOLEAN
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Constraint:

```text
day_of_week BETWEEN 0 AND 6
end_time > start_time
```

---

# 58. Agent Blocked Times

```text
agent_blocked_times
```

Fields:

```text
id UUID PK
agent_id UUID FK users.id
start_at TIMESTAMPTZ
end_at TIMESTAMPTZ
type VARCHAR(40)
reason TEXT NULL
created_by UUID FK users.id
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Constraint:

```text
end_at > start_at
```

---

# 59. Company Holidays

```text
company_holidays
```

Fields:

```text
id UUID PK
name VARCHAR(150)
start_at TIMESTAMPTZ
end_at TIMESTAMPTZ
enabled BOOLEAN
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 60. Viewing Status History

```text
viewing_status_history
```

Fields:

```text
id UUID PK
viewing_id UUID FK
from_status VARCHAR(40) NULL
to_status VARCHAR(40)
changed_by UUID FK users.id
reason TEXT NULL
created_at TIMESTAMPTZ
```

---

# 61. Viewing Change History

```text
viewing_change_history
```

Fields:

```text
id UUID PK
viewing_id UUID FK
from_start_at TIMESTAMPTZ
from_end_at TIMESTAMPTZ
to_start_at TIMESTAMPTZ
to_end_at TIMESTAMPTZ
changed_by UUID FK users.id
reason TEXT NULL
created_at TIMESTAMPTZ
```

---

# 62. Notifications

```text
notifications
```

Fields:

```text
id UUID PK
recipient_id UUID FK users.id
channel VARCHAR(30)
type VARCHAR(80)
template_id UUID NULL
subject VARCHAR(255) NULL
body TEXT NULL
payload JSONB NULL
status VARCHAR(30)
provider VARCHAR(80) NULL
provider_message_id VARCHAR(255) NULL
scheduled_at TIMESTAMPTZ NULL
sent_at TIMESTAMPTZ NULL
delivered_at TIMESTAMPTZ NULL
failed_at TIMESTAMPTZ NULL
read_at TIMESTAMPTZ NULL
error_code VARCHAR(100) NULL
error_message TEXT NULL
attempts INTEGER DEFAULT 0
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 63. Notification Templates

```text
notification_templates
```

Fields:

```text
id UUID PK
name VARCHAR(150)
event VARCHAR(100)
channel VARCHAR(30)
language VARCHAR(10)
subject TEXT NULL
body TEXT
variables JSONB NULL
version INTEGER
enabled BOOLEAN
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

Unique:

```text
(name, channel, language, version)
```

---

# 64. Notification Preferences

```text
notification_preferences
```

Fields:

```text
id UUID PK
user_id UUID UNIQUE FK users.id
email_enabled BOOLEAN
whatsapp_enabled BOOLEAN
sms_enabled BOOLEAN
in_app_enabled BOOLEAN
property_alerts BOOLEAN
viewing_updates BOOLEAN
marketing BOOLEAN
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 65. Saved Searches

```text
saved_searches
```

Fields:

```text
id UUID PK
user_id UUID FK users.id
name VARCHAR(150)
filters JSONB
email_enabled BOOLEAN
whatsapp_enabled BOOLEAN
sms_enabled BOOLEAN
last_matched_at TIMESTAMPTZ NULL
created_at TIMESTAMPTZ
updated_at TIMESTAMPTZ
```

---

# 66. Favorites

```text
favorites
```

Fields:

```text
user_id UUID FK users.id
property_id UUID FK properties.id
created_at TIMESTAMPTZ
PRIMARY KEY(user_id, property_id)
```

---

# 67. Audit Logs

```text
audit_logs
```

Fields:

```text
id UUID PK
actor_id UUID NULL FK users.id
action VARCHAR(100)
resource_type VARCHAR(100)
resource_id UUID NULL
request_id VARCHAR(100) NULL
ip_address INET NULL
user_agent TEXT NULL
metadata JSONB NULL
created_at TIMESTAMPTZ
```

---

# 68. Audit Log Immutability

Application users must not be able to:

```text
Update audit records
Delete audit records
```

Retention/deletion should be controlled by an explicit administrative policy.

---

# 69. Search Indexes

Core:

```text
properties.search_vector → GIN
properties.coordinates → GIST
```

Additional:

```text
location center → GIST
project center → GIST
```

---

# 70. Geospatial Data Type

Recommended:

```text
GEOGRAPHY(POINT,4326)
```

for property coordinates.

Advantages:

```text
Meter-based distance calculations
Good fit for geographic queries
```

---

# 71. Coordinate Validation

Latitude:

```text
-90 to 90
```

Longitude:

```text
-180 to 180
```

Do not accept invalid coordinates.

---

# 72. Exact vs Approximate Location

Properties may have:

```text
exact coordinates
approximate coordinates
hidden coordinates
```

Store a visibility indicator:

```text
location_precision
```

Example:

```text
exact
approximate
hidden
```

---

# 73. Private Coordinates

If exact coordinates are private:

```text
Do not expose them through public API.
```

Use approximate/map-safe coordinates for public display.

---

# 74. Foreign Key Strategy

Use foreign keys for important relationships.

Examples:

```text
properties.location_id → locations.id
properties.project_id → projects.id
properties.assigned_agent_id → users.id
leads.property_id → properties.id
viewings.property_id → properties.id
```

---

# 75. Delete Behavior

Avoid cascading deletes on historical CRM records.

Recommended:

```text
User → SET NULL where historical actor may disappear
Property → restrict/archive rather than cascade CRM history
Lead → retain
Viewing → retain
Audit → retain
```

Exact FK actions should be selected per relationship.

---

# 76. Unique Constraints

Required examples:

```text
users.email
properties.reference
properties.slug
projects.reference
projects.slug
locations.slug
leads.reference
viewings.reference
```

---

# 77. Case-Insensitive Email

Email uniqueness should be case-insensitive.

Possible PostgreSQL approach:

```text
CITEXT
```

or:

```text
UNIQUE INDEX on LOWER(email)
```

Choose one consistently.

---

# 78. Slug Uniqueness

Slugs should be normalized.

Example:

```text
3-bedroom-villa-al-mouj
```

Do not allow duplicate public slugs.

---

# 79. Reference Generation

References should be generated server-side.

Do not accept:

```text
PROP-000123
```

from untrusted public requests.

---

# 80. Reference Generation Concurrency

Reference generation must be safe under concurrent requests.

Possible approaches:

```text
Database sequence
```

or:

```text
UUID + formatted public reference
```

Do not rely on:

```text
COUNT(*) + 1
```

---

# 81. JSONB Usage

Good use cases:

```text
Search filters
UTM metadata
Notification payload
External provider metadata
Flexible requirements
```

Do not put core relational data into JSONB if it needs:

```text
Foreign keys
Frequent filtering
Joins
Referential integrity
```

---

# 82. Database Transactions

Use transactions for:

```text
Lead creation with required related records
Viewing booking
Viewing rescheduling
Property publish workflow
Bulk assignment
```

---

# 83. Viewing Booking Transaction

Must atomically:

```text
Validate slot
Check conflicts
Create viewing
Create status history
Create CRM activity
```

Notifications should be queued after successful commit.

---

# 84. Property Publishing Transaction

Potential:

```text
Validate property
Validate required media
Validate location
Change status
Set published_at
Create audit event
Commit
```

---

# 85. Lead Assignment Transaction

Potential:

```text
Lock lead
Validate agent
Update assignment
Create assignment history
Create activity
Commit
Queue notification
```

---

# 86. Migration Strategy

Use versioned migrations.

Example:

```text
001_users
002_locations
003_projects
004_properties
005_property_media
006_amenities
007_features
008_customers
009_leads
010_lead_activities
011_lead_followups
012_viewings
013_availability
014_notifications
015_favorites
016_saved_searches
017_audit_logs
```

Actual migration names may differ.

---

# 87. Migration Rules

Never:

```text
Edit an already-applied production migration
```

Instead:

```text
Create a new migration
```

---

# 88. Migration Testing

Every migration must be tested against:

```text
Empty database
Existing development database
Staging database
Production-like backup
```

---

# 89. Rollback Strategy

Each risky migration needs a documented:

```text
Rollback plan
```

Do not assume every migration can safely be reversed.

---

# 90. Seed Data

Initial seed data:

```text
Roles
Property types
Property categories
Amenities
Features
Lead sources
Lead statuses
Lost reasons
Locations
Company settings
```

---

# 91. Oman Location Seed

Import validated:

```text
Governorates
Wilayats
Major cities
Relevant areas/neighborhoods
```

Do not manually duplicate location records in multiple modules.

---

# 92. Seed Idempotency

Seeds should be safe to run more than once.

Use:

```text
stable slugs/codes
```

to detect existing records.

---

# 93. Database Environment

Development:

```text
Local PostgreSQL/PostGIS
```

Staging:

```text
Dedicated PostgreSQL/PostGIS
```

Production:

```text
Managed/dedicated PostgreSQL/PostGIS
```

---

# 94. Connection Pooling

Use appropriate connection pooling.

Avoid creating excessive database connections from:

```text
Serverless functions
```

if the deployment model uses serverless infrastructure.

---

# 95. Database Backups

Production:

```text
Automated daily backup
```

Prefer:

```text
Point-in-time recovery
```

where available.

---

# 96. Backup Testing

A backup is not considered reliable until restore has been tested.

Test:

```text
Database restore
Media restore
Application compatibility
```

---

# 97. Database Monitoring

Monitor:

```text
CPU
Memory
Connections
Disk
Query latency
Locks
Deadlocks
Replication if applicable
```

---

# 98. Slow Queries

Enable appropriate PostgreSQL slow-query monitoring.

Investigate:

```text
Search
Map queries
CRM dashboards
Analytics
```

---

# 99. Index Maintenance

Monitor:

```text
Index size
Index usage
Unused indexes
Table bloat
```

Do not create indexes for every column automatically.

---

# 100. Database Security

Use:

```text
Private database network
TLS where applicable
Strong credentials
Least-privilege database user
Regular backups
Firewall rules
```

Never expose PostgreSQL directly to the public internet unless absolutely required and secured.

---

# 101. Database Users

Recommended separation:

```text
Application user
Migration/admin user
Read-only reporting user
```

where operational complexity justifies it.

---

# 102. Reporting

Heavy reporting queries should not negatively affect transactional workloads.

Future options:

```text
Read replica
Analytics database
Materialized views
ETL
```

---

# 103. Materialized Views

Potential future:

```text
property_search_summary
lead_funnel_summary
agent_performance_summary
```

Only add after measuring reporting workload.

---

# 104. Full-Text Search Maintenance

Search vector should update whenever searchable fields change.

Possible implementation:

```text
Application service
```

or:

```text
Database-generated expression
```

Choose the approach that integrates cleanly with Payload.

---

# 105. Payload Integration

Payload collections should map conceptually to:

```text
users
properties
projects
locations
amenities
features
leads
viewings
notifications
```

Payload may generate its own supporting tables for:

```text
versions
drafts
relationships
localization
jobs
```

Do not manually recreate Payload-managed internals.

---

# 106. Payload Collection IDs

Where Payload supports UUID IDs, standardize on:

```text
UUID
```

across the application.

---

# 107. Payload Hooks

Useful hooks:

```text
beforeValidate
beforeChange
afterChange
afterDelete
```

Use hooks for:

```text
Normalization
Audit events
Search indexing
Derived values
```

Do not put large business workflows inside hooks if they belong in services.

---

# 108. Business Service Boundary

Prefer:

```text
API
 ↓
Service
 ↓
Payload/database
```

rather than:

```text
API
 ↓
Huge Payload hook
```

for complex workflows.

---

# 109. Database Constraints vs Application Validation

Use database constraints for:

```text
Uniqueness
Basic numeric validity
Required relationships
Basic date relationships
```

Use application services for:

```text
Workflow
Permissions
Business rules
Notifications
Complex availability
```

---

# 110. Data Integrity

Important invariants:

```text
Published property must have required fields
Viewing end > start
Lead score 0–100
Property price >= 0
Coordinates valid
References unique
Email unique
```

---

# 111. Audit Fields

Most tables:

```text
created_at
updated_at
```

User-generated records should also track:

```text
created_by
updated_by
```

where operationally useful.

Payload may provide creator/updater tracking through its own mechanisms.

---

# 112. Status History

For important workflows maintain history:

```text
Lead
Viewing
Property
User role
```

---

# 113. Property Status History

Recommended additional table:

```text
property_status_history
```

Fields:

```text
id
property_id
from_status
to_status
changed_by
reason
created_at
```

This is recommended for auditability.

---

# 114. Price History

Recommended:

```text
property_price_history
```

Fields:

```text
id UUID PK
property_id UUID FK
old_price NUMERIC(15,3)
new_price NUMERIC(15,3)
currency CHAR(3)
changed_by UUID FK
reason TEXT NULL
created_at TIMESTAMPTZ
```

This supports:

```text
Price history
Analytics
Audit
```

---

# 115. Property Assignment History

Recommended:

```text
property_assignment_history
```

Fields:

```text
id UUID PK
property_id UUID FK
previous_agent_id UUID NULL
new_agent_id UUID NULL
changed_by UUID FK
reason TEXT NULL
created_at TIMESTAMPTZ
```

---

# 116. Database ER Overview

```text
users
 │
 ├── customer_profiles
 │
 ├── properties.assigned_agent_id
 │
 ├── leads.assigned_agent_id
 │
 ├── lead_activities.created_by
 │
 ├── viewings.agent_id
 │
 └── notifications.recipient_id

locations
 │
 ├── locations.parent_id
 ├── properties.location_id
 └── projects.location_id

projects
 │
 └── properties.project_id

properties
 │
 ├── property_media
 ├── property_amenities
 ├── property_features
 ├── leads
 ├── viewings
 ├── favorites
 └── price/status/assignment history

leads
 │
 ├── activities
 ├── follow-ups
 ├── notes
 ├── assignment history
 ├── status history
 └── viewings

viewings
 │
 ├── status history
 └── change history
```

---

# 117. Recommended Foreign Key Actions

General policy:

```text
Reference data → RESTRICT
Historical records → SET NULL where appropriate
Junction records → CASCADE
```

Example:

```text
property_amenities.property_id
→ CASCADE
```

but:

```text
lead.property_id
→ SET NULL or RESTRICT
```

depending on property lifecycle requirements.

---

# 118. Database Naming Convention

Use:

```text
snake_case
```

Examples:

```text
property_id
created_at
published_at
assigned_agent_id
```

---

# 119. Table Naming

Use:

```text
plural_snake_case
```

Examples:

```text
properties
locations
lead_activities
viewing_status_history
```

---

# 120. Enum Strategy

Small stable values can use PostgreSQL enums.

For frequently changing business values, use:

```text
reference tables
```

Example:

```text
lead_lost_reasons
```

rather than a database enum.

---

# 121. Reference Data

Use tables for:

```text
Amenities
Features
Lead sources
Lost reasons
Property types
Locations
```

This allows admin management.

---

# 122. Currency

Store:

```text
NUMERIC
+
currency
```

Do not use floating-point types for monetary values.

---

# 123. Monetary Precision

Recommended:

```text
NUMERIC(15,3)
```

because OMR uses three decimal places.

---

# 124. Area Precision

Recommended:

```text
NUMERIC(12,2)
```

for square meters.

---

# 125. Phone Storage

Store normalized phone values where possible.

Recommended:

```text
E.164
```

Example format:

```text
+968XXXXXXXX
```

Do not assume every incoming phone string is valid without normalization.

---

# 126. Email Normalization

Normalize:

```text
lowercase
trim whitespace
```

before uniqueness comparison.

---

# 127. JSONB Indexing

Only create GIN indexes on JSONB fields if actual queries require them.

Do not automatically index every JSONB column.

---

# 128. Database Performance Targets

Initial targets:

```text
Common indexed queries < 100ms
Public property search < 300ms target
Availability lookup < 300ms target
CRM list < 500ms target
```

These are engineering targets, not guarantees.

Measure under realistic data volumes.

---

# 129. Expected Initial Scale

Architecture should comfortably support:

```text
Thousands of properties
Tens of thousands of leads
Large media libraries
Multiple agents
```

without requiring OpenSearch immediately.

---

# 130. Search Engine Migration

If search requirements exceed PostgreSQL capabilities:

```text
PostgreSQL
 ↓
Search projection
 ↓
OpenSearch
```

PostgreSQL remains:

```text
Source of truth
```

---

# 131. Database Definition of Done

```text
[ ] PostgreSQL
[ ] PostGIS
[ ] UUID strategy
[ ] Users
[ ] Customer profiles
[ ] Locations
[ ] Projects
[ ] Properties
[ ] Media
[ ] Amenities
[ ] Features
[ ] Leads
[ ] Lead activities
[ ] Follow-ups
[ ] Lead history
[ ] Viewings
[ ] Availability
[ ] Blocked times
[ ] Notifications
[ ] Saved searches
[ ] Favorites
[ ] Audit logs
[ ] Search vector
[ ] Spatial indexes
[ ] Constraints
[ ] Foreign keys
[ ] Composite indexes
[ ] Migrations
[ ] Seed data
[ ] Backup strategy
[ ] Security
[ ] Monitoring
```

---

# 132. Recommended Implementation Order

```text
1. PostgreSQL/PostGIS
2. Payload database configuration
3. Users
4. Locations
5. Projects
6. Reference data
7. Properties
8. Property media
9. Amenities/features
10. Customers
11. Leads
12. Lead activities
13. Follow-ups
14. Viewings
15. Availability
16. Notifications
17. Favorites
18. Saved searches
19. Audit
20. Search indexes
21. Constraints
22. Seed data
23. Migrations
24. Backup/restore testing
25. Performance testing
```

---

# 133. Important Implementation Rule

Do not start coding database tables independently from Payload.

First establish:

```text
Payload Collection Schema
+
PostgreSQL Data Model
+
API DTO Model
```

as one consistent contract.

Avoid creating:

```text
Payload field
≠
Database field
≠
API field
```

unless there is a deliberate transformation.

---

# 134. Final Database Architecture

```text
                    ┌─────────────────┐
                    │    Next.js      │
                    └────────┬────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │ Application API │
                    └────────┬────────┘
                             │
                 ┌───────────┴───────────┐
                 ▼                       ▼
          ┌─────────────┐        ┌─────────────┐
          │ Payload CMS │        │   Services  │
          └──────┬──────┘        └──────┬──────┘
                 └───────────┬──────────┘
                             ▼
                    ┌─────────────────┐
                    │   PostgreSQL    │
                    │    + PostGIS    │
                    └─────────────────┘
```

---

# 135. Next Document

```text
40-deployment-and-devops-specification.md
```

It should define:

```text
Development environment
Staging
Production
Docker
Next.js deployment
Payload deployment
PostgreSQL/PostGIS
Redis
Object storage
CDN
Reverse proxy
SSL
DNS
Environment variables
CI/CD
Migrations
Backups
Restore
Monitoring
Logging
Alerts
Health checks
Scaling
Disaster recovery
```

---

## 05-payload-cms.md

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

---

## 06-api-specification.md

# Real Estate Listing Portal — API Specification

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 38 — API Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the API contract between:

```text
Next.js Frontend
        │
        ▼
Application API
        │
        ├── Payload CMS
        ├── PostgreSQL
        ├── PostGIS
        ├── Redis/Queue
        └── External Providers
```

The API must provide consistent:

```text
Authentication
Authorization
Validation
Responses
Errors
Pagination
Filtering
Sorting
Rate limiting
Idempotency
Webhooks
```

---

# 2. API Design Principles

Use:

```text
REST
JSON
HTTPS
Versioning
Resource-oriented endpoints
```

Primary version:

```text
/v1
```

Example:

```text
/api/v1/properties
```

---

# 3. API Base URL

Production:

```text
https://example.com/api/v1
```

The real production domain will be configured later.

Development:

```text
http://localhost:3000/api/v1
```

---

# 4. Content Type

Requests/responses:

```text
Content-Type: application/json
```

File uploads may use:

```text
multipart/form-data
```

---

# 5. Authentication

Protected endpoints use the application's authenticated session.

Recommended browser architecture:

```text
Secure HTTP-only cookie
```

Do not expose privileged session tokens to browser JavaScript unnecessarily.

---

# 6. API Authorization

Every protected endpoint validates:

```text
Authentication
+
Role
+
Permission
+
Resource scope
```

---

# 7. Public API

Public endpoints:

```text
Properties
Search
Locations
Projects
Public pages
Public enquiries
Viewing availability
```

Only publish approved/public data.

---

# 8. Customer API

Customer endpoints:

```text
Profile
Favorites
Saved searches
Enquiries
Viewings
Notifications
```

Customer can access only their own private records.

---

# 9. Agent API

Agent endpoints:

```text
Assigned leads
Assigned properties
Viewings
Availability
Activities
Follow-ups
Notifications
```

---

# 10. Admin API

Admin endpoints:

```text
All properties
All leads
All customers
All viewings
Agents
Reports
Content
```

---

# 11. Super Admin API

Additional:

```text
Users
Roles
Permissions
System settings
Integrations
Audit logs
```

---

# 12. Standard Response

Success:

```json
{
  "success": true,
  "data": {}
}
```

---

# 13. Collection Response

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 24,
    "total": 120,
    "totalPages": 5
  }
}
```

---

# 14. Error Response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request.",
    "details": {}
  }
}
```

Do not expose:

```text
SQL errors
Stack traces
Internal paths
Secrets
Provider credentials
```

---

# 15. HTTP Status Codes

Use:

```text
200 OK
201 Created
204 No Content
400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
409 Conflict
422 Unprocessable Entity
429 Too Many Requests
500 Internal Server Error
502 Bad Gateway
503 Service Unavailable
```

---

# 16. Validation Error

Use:

```text
422
```

when request structure is valid but values are invalid.

Example:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are invalid.",
    "details": {
      "email": "Invalid email address."
    }
  }
}
```

---

# 17. Authentication Error

Use:

```text
401
```

when authentication is missing or invalid.

---

# 18. Authorization Error

Use:

```text
403
```

when the user is authenticated but lacks permission.

---

# 19. Not Found

Use:

```text
404
```

for missing resources.

For sensitive resources, consider returning 404 instead of revealing that the resource exists.

---

# 20. Conflict

Use:

```text
409
```

for:

```text
Duplicate record
Booking conflict
Slot unavailable
Idempotency conflict
```

---

# 21. Rate Limit

Use:

```text
429
```

Response may include:

```text
Retry-After
```

---

# 22. Pagination

MVP:

```text
page
limit
```

Example:

```text
?page=1&limit=24
```

---

# 23. Maximum Limit

Recommended:

```text
default = 24
maximum = 100
```

Endpoint-specific limits may be lower.

---

# 24. Cursor Pagination

For high-volume resources:

```text
cursor
```

may be introduced.

Potential candidates:

```text
Notifications
Audit logs
Activities
```

---

# 25. Sorting

Example:

```text
?sort=-createdAt
```

or explicit:

```text
?sort=newest
```

Only allow whitelisted sort fields.

---

# 26. Filtering

Example:

```text
?status=published
&purpose=sale
&propertyType=villa
```

Never allow arbitrary database field filtering.

---

# 27. API Versioning

Current:

```text
/v1
```

Future:

```text
/v2
```

Breaking changes require a new version.

---

# 28. Authentication Endpoints

```text
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
GET  /api/v1/auth/me
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
POST /api/v1/auth/verify-email
POST /api/v1/auth/change-password
POST /api/v1/auth/revoke-sessions
```

Use Payload's native auth endpoints where they already satisfy the requirement rather than duplicating them.

---

# 29. Registration

```text
POST /api/v1/auth/register
```

Request:

```json
{
  "name": "Customer Name",
  "email": "customer@example.com",
  "phone": "+968XXXXXXXX",
  "password": "secure-password"
}
```

Never log the password.

---

# 30. Login

```text
POST /api/v1/auth/login
```

Response should establish the authenticated session.

Do not return sensitive account details unnecessarily.

---

# 31. Current User

```text
GET /api/v1/auth/me
```

Response:

```json
{
  "success": true,
  "data": {
    "id": "user-id",
    "name": "Customer",
    "email": "customer@example.com",
    "role": "customer"
  }
}
```

---

# 32. Property API

Public:

```text
GET /api/v1/properties
GET /api/v1/properties/:slug
```

Admin/agent:

```text
POST /api/v1/properties
PATCH /api/v1/properties/:id
DELETE /api/v1/properties/:id
```

Workflow:

```text
POST /api/v1/properties/:id/submit
POST /api/v1/properties/:id/approve
POST /api/v1/properties/:id/publish
POST /api/v1/properties/:id/archive
```

---

# 33. Property List

```text
GET /api/v1/properties
```

Parameters:

```text
page
limit
purpose
propertyType
location
project
minPrice
maxPrice
minBedrooms
maxBedrooms
minBathrooms
minArea
maxArea
furnishing
completionStatus
sort
```

---

# 34. Property Detail

```text
GET /api/v1/properties/:slug
```

Return:

```text
Public property information
Images
Amenities
Features
Location information allowed for public display
Project
SEO data
```

Do not return internal fields.

---

# 35. Property Creation

```text
POST /api/v1/properties
```

Required authorization:

```text
Agent
Admin
Super Admin
```

Depending on business workflow.

---

# 36. Property Update

```text
PATCH /api/v1/properties/:id
```

Agent:

```text
Assigned property only
```

Admin:

```text
All
```

---

# 37. Property Publish

```text
POST /api/v1/properties/:id/publish
```

Recommended:

```text
Admin
Super Admin
```

---

# 38. Property Archive

```text
POST /api/v1/properties/:id/archive
```

Should preserve historical data.

---

# 39. Property Media

Possible:

```text
POST /api/v1/properties/:id/media
DELETE /api/v1/properties/:id/media/:mediaId
PATCH /api/v1/properties/:id/media/reorder
```

Actual implementation may use Payload's Media collection.

---

# 40. Search API

```text
GET /api/v1/properties/search
```

Parameters:

```text
q
purpose
propertyType
location
project
minPrice
maxPrice
bedrooms
bathrooms
minArea
maxArea
amenities
features
sort
page
limit
```

---

# 41. Search Response

```json
{
  "success": true,
  "data": {
    "items": [],
    "facets": {},
    "query": {}
  },
  "pagination": {
    "page": 1,
    "limit": 24,
    "total": 0,
    "totalPages": 0
  }
}
```

---

# 42. Search Suggestions

```text
GET /api/v1/search/suggestions?q=al
```

Response:

```json
{
  "success": true,
  "data": {
    "locations": [],
    "projects": [],
    "properties": []
  }
}
```

---

# 43. Map Search

```text
GET /api/v1/properties/map
```

Parameters:

```text
north
south
east
west
```

Return lightweight marker data.

---

# 44. Radius Search

```text
GET /api/v1/properties/nearby
```

Parameters:

```text
lat
lng
radius
```

Maximum radius should be enforced.

---

# 45. Location API

```text
GET /api/v1/locations
GET /api/v1/locations/:slug
GET /api/v1/locations/:id/children
```

---

# 46. Location Search

```text
GET /api/v1/locations/search?q=mus
```

Return:

```text
Governorate
Wilayat
City
Area
Neighborhood
```

where applicable.

---

# 47. Project API

```text
GET /api/v1/projects
GET /api/v1/projects/:slug
```

Admin:

```text
POST /api/v1/projects
PATCH /api/v1/projects/:id
DELETE /api/v1/projects/:id
```

---

# 48. Project Properties

```text
GET /api/v1/projects/:id/properties
```

---

# 49. Lead API

Agent/Admin:

```text
GET /api/v1/leads
GET /api/v1/leads/:id
POST /api/v1/leads
PATCH /api/v1/leads/:id
```

---

# 50. Public Enquiry

```text
POST /api/v1/enquiries
```

Request:

```json
{
  "propertyId": "property-id",
  "name": "Customer",
  "email": "customer@example.com",
  "phone": "+968XXXXXXXX",
  "message": "I am interested in this property."
}
```

The backend determines:

```text
Customer
Lead
Source
Assigned agent
```

where applicable.

---

# 51. Lead Assignment

```text
POST /api/v1/leads/:id/assign
```

Request:

```json
{
  "agentId": "agent-id"
}
```

Admin only.

---

# 52. Lead Status

```text
POST /api/v1/leads/:id/status
```

Request:

```json
{
  "status": "qualified",
  "reason": "Customer confirmed budget."
}
```

Validate allowed transitions.

---

# 53. Lead Activities

```text
GET /api/v1/leads/:id/activities
POST /api/v1/leads/:id/activities
```

Activity types:

```text
call
email
whatsapp
note
meeting
viewing
follow_up
```

---

# 54. Lead Follow-ups

```text
GET /api/v1/leads/:id/follow-ups
POST /api/v1/leads/:id/follow-ups
PATCH /api/v1/leads/:id/follow-ups/:followUpId
```

---

# 55. Lead Conversion

```text
POST /api/v1/leads/:id/convert
```

Request:

```json
{
  "type": "sale",
  "convertedAt": "2026-08-20T10:00:00Z"
}
```

---

# 56. Lead Lost

```text
POST /api/v1/leads/:id/lost
```

Request:

```json
{
  "reasonId": "reason-id",
  "notes": "Customer purchased another property."
}
```

---

# 57. Lead Reopen

```text
POST /api/v1/leads/:id/reopen
```

Only authorized staff.

---

# 58. Customer API

```text
GET /api/v1/customers/me
PATCH /api/v1/customers/me
```

Admin:

```text
GET /api/v1/customers
GET /api/v1/customers/:id
PATCH /api/v1/customers/:id
```

---

# 59. Customer Enquiries

```text
GET /api/v1/customers/me/leads
```

Return only customer-facing data.

---

# 60. Favorites API

```text
GET /api/v1/favorites
POST /api/v1/favorites
DELETE /api/v1/favorites/:propertyId
```

---

# 61. Saved Search API

```text
GET /api/v1/saved-searches
POST /api/v1/saved-searches
PATCH /api/v1/saved-searches/:id
DELETE /api/v1/saved-searches/:id
```

---

# 62. Saved Search Request

```json
{
  "name": "Muscat Villas",
  "filters": {
    "purpose": "sale",
    "propertyType": ["villa"],
    "location": "muscat",
    "maxPrice": 150000
  },
  "notifications": {
    "email": true,
    "whatsapp": false
  }
}
```

---

# 63. Viewing API

Customer/public:

```text
GET /api/v1/properties/:id/availability
POST /api/v1/viewings
```

Authenticated:

```text
GET /api/v1/viewings
GET /api/v1/viewings/:id
```

Actions:

```text
POST /api/v1/viewings/:id/confirm
POST /api/v1/viewings/:id/cancel
POST /api/v1/viewings/:id/reschedule
POST /api/v1/viewings/:id/complete
POST /api/v1/viewings/:id/no-show
```

---

# 64. Availability API

```text
GET /api/v1/properties/:id/availability?date=2026-08-20
```

Response:

```json
{
  "success": true,
  "data": {
    "date": "2026-08-20",
    "timezone": "Asia/Muscat",
    "slots": [
      {
        "start": "09:00",
        "end": "09:30"
      },
      {
        "start": "09:30",
        "end": "10:00"
      }
    ]
  }
}
```

---

# 65. Create Viewing

```text
POST /api/v1/viewings
```

Request:

```json
{
  "propertyId": "property-id",
  "startAt": "2026-08-20T09:00:00",
  "endAt": "2026-08-20T09:30:00",
  "timezone": "Asia/Muscat",
  "notes": "Morning preferred."
}
```

The backend must resolve/validate:

```text
Customer
Agent
Property
Availability
```

---

# 66. Booking Idempotency

Client should send:

```text
Idempotency-Key
```

for booking requests.

If the same request is retried:

```text
Return existing result
```

rather than creating another viewing.

---

# 67. Viewing Reschedule

```text
POST /api/v1/viewings/:id/reschedule
```

Request:

```json
{
  "startAt": "2026-08-21T10:00:00",
  "endAt": "2026-08-21T10:30:00",
  "reason": "Customer requested a different time."
}
```

---

# 68. Viewing Cancel

```text
POST /api/v1/viewings/:id/cancel
```

Request:

```json
{
  "reason": "Customer unavailable."
}
```

---

# 69. Agent Availability API

```text
GET /api/v1/agents/me/availability
POST /api/v1/agents/me/availability
PATCH /api/v1/agents/me/availability/:id
DELETE /api/v1/agents/me/availability/:id
```

Admin can manage availability for any agent.

---

# 70. Agent Blocked Time API

```text
GET /api/v1/agents/me/blocked-times
POST /api/v1/agents/me/blocked-times
PATCH /api/v1/agents/me/blocked-times/:id
DELETE /api/v1/agents/me/blocked-times/:id
```

---

# 71. Notification API

```text
GET /api/v1/notifications
POST /api/v1/notifications/:id/read
POST /api/v1/notifications/read-all
```

---

# 72. Notification Preferences

```text
GET /api/v1/notification-preferences
PATCH /api/v1/notification-preferences
```

---

# 73. Media API

If custom upload handling is needed:

```text
POST /api/v1/media
DELETE /api/v1/media/:id
```

Otherwise use Payload's Media API.

---

# 74. User API

Admin:

```text
GET /api/v1/users
GET /api/v1/users/:id
POST /api/v1/users
PATCH /api/v1/users/:id
POST /api/v1/users/:id/suspend
POST /api/v1/users/:id/disable
POST /api/v1/users/:id/role
```

---

# 75. Agent API

```text
GET /api/v1/agents
GET /api/v1/agents/:id
```

Admin:

```text
POST /api/v1/agents
PATCH /api/v1/agents/:id
```

---

# 76. Admin Dashboard API

Possible aggregated endpoints:

```text
GET /api/v1/admin/dashboard
GET /api/v1/admin/analytics/leads
GET /api/v1/admin/analytics/properties
GET /api/v1/admin/analytics/viewings
```

---

# 77. Agent Dashboard API

```text
GET /api/v1/agent/dashboard
```

Return:

```text
New leads
Open leads
Today's follow-ups
Today's viewings
Upcoming viewings
```

---

# 78. Customer Dashboard API

```text
GET /api/v1/customer/dashboard
```

Return:

```text
Favorites
Saved searches
Recent enquiries
Upcoming viewings
Notifications
```

---

# 79. Audit API

Admin:

```text
GET /api/v1/audit-logs
GET /api/v1/audit-logs/:id
```

Super Admin may have broader access.

---

# 80. System Settings API

Super Admin:

```text
GET /api/v1/settings
PATCH /api/v1/settings
```

Do not expose secrets.

---

# 81. Webhook API

External provider callbacks:

```text
POST /api/v1/webhooks/email/:provider
POST /api/v1/webhooks/whatsapp/:provider
POST /api/v1/webhooks/sms/:provider
```

---

# 82. Webhook Security

Every webhook must validate:

```text
Signature
Timestamp
Provider event ID
```

and support idempotent processing.

---

# 83. API Rate Limits

Recommended starting points:

```text
Login:
10 attempts / 15 minutes / IP + account risk controls

Registration:
5 / hour / IP

Password reset:
5 / hour / account/IP

Public search:
High limit with abuse protection

Public enquiry:
10 / hour / IP

Viewing booking:
10 / hour / IP/user

Admin API:
Higher authenticated limit
```

These are starting values and must be tuned after observing real traffic.

---

# 84. Rate Limit Headers

Where possible:

```text
X-RateLimit-Limit
X-RateLimit-Remaining
X-RateLimit-Reset
Retry-After
```

---

# 85. Idempotent Endpoints

Recommended:

```text
POST /enquiries
POST /viewings
POST /viewings/:id/reschedule
```

Potentially:

```text
POST /notifications
```

for internal operations.

---

# 86. Idempotency Header

```text
Idempotency-Key: unique-client-generated-value
```

Store enough information to safely replay the result.

---

# 87. Request Validation

Use schema validation.

Recommended approach:

```text
Zod
```

or another centralized validation library.

---

# 88. Validation Layer

Flow:

```text
HTTP request
 ↓
Authentication
 ↓
Authorization
 ↓
Schema validation
 ↓
Business validation
 ↓
Service
 ↓
Database
```

---

# 89. Service Layer

Do not place business logic directly inside route handlers.

Recommended:

```text
API Route
 ↓
Controller
 ↓
Service
 ↓
Repository/Payload
 ↓
Database
```

---

# 90. Repository Layer

Use repositories only where they add value.

Examples:

```text
property.repository.ts
lead.repository.ts
viewing.repository.ts
```

Avoid unnecessary abstraction for simple Payload CRUD.

---

# 91. API DTOs

Separate:

```text
Database model
```

from:

```text
API response DTO
```

This prevents accidental exposure of internal fields.

---

# 92. Property DTO

Public example:

```json
{
  "id": "123",
  "reference": "PROP-000123",
  "title": "3 Bedroom Villa",
  "slug": "3-bedroom-villa",
  "purpose": "sale",
  "propertyType": "villa",
  "price": 125000,
  "currency": "OMR",
  "bedrooms": 3,
  "bathrooms": 4,
  "area": 320,
  "location": {},
  "images": []
}
```

---

# 93. Lead DTO

Agent example:

```json
{
  "id": "lead-id",
  "reference": "LEAD-000123",
  "customer": {},
  "property": {},
  "status": "qualified",
  "priority": "high",
  "nextFollowUpAt": "2026-08-21T09:00:00Z"
}
```

---

# 94. Customer Lead DTO

Customer should receive only:

```text
Reference
Property
Enquiry status if customer-facing
Created date
Viewing information
```

Do not expose:

```text
Lead score
Internal notes
Assignment history
```

---

# 95. Viewing DTO

Customer:

```json
{
  "reference": "VIEW-000123",
  "property": {},
  "startAt": "2026-08-20T09:00:00Z",
  "endAt": "2026-08-20T09:30:00Z",
  "timezone": "Asia/Muscat",
  "status": "confirmed"
}
```

---

# 96. Date/Time Format

API timestamps:

```text
ISO 8601
```

Example:

```text
2026-08-20T09:00:00Z
```

---

# 97. Timezone

Where user-facing scheduling requires it, include:

```text
timezone
```

Example:

```text
Asia/Muscat
```

---

# 98. Currency

Primary:

```text
OMR
```

Return currency explicitly:

```json
{
  "amount": 125000,
  "currency": "OMR"
}
```

---

# 99. Localization

API should support:

```text
Accept-Language
```

where appropriate.

Example:

```text
Accept-Language: ar
```

---

# 100. Error Codes

Create stable machine-readable codes.

Examples:

```text
VALIDATION_ERROR
UNAUTHORIZED
FORBIDDEN
NOT_FOUND
PROPERTY_NOT_FOUND
LEAD_NOT_FOUND
VIEWING_NOT_FOUND
SLOT_UNAVAILABLE
DUPLICATE_REQUEST
RATE_LIMITED
INTERNAL_ERROR
```

---

# 101. Business Error Codes

Examples:

```text
PROPERTY_NOT_PUBLISHED
PROPERTY_UNAVAILABLE
LEAD_INVALID_STATUS_TRANSITION
VIEWING_CANCELLATION_NOT_ALLOWED
VIEWING_RESCHEDULE_NOT_ALLOWED
AGENT_NOT_AVAILABLE
BOOKING_WINDOW_EXPIRED
```

---

# 102. API Logging

Log:

```text
Request ID
Route
Method
Status
Duration
User ID where appropriate
```

Do not log:

```text
Password
Access tokens
Sensitive personal data unnecessarily
```

---

# 103. Request ID

Every API request should have:

```text
X-Request-ID
```

or server-generated equivalent.

Use it for:

```text
Debugging
Support
Tracing
```

---

# 104. Observability

Track:

```text
API latency
Error rate
Throughput
Database latency
Queue latency
```

---

# 105. API Metrics

Examples:

```text
property_search_latency
lead_creation_rate
viewing_booking_success_rate
viewing_conflict_rate
notification_failure_rate
```

---

# 106. API Caching

Public GET requests may use:

```text
Cache-Control
```

where appropriate.

Do not cache:

```text
Private customer data
CRM data
Admin responses
```

in shared caches.

---

# 107. ETag

Optional for public property detail responses.

Can reduce:

```text
Bandwidth
Repeated downloads
```

---

# 108. CORS

If frontend and API are same-origin:

```text
Prefer same-origin
```

If separate domains are required:

```text
Whitelist exact origins
```

Never use unrestricted:

```text
*
```

for credentialed APIs.

---

# 109. File Upload Security

Validate:

```text
MIME type
File extension
File size
Image dimensions
```

Scan files where required.

---

# 110. API Security

Protect against:

```text
SQL injection
XSS
CSRF
IDOR
Brute force
Rate abuse
Mass assignment
```

---

# 111. Mass Assignment Protection

Never blindly accept:

```text
req.body
```

and pass it directly into database updates.

Use explicit allowed fields.

---

# 112. IDOR Protection

Example:

```text
GET /leads/123
```

must verify:

```text
User can access lead 123
```

not merely:

```text
User is authenticated
```

---

# 113. Search Security

Search parameters must be:

```text
Validated
Whitelisted
Parameterized
```

---

# 114. Admin API Security

Admin endpoints require:

```text
Authenticated user
+
Admin permission
```

---

# 115. Super Admin API Security

Sensitive system endpoints require:

```text
Super Admin
```

and preferably:

```text
MFA
```

---

# 116. API Deprecation

When an API version is deprecated:

```text
Announce
Document
Monitor usage
Provide migration path
Remove only after defined period
```

---

# 117. OpenAPI

Generate an OpenAPI specification from the API contract.

Recommended:

```text
/openapi.json
```

and optional documentation:

```text
/api-docs
```

Keep it synchronized with implementation.

---

# 118. API Client

Frontend should use a typed client:

```text
src/lib/api/
```

Example:

```text
properties.ts
search.ts
leads.ts
viewings.ts
notifications.ts
customers.ts
```

---

# 119. Type Generation

Where possible:

```text
OpenAPI
 ↓
Generated TypeScript types
 ↓
Frontend
```

This reduces request/response mismatch.

---

# 120. API Testing

Test:

```text
Happy paths
Validation
Authentication
Authorization
Rate limits
Concurrency
Idempotency
Errors
```

---

# 121. Critical E2E API Flows

Test:

```text
Customer registration
Login
Property search
Property enquiry
Lead creation
Agent assignment
Viewing availability
Viewing booking
Viewing conflict
Viewing reschedule
Viewing cancellation
Notification
```

---

# 122. API Definition of Done

```text
[ ] REST structure
[ ] /v1 versioning
[ ] Authentication
[ ] Authorization
[ ] Property API
[ ] Search API
[ ] Location API
[ ] Project API
[ ] Lead API
[ ] Customer API
[ ] Favorites
[ ] Saved searches
[ ] Viewing API
[ ] Availability API
[ ] Agent API
[ ] Admin API
[ ] Notification API
[ ] Webhooks
[ ] Pagination
[ ] Filtering
[ ] Sorting
[ ] Validation
[ ] Error codes
[ ] Rate limiting
[ ] Idempotency
[ ] Request IDs
[ ] Logging
[ ] OpenAPI
[ ] API tests
[ ] Security tests
```

---

# 123. Recommended Implementation Order

```text
1. API conventions
2. Error model
3. Authentication
4. Authorization
5. Property endpoints
6. Search endpoints
7. Location endpoints
8. Project endpoints
9. Customer endpoints
10. Lead endpoints
11. Viewing endpoints
12. Availability endpoints
13. Notification endpoints
14. Agent endpoints
15. Admin endpoints
16. Webhooks
17. Rate limiting
18. Idempotency
19. OpenAPI
20. Integration tests
21. Security tests
```

---

# 124. Next Document

```text
39-database-implementation-specification.md
```

It should define the final implementation-level database contract:

```text
All tables
Columns
Data types
Primary keys
Foreign keys
Relationships
Enums
Unique constraints
Check constraints
Indexes
Composite indexes
PostGIS columns
Full-text search columns
Audit fields
Soft-delete strategy
Migration order
Seed data
Payload collection mapping
```

---

## 07-auth-rbac.md

# Real Estate Listing Portal — Authentication & RBAC Specification

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 36 — Authentication & RBAC Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines authentication, authorization, roles, permissions, account security, sessions, and access-control rules.

The system has one company and does not require multi-agency permissions.

Primary user types:

```text
Customer
Agent
Admin
Super Admin
```

Optional future role:

```text
Content Manager
```

Only add additional roles when there is a real operational requirement.

---

# 2. Authentication Architecture

```text
Next.js
   │
   ▼
Authentication Layer
   │
   ▼
Payload CMS Auth
   │
   ▼
User Account
   │
   ├── Role
   ├── Permissions
   └── Session
```

Payload CMS should remain the authoritative identity system unless a separate identity provider is introduced.

---

# 3. User Collection

Use Payload's authenticated:

```text
users
```

collection.

Core fields:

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
lastLoginAt
createdAt
updatedAt
```

---

# 4. User Roles

## Customer

Can:

```text
Manage own profile
View own enquiries
View own viewings
Manage favorites
Manage saved searches
```

Cannot:

```text
Access CRM
Manage properties
Manage agents
Access admin
```

---

# 5. Agent

Can:

```text
Manage assigned properties
Manage assigned leads
Manage assigned viewings
Manage own availability
Add CRM activities
Add internal notes where permitted
```

Cannot:

```text
Manage users
Change system configuration
Manage all company data
Change role permissions
```

---

# 6. Admin

Can:

```text
Manage properties
Manage leads
Manage customers
Manage agents
Manage viewings
Manage content
Approve properties
Publish properties
View reports
```

Cannot necessarily:

```text
Modify system-level security settings
```

unless explicitly granted.

---

# 7. Super Admin

Full system administration:

```text
Users
Roles
Permissions
System settings
Integrations
Audit logs
Data management
```

---

# 8. Optional Content Manager

Future role:

```text
Content Manager
```

Could manage:

```text
Pages
Blog
Locations
Projects
SEO
Media
```

without accessing sensitive CRM data.

---

# 9. Account Status

Recommended:

```text
active
pending
suspended
disabled
```

---

# 10. Pending

Used when:

```text
Email verification required
Admin approval required
```

---

# 11. Suspended

User cannot log in.

Existing sessions should be invalidated.

---

# 12. Disabled

Account is permanently/internally disabled.

Do not delete historical CRM references simply because the account is disabled.

---

# 13. Role Assignment

Every user should have one primary role for MVP:

```text
customer
agent
admin
super_admin
```

Future multi-role support can be introduced if required.

---

# 14. Role vs Permission

Role:

```text
Agent
```

Permission:

```text
properties.update.assigned
```

Use permissions to implement detailed authorization rather than hard-coding role names throughout the application.

---

# 15. Permission Naming

Recommended:

```text
resource.action.scope
```

Examples:

```text
properties.read.public
properties.read.assigned
properties.read.all
properties.create
properties.update.assigned
properties.update.all
properties.publish
```

---

# 16. Property Permissions

Examples:

```text
properties.create
properties.read.public
properties.read.assigned
properties.read.all
properties.update.assigned
properties.update.all
properties.delete
properties.archive
properties.approve
properties.publish
```

---

# 17. Lead Permissions

```text
leads.create
leads.read.assigned
leads.read.all
leads.update.assigned
leads.update.all
leads.assign
leads.convert
leads.export
```

---

# 18. Customer Permissions

```text
customers.read.own
customers.read.assigned
customers.read.all
customers.update.own
customers.update.all
customers.export
```

---

# 19. Viewing Permissions

```text
viewings.create.own
viewings.read.own
viewings.read.assigned
viewings.read.all
viewings.update.assigned
viewings.update.all
viewings.cancel
viewings.reschedule
viewings.complete
```

---

# 20. Agent Availability Permissions

```text
availability.read.own
availability.update.own
availability.read.all
availability.update.all
```

---

# 21. CMS Permissions

```text
content.read
content.create
content.update
content.publish
content.delete
```

---

# 22. Media Permissions

```text
media.upload
media.read
media.update
media.delete
```

---

# 23. User Permissions

```text
users.read
users.create
users.update
users.suspend
users.disable
users.reset_password
users.assign_role
```

Only Super Admin should normally have:

```text
users.assign_role
```

---

# 24. System Permissions

```text
settings.read
settings.update
integrations.manage
audit.read
```

Recommended:

```text
Super Admin only
```

for sensitive system configuration.

---

# 25. Permission Matrix

| Capability | Customer | Agent | Admin | Super Admin |
|---|---:|---:|---:|---:|
| Public properties | Yes | Yes | Yes | Yes |
| Own profile | Yes | Yes | Yes | Yes |
| Own favorites | Yes | No/Optional | No | No |
| Own saved searches | Yes | No/Optional | No | No |
| Assigned properties | No | Yes | Yes | Yes |
| All properties | No | No | Yes | Yes |
| Create property | No | Yes | Yes | Yes |
| Approve property | No | No | Yes | Yes |
| Publish property | No | Optional | Yes | Yes |
| Own leads | No | Yes | Yes | Yes |
| All leads | No | No | Yes | Yes |
| Assign leads | No | No | Yes | Yes |
| Own viewings | Yes | Yes | Yes | Yes |
| All viewings | No | No | Yes | Yes |
| Manage availability | No | Own | All | All |
| Manage users | No | No | Limited | Yes |
| Assign roles | No | No | No | Yes |
| System settings | No | No | Limited | Yes |
| Audit logs | No | Limited | Yes | Yes |

The exact matrix must be implemented as explicit authorization rules.

---

# 26. Customer Registration

Recommended:

```text
Email
Password
Name
Phone
```

Optional:

```text
Preferred language
```

---

# 27. Customer Registration Flow

```text
Register
 ↓
Validate
 ↓
Create user
 ↓
Email verification
 ↓
Activate
 ↓
Login
```

---

# 28. Agent Creation

Agents should normally be created by:

```text
Admin
Super Admin
```

Do not allow public registration as an agent.

---

# 29. Agent Onboarding

Flow:

```text
Admin creates account
 ↓
Agent receives invitation
 ↓
Set password
 ↓
Verify account
 ↓
Active
```

---

# 30. Admin Creation

Only:

```text
Super Admin
```

should create/assign high-level administrative accounts.

---

# 31. Password Policy

Minimum requirements should be defined centrally.

Recommended:

```text
At least 12 characters
```

Encourage:

```text
Long passphrases
```

Do not impose unnecessarily complex composition rules if they encourage password reuse.

---

# 32. Password Storage

Never store plaintext passwords.

Payload/authentication system should use secure password hashing.

Do not implement custom password hashing unless there is a specific requirement.

---

# 33. Password Reset

Flow:

```text
Forgot password
 ↓
Enter email
 ↓
Send reset link
 ↓
Token validation
 ↓
Set new password
 ↓
Invalidate old sessions where appropriate
```

---

# 34. Password Reset Token

Requirements:

```text
Single-use
Short-lived
Cryptographically secure
```

Never place passwords in URLs.

---

# 35. Email Verification

Recommended for customers.

Flow:

```text
Register
 ↓
Verification email
 ↓
Click link
 ↓
Verify
 ↓
Activate
```

---

# 36. Agent Email Verification

Required before:

```text
Agent becomes active
```

unless the company uses an internal provisioning process with verified corporate accounts.

---

# 37. Login

Login should support:

```text
Email + password
```

Future:

```text
Phone OTP
Social login
SSO
```

Only add when required.

---

# 38. Login Protection

Protect against:

```text
Brute force
Credential stuffing
Automated login attempts
```

Use:

```text
Rate limiting
Progressive delays
Account protection
```

Avoid revealing whether an email exists during password reset/login error messages.

---

# 39. Login Error

Use generic:

```text
Invalid email or password.
```

Do not reveal:

```text
User does not exist.
```

---

# 40. Session Management

Use secure authentication sessions/cookies.

Cookie requirements:

```text
HttpOnly
Secure
SameSite
```

as appropriate to deployment architecture.

---

# 41. Session Expiry

Define:

```text
Session lifetime
Idle timeout
Remember-me behavior
```

Recommended values should be configured based on risk.

---

# 42. Session Revocation

Sessions should be revocable when:

```text
Password reset
Account suspension
Account disablement
Security event
Logout all devices
```

---

# 43. Logout

Logout should:

```text
Invalidate session
Clear client authentication state
```

---

# 44. Logout All Devices

Useful for:

```text
Password change
Security incident
Lost device
```

---

# 45. MFA

Recommended for:

```text
Super Admin
Admin
```

Strongly consider for:

```text
Agents
```

---

# 46. MFA Methods

Prefer:

```text
Authenticator app / TOTP
```

Future:

```text
WebAuthn/passkeys
```

SMS should not be the primary high-security MFA method where stronger methods are available.

---

# 47. MFA Recovery

Provide:

```text
Recovery codes
```

Store them securely.

Never display recovery codes after initial generation unless a secure regeneration flow is used.

---

# 48. Admin MFA

MFA should be mandatory for:

```text
Super Admin
```

and preferably:

```text
Admin
```

---

# 49. Passkeys

Future enhancement:

```text
WebAuthn
```

for customers and staff.

Not required for MVP.

---

# 50. Email Change

Changing email should require:

```text
Authentication
+
Verification of new email
```

Do not immediately replace the verified email without confirmation.

---

# 51. Phone Change

Changing phone should require:

```text
Authentication
```

and optionally:

```text
OTP verification
```

if phone is used for communication/authentication.

---

# 52. Profile Access

Customer:

```text
Own profile
```

Agent:

```text
Own profile
```

Admin:

```text
Authorized user profiles
```

---

# 53. Customer Privacy

Customers must not see:

```text
Other customers
Agent internal notes
Lead score
Internal assignment details
```

---

# 54. Agent Privacy

Agents should not see:

```text
Unrelated agents' private information
Other agents' internal CRM data
System secrets
```

---

# 55. Agent Lead Scope

Recommended:

```text
Agent can access leads assigned to them.
```

If a lead is reassigned:

```text
Previous agent loses operational access
```

unless historical access is explicitly permitted.

---

# 56. Admin Lead Scope

Admin:

```text
All company leads
```

---

# 57. Customer Lead Scope

Customer:

```text
Only their customer-facing enquiry information
```

Internal CRM data must be filtered.

---

# 58. Property Scope

Agent can edit:

```text
Assigned properties
```

Admin:

```text
All properties
```

---

# 59. Property Approval

Recommended:

```text
Agent creates/edits
 ↓
Submit
 ↓
Admin review
 ↓
Approve
 ↓
Publish
```

Agent should not bypass approval unless the business explicitly enables it.

---

# 60. Payload Access Control

Use collection-level and field-level access controls where appropriate.

Examples:

```text
Public read
Authenticated read
Role-based read
Role-based create/update
```

---

# 61. Field-Level Security

Sensitive fields:

```text
ownerPhone
ownerEmail
internalNotes
commission
privateCoordinates
leadScore
```

must have restricted access.

---

# 62. Public Property API

Public response must exclude:

```text
Internal fields
Private coordinates
Owner information
Internal notes
Audit information
```

---

# 63. API Authorization

Every protected endpoint must verify:

```text
Authentication
+
Role
+
Permission
+
Resource ownership/scope
```

---

# 64. Authentication Is Not Authorization

Do not assume:

```text
Logged in = allowed
```

Example:

```text
Agent is authenticated
BUT
Agent does not own the lead
```

Therefore:

```text
Access denied
```

---

# 65. Resource-Level Authorization

For each resource:

```text
Can user access this specific record?
```

Example:

```text
lead.assignedAgent === currentUser.id
```

---

# 66. Route Protection

Next.js protected routes:

```text
/dashboard
/dashboard/leads
/dashboard/properties
/dashboard/viewings
/admin
```

must verify authentication.

---

# 67. Role-Based Routes

Example:

```text
/customer/*
/agent/*
/admin/*
```

Do not rely only on URL hiding.

Backend authorization remains mandatory.

---

# 68. API Route Protection

Every API mutation must verify:

```text
Current user
Role
Permission
Resource scope
```

---

# 69. Server-Side Authorization

Prefer authorization on the server.

Do not depend on:

```text
Frontend conditional rendering
```

for security.

---

# 70. Frontend Permission Checks

Frontend checks are useful for:

```text
UI visibility
Navigation
Button visibility
```

but are not a security boundary.

---

# 71. Permission Hook

Frontend may use:

```text
usePermission()
```

or equivalent.

Example:

```text
can("properties.publish")
```

---

# 72. Server Permission Helper

Recommended:

```text
authorize(user, permission)
```

and:

```text
authorizeResource(user, resource, action)
```

---

# 73. Authorization Service

Recommended structure:

```text
src/services/auth/
├── auth.service.ts
├── permission.service.ts
├── authorization.service.ts
├── session.service.ts
├── user.service.ts
└── account-security.service.ts
```

---

# 74. Middleware

Next.js middleware can handle:

```text
Route-level authentication
```

but detailed resource authorization must happen in:

```text
Server/API layer
```

---

# 75. CSRF

For cookie-based authenticated mutations, implement appropriate CSRF protection based on the authentication architecture.

SameSite cookies help but should not be treated as the only security layer in every architecture.

---

# 76. XSS Protection

Never render user-generated content as trusted HTML without sanitization.

Potential sources:

```text
Property descriptions
Customer notes
Lead messages
CMS content
```

---

# 77. Rich Text

If Payload rich-text fields allow HTML/custom embeds:

```text
Sanitize
Validate
Restrict components
```

---

# 78. File Upload Authorization

Only authorized users can upload:

```text
Property images
Documents
Avatars
```

and uploads must follow media security rules.

---

# 79. Account Suspension

When suspended:

```text
Login denied
Existing sessions revoked
API access denied
```

Historical records remain intact.

---

# 80. Account Deactivation

Do not cascade-delete:

```text
Properties
Leads
Viewings
Audit logs
```

Instead:

```text
User disabled
```

and preserve references.

---

# 81. Agent Deactivation

Before disabling an agent:

```text
Check assigned leads
Check assigned properties
Check future viewings
```

Then:

```text
Reassign
or
Leave according to company policy
```

---

# 82. Agent Offboarding

Recommended flow:

```text
Disable account
 ↓
Revoke sessions
 ↓
Reassign active leads
 ↓
Reassign future viewings
 ↓
Review assigned properties
 ↓
Preserve historical records
```

---

# 83. Admin Offboarding

Higher-risk:

```text
Disable account
Revoke sessions
Revoke MFA/session tokens
Review system access
Audit recent actions
```

---

# 84. Role Change

When role changes:

```text
Invalidate sessions
Refresh permissions
Record audit event
```

Example:

```text
Agent → Admin
```

---

# 85. Role Assignment Audit

Every role change must record:

```text
previousRole
newRole
changedBy
reason
createdAt
```

---

# 86. Security Audit Log

Recommended events:

```text
login_success
login_failed
logout
password_changed
password_reset
email_changed
phone_changed
mfa_enabled
mfa_disabled
session_revoked
role_changed
account_suspended
account_disabled
```

---

# 87. Login History

Optional:

```text
lastLoginAt
lastLoginIp
lastLoginUserAgent
```

Be careful with retention and privacy requirements.

---

# 88. Failed Login Tracking

Track enough to detect abuse:

```text
timestamp
account identifier
IP/risk signal
```

Do not expose this information to ordinary users.

---

# 89. IP Data

If IP addresses are logged:

```text
Define retention
Restrict access
Document purpose
```

---

# 90. Security Notifications

Potential alerts:

```text
New admin login
MFA disabled
Password reset
Role changed
Suspicious login
```

---

# 91. Password Change Notification

Notify user after successful password change:

```text
Your password was changed.
```

Do not include the password.

---

# 92. Email Change Notification

Notify:

```text
Old verified address
New address
```

where appropriate.

---

# 93. Session Security

Do not store session identifiers in:

```text
localStorage
```

when secure HTTP-only cookie sessions are available.

---

# 94. Token Security

If tokens are used:

```text
Short expiry
Rotation
Revocation
Secure storage
```

Never expose long-lived privileged tokens to browser JavaScript unnecessarily.

---

# 95. API Keys

Third-party integration keys must be:

```text
Server-side
Environment/secret store
Encrypted where persisted
```

Never commit them to Git.

---

# 96. Environment Variables

Sensitive:

```text
DATABASE_URL
PAYLOAD_SECRET
EMAIL_API_KEY
WHATSAPP_API_KEY
MAP_PROVIDER_KEY
STORAGE_SECRET
```

must be server-side secrets.

---

# 97. Secret Rotation

Support rotating:

```text
Payload secret
API keys
OAuth credentials
Database credentials
```

without unnecessary downtime.

---

# 98. Security Headers

Recommended:

```text
Content-Security-Policy
Strict-Transport-Security
X-Content-Type-Options
Referrer-Policy
Permissions-Policy
```

Configure carefully so required integrations continue working.

---

# 99. HTTPS

Production authentication must use:

```text
HTTPS
```

Do not transmit credentials over HTTP.

---

# 100. Session Cookie Domain

Use the narrowest appropriate cookie domain.

Avoid unnecessarily broad:

```text
.example.com
```

scope if not needed.

---

# 101. Customer Account Deletion

Provide a controlled account deletion/deactivation process where required.

Before deletion:

```text
Handle active bookings
Preserve legally required records
Anonymize where appropriate
```

---

# 102. Personal Data Export

Customers may need access to:

```text
Profile
Enquiries
Viewings
```

according to applicable policy.

---

# 103. Authorization Tests

Test:

```text
Customer accessing another customer
Agent accessing another agent's lead
Agent publishing property
Admin managing users
Customer calling admin API
Suspended user accessing API
```

Every unauthorized case must return an appropriate denial.

---

# 104. API Error

Use generic authorization error:

```text
403 FORBIDDEN
```

Do not reveal sensitive resource information.

For resources that should not be discoverable, consider:

```text
404 NOT FOUND
```

depending on security requirements.

---

# 105. Rate Limiting

Apply stricter limits to:

```text
Login
Password reset
Registration
OTP
Public enquiries
Viewing booking
```

---

# 106. Brute Force Protection

Use:

```text
Rate limiting
Progressive delay
Temporary lock/risk controls
```

Avoid permanent account lockouts that can be abused to deny service.

---

# 107. Authentication Monitoring

Monitor:

```text
Failed logins
Admin logins
MFA changes
Role changes
Password resets
Suspensions
```

---

# 108. Customer Social Login

Optional future:

```text
Google
Apple
```

If implemented:

```text
Account linking
Email verification
Provider identity validation
```

must be handled securely.

---

# 109. Phone OTP

Optional future.

If implemented:

```text
Rate limit
Expiry
Attempt limit
Replay protection
```

---

# 110. Authentication API

Recommended conceptual endpoints:

```text
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
POST /api/v1/auth/verify-email
GET  /api/v1/auth/me
POST /api/v1/auth/change-password
POST /api/v1/auth/revoke-sessions
```

Exact routes may be provided by Payload and should not be duplicated unnecessarily.

---

# 111. Payload Integration

Prefer Payload's built-in authentication capabilities for:

```text
Users
Password hashing
Sessions/auth
Access control
```

Add custom logic only where business requirements need it.

---

# 112. Custom Authorization

Business authorization should be implemented around:

```text
role
permission
ownership
assignment
resource status
```

---

# 113. Example Property Authorization

Concept:

```text
if user.role === "super_admin":
    allow

if user.role === "admin":
    allow

if user.role === "agent"
AND property.assignedAgent === user.id:
    allow

otherwise:
    deny
```

---

# 114. Example Lead Authorization

Concept:

```text
if admin:
    all leads

if agent:
    assigned leads

if customer:
    own customer-facing lead

otherwise:
    deny
```

---

# 115. Example Viewing Authorization

Concept:

```text
customer → own viewings
agent → assigned/relevant viewings
admin → all
super_admin → all
```

---

# 116. Customer-Facing Data Filtering

Never return the complete CRM lead object to customers.

Create separate DTOs:

```text
PublicPropertyDTO
CustomerLeadDTO
AgentLeadDTO
AdminLeadDTO
```

---

# 117. Agent-Facing Data Filtering

Agent response can include:

```text
Customer contact
Lead requirements
Property
Activities
Follow-ups
```

but not:

```text
System secrets
Other agents' private notes
Unrelated company financial information
```

---

# 118. Admin-Facing Data

Admin can access broader CRM data but should still follow:

```text
Least privilege
```

---

# 119. Audit Logging Architecture

Recommended:

```text
Application action
 ↓
Audit service
 ↓
audit_logs
```

Events should include:

```text
actor
action
resource
resourceId
timestamp
metadata
```

---

# 120. Audit Log Integrity

Normal users should not be able to:

```text
Edit
Delete
```

audit records.

---

# 121. Authentication Definition of Done

```text
[ ] User collection
[ ] Customer registration
[ ] Agent provisioning
[ ] Admin provisioning
[ ] Roles
[ ] Permissions
[ ] Permission matrix
[ ] Resource authorization
[ ] Sessions
[ ] Login
[ ] Logout
[ ] Password reset
[ ] Email verification
[ ] Password change
[ ] MFA
[ ] Recovery codes
[ ] Account suspension
[ ] Account disabling
[ ] Role changes
[ ] Session revocation
[ ] API protection
[ ] Route protection
[ ] CSRF strategy
[ ] XSS protection
[ ] Rate limiting
[ ] Security audit
[ ] Security notifications
[ ] Authorization tests
```

---

# 122. Recommended Implementation Order

```text
1. Payload users collection
2. Roles
3. Permission definitions
4. Access-control matrix
5. Customer registration
6. Agent invitation
7. Login/logout
8. Session handling
9. Email verification
10. Password reset
11. Resource authorization
12. Next.js route protection
13. API authorization
14. MFA for admin
15. Account suspension
16. Session revocation
17. Audit logging
18. Rate limiting
19. Security headers
20. Authorization tests
```

---

# 123. Next Document

```text
37-notification-architecture.md
```

It should define:

```text
Email
WhatsApp
SMS
In-app notifications
Notification templates
Events
Queues
Retries
Delivery status
User preferences
Agent notifications
Customer notifications
Admin alerts
Reminder notifications
Provider abstraction
Webhook handling
Notification logs
```

---

## 08-property-module.md

# Real Estate Listing Portal — Property Management Workflow

**Project:** Single-Company Real Estate Listing Portal  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 14 — Property Management Workflow  
**Version:** 1.0

## 1. Purpose

Define the complete lifecycle for managing properties inside the single-company portal.

The system is **not a multi-agency marketplace**.

Roles:

```text
Super Admin
Admin
Agent
Customer
```

Properties belong to the company and may be assigned to individual agents.

---

## 2. Property Lifecycle

```text
Create
  ↓
Draft
  ↓
Submitted for Review
  ↓
Under Review
  ↓
Approved / Rejected
  ↓
Published
  ↓
Available
  ↓
Reserved
  ↓
Sold / Rented
  ↓
Archived
```

Correction path:

```text
Rejected
  ↓
Draft
  ↓
Resubmitted
```

Published properties may also be temporarily:

```text
Paused
```

---

## 3. Property Statuses

Use controlled values:

```text
draft
pending_review
approved
rejected
published
paused
reserved
sold
rented
expired
archived
```

Do not allow arbitrary status strings.

---

## 4. Status Definitions

### Draft

Property is being created or edited and is not public.

### Pending Review

Agent has submitted the property for administrative review.

### Approved

Admin has approved the property but it is not necessarily publicly published yet.

### Rejected

Admin rejected the property and must provide a reason.

### Published

Property is publicly visible and searchable.

### Paused

Property is temporarily hidden.

### Reserved

Property is temporarily unavailable because of a reservation.

### Sold

Property has been sold.

### Rented

Property has been rented.

### Expired

Listing validity period has ended.

### Archived

Property is no longer operationally active.

---

## 5. Property Ownership

A property belongs to:

```text
The company
```

not to an individual agent.

The agent relationship represents:

```text
assignedAgent
```

This makes agent reassignment safe.

---

## 6. Property Assignment

Recommended fields:

```text
assignedAgent
createdBy
updatedBy
```

Example:

```text
Property
   ↓
Assigned Agent: Agent A
```

Admin can reassign:

```text
Agent A → Agent B
```

without changing company ownership.

---

## 7. Property Reference

Every property must have a unique human-readable reference:

```text
PROP-000001
PROP-000002
PROP-000003
```

Requirements:

```text
Unique
Stable
Searchable
Human-readable
```

Do not use the database UUID as the customer-facing reference.

---

## 8. Core Property Fields

Recommended:

```text
reference
title
slug
description
purpose
propertyType
status
availability
price
currency
pricePeriod
bedrooms
bathrooms
area
plotArea
floor
yearBuilt
furnished
parkingSpaces
location
project
developer
assignedAgent
```

Only include fields relevant to the property type.

---

## 9. Purpose

Controlled values:

```text
sale
rent
```

Future:

```text
lease
```

---

## 10. Property Types

Initial types can include:

```text
Apartment
Villa
Townhouse
Penthouse
Office
Shop
Warehouse
Building
Land
Chalet
```

Store them as master data rather than scattering hard-coded strings throughout the application.

---

## 11. Property Categories

Property types may belong to:

```text
residential
commercial
land
```

Examples:

```text
Apartment → residential
Villa → residential
Office → commercial
Shop → commercial
Land → land
```

This supports dynamic forms and search filters.

---

## 12. Dynamic Property Fields

Different types need different fields.

### Villa

```text
Bedrooms
Bathrooms
Plot Area
Built-up Area
Parking
Garden
Maid Room
```

### Office

```text
Floor
Office Area
Parking
Furnished
Reception
Meeting Rooms
```

### Land

```text
Plot Area
Zoning
Usage
Frontage
```

Do not force every property to contain every field.

---

## 13. Property Creation

```text
Create Property
      ↓
Select Purpose
      ↓
Select Property Type
      ↓
Enter Basic Details
      ↓
Enter Location
      ↓
Enter Pricing
      ↓
Add Features
      ↓
Upload Media
      ↓
Assign Agent
      ↓
Save Draft
```

---

## 14. Drafts

Agents must be able to save incomplete properties as:

```text
draft
```

Drafts:

```text
Can be edited
Cannot be publicly searched
Cannot receive public viewing requests
```

---

## 15. Submission Requirements

Minimum fields before submission:

```text
Reference
Title
Purpose
Property Type
Price
Location
Description
Primary Image
Assigned Agent
```

Additional fields can be required based on property type.

---

## 16. Validation

Validate:

```text
Required fields
Price
Area
Bedrooms
Bathrooms
Location
Images
Description
Agent
```

Examples:

```text
price > 0
area > 0
bedrooms >= 0
bathrooms >= 0
```

---

## 17. Submit for Review

Agent action:

```text
Submit for Review
```

Server:

```text
Validate
 ↓
Check required data
 ↓
status = pending_review
 ↓
Create status history
 ↓
Notify admin
```

---

## 18. Admin Review

Admin should see:

```text
Property information
Images
Location
Pricing
Features
Agent
SEO information
Completeness
```

Actions:

```text
Approve
Reject
Request Changes
```

---

## 19. Rejection

Store:

```text
reason
rejectedBy
rejectedAt
```

Example:

```text
Missing property ownership document.
```

The agent can:

```text
Edit
 ↓
Resubmit
```

---

## 20. Request Changes

Admin can request specific corrections:

```text
Replace the primary image.
Update the built-up area.
Correct the location.
Update the description.
```

The property can return to:

```text
draft
```

while retaining the review history.

---

## 21. Approval

After approval:

```text
status = approved
```

Admin can then:

```text
Publish
```

or leave the property unpublished.

---

## 22. Publishing

Recommended authority:

```text
Agent → submit
Admin → approve/publish
Super Admin → override
```

Agents should not automatically publish their own properties unless explicitly enabled by company policy.

---

## 23. Public Visibility

A property appears publicly only when:

```text
status = published
```

and:

```text
visibility = public
```

and required publication conditions are satisfied.

---

## 24. Publication Checklist

```text
[ ] Valid title
[ ] Valid description
[ ] Correct purpose
[ ] Correct property type
[ ] Valid price
[ ] Correct location
[ ] Primary image
[ ] Gallery
[ ] Required property fields
[ ] Assigned agent
[ ] SEO title
[ ] SEO description
[ ] Public map location
```

---

## 25. Slugs

Example:

```text
luxury-3-bedroom-villa-al-khuwair
```

Rules:

```text
Lowercase
Hyphen-separated
URL-safe
Unique
```

Avoid unstable values such as price/status in the slug.

---

## 26. Slug Changes

Prefer stable slugs.

If a slug changes:

```text
Create 301 redirect
```

from the old URL to the new URL.

---

## 27. Pricing

Fields:

```text
price
currency
pricePeriod
```

Sale example:

```text
price = 120000
currency = OMR
pricePeriod = total
```

Rent example:

```text
price = 750
currency = OMR
pricePeriod = monthly
```

---

## 28. Rental Period

Controlled values:

```text
monthly
yearly
weekly
daily
```

Use only values supported by the business.

---

## 29. Price History

Recommended collection:

```text
property-price-history
```

Fields:

```text
property
oldPrice
newPrice
currency
changedBy
reason
createdAt
```

This supports:

```text
Price reduction indicators
Analytics
Historical reporting
```

---

## 30. Availability

Keep availability separate from workflow status.

Recommended:

```text
available
reserved
sold
rented
unavailable
```

This avoids overloading the primary workflow status.

---

## 31. Reserved Properties

When reserved:

```text
availability = reserved
```

Recommended public behavior:

```text
Remain visible
Show Reserved
Disable new viewing requests
```

unless the company's policy requires hiding it.

---

## 32. Sold / Rented

When sold:

```text
availability = sold
```

When rented:

```text
availability = rented
```

Normally remove from active search while retaining historical data.

---

## 33. Expiry

Optional field:

```text
listingExpiresAt
```

A scheduled job can detect expired listings and move them to:

```text
expired
```

or another company-defined workflow state.

---

## 34. Pausing

Admin can:

```text
published → paused
```

Reasons:

```text
Owner request
Temporary unavailability
Incorrect information
Maintenance
Legal/document issue
```

Paused properties are not publicly searchable.

---

## 35. Re-Publishing

A paused property can return to:

```text
published
```

If major information changed, require another review before republication.

---

## 36. Featured Properties

Fields:

```text
isFeatured
featuredFrom
featuredUntil
featuredPriority
```

Only authorized admin users should manage featured status.

---

## 37. Featured Expiration

When:

```text
featuredUntil < now
```

automatically remove:

```text
isFeatured = false
```

Use a background job.

---

## 38. Property Media

Support:

```text
Primary image
Gallery
Floor plans
Documents
Virtual tour
Video
```

Separate public media from private documents.

---

## 39. Primary Image

Every published property should have:

```text
primaryImage
```

The image must be:

```text
Valid
Optimized
Public
```

---

## 40. Gallery

Support:

```text
Multiple images
Ordering
Captions
Alt text
```

Example:

```text
1 → Exterior
2 → Living Room
3 → Kitchen
4 → Bedroom
5 → Bathroom
```

---

## 41. Media Ordering

Store:

```text
sortOrder
```

Agents/admins can reorder images.

Do not rely on upload order.

---

## 42. Private Documents

Examples:

```text
Ownership documents
Contracts
Internal verification
Legal documents
```

These must never be publicly accessible.

---

## 43. Amenities

Use normalized relationships:

```text
property
    ↓
property_amenities
    ↓
amenities
```

Examples:

```text
Swimming pool
Gym
Parking
Garden
Security
Balcony
Sea view
```

---

## 44. Features

If required, separate:

```text
Amenities
```

from:

```text
Property features
```

Example:

```text
Feature → Sea View
Amenity → Swimming Pool
```

---

## 45. Location

Property should reference:

```text
location
```

and optionally:

```text
project
developer
```

Avoid storing location only as free text.

---

## 46. Address

Use structured address data:

```text
Address line
Area
City
Governorate
Country
Postal code
```

Public formatting should be handled separately.

---

## 47. Location Privacy

If exact addresses should not be public:

```text
Store exact address privately
```

and expose:

```text
Public area
Approximate map point
```

according to company policy.

---

## 48. Project Relationship

If applicable:

```text
property.project
```

This enables:

```text
Project page
Project properties
Project search
Project analytics
```

---

## 49. Developer Relationship

If applicable:

```text
property.developer
```

This enables:

```text
Developer page
Developer projects
Developer properties
```

---

## 50. Agent Assignment

Property contains:

```text
assignedAgent
```

Agent can see:

```text
Own assigned properties
```

Admin can see:

```text
All company properties
```

---

## 51. Agent Reassignment

```text
Select Property
 ↓
Change Agent
 ↓
Record Previous Agent
 ↓
Assign New Agent
 ↓
Create Audit Event
```

Optional notification:

```text
New property assigned to you.
```

---

## 52. Assignment History

Recommended collection:

```text
property-assignment-history
```

Fields:

```text
property
previousAgent
newAgent
changedBy
reason
createdAt
```

---

## 53. Property Activity Timeline

Track:

```text
Created
Edited
Submitted
Review started
Rejected
Changes requested
Approved
Published
Paused
Reserved
Sold
Rented
Archived
Agent reassigned
Price changed
```

---

## 54. Audit Events

Examples:

```text
PROPERTY_CREATED
PROPERTY_UPDATED
PROPERTY_PUBLISHED
PROPERTY_UNPUBLISHED
PROPERTY_DELETED
PROPERTY_STATUS_CHANGED
PROPERTY_ASSIGNED
PROPERTY_PRICE_CHANGED
```

Sensitive actions should also enter the global audit-log collection.

---

## 55. Editing Permissions

Customer:

```text
No
```

Agent:

```text
Assigned properties
```

Admin:

```text
All properties
```

Super Admin:

```text
All
```

---

## 56. Editing Published Properties

Recommended classification:

### Minor changes

Examples:

```text
Description correction
Internal notes
Minor media changes
```

May remain published.

### Major changes

Examples:

```text
Price
Location
Property type
Purpose
Availability
Core dimensions
```

May require:

```text
Review
```

before remaining public.

---

## 57. Versioning

Use Payload drafts/versions where appropriate.

Retain previous versions for important property changes.

This supports:

```text
Recovery
Audit
Review
Change history
```

---

## 58. Deletion

Avoid hard-deleting active properties.

Prefer:

```text
archive
```

Hard deletion should be restricted to controlled administrative/maintenance operations.

---

## 59. Archived Properties

Archived properties:

```text
Not searchable
Not bookable
Not available for new enquiries
```

Historical information remains available to authorized staff.

---

## 60. Duplicate Detection

Before publication, flag possible duplicates using:

```text
Address/location
Property type
Bedrooms
Area
Price
Reference
```

Do not automatically delete suspected duplicates.

---

## 61. Bulk Operations

Admin may need:

```text
Bulk publish
Bulk pause
Bulk archive
Bulk assign
Bulk update
```

Bulk operations must:

```text
Validate every record
Create audit logs
Report failures
```

---

## 62. Property Import

Future feature:

```text
CSV/Excel import
```

Imported records should initially become:

```text
draft
```

Do not automatically publish imported properties.

---

## 63. Property Search Visibility

Public search requires:

```text
published
+
public visibility
+
valid property data
```

Internal statuses must not leak into public search.

---

## 64. Property SEO

Each property may contain:

```text
seoTitle
seoDescription
ogImage
canonicalUrl
```

Defaults can be generated from property information.

---

## 65. Property Enquiries

Property should connect to:

```text
leads
```

Conceptually:

```text
Property
   ↓
Enquiry
   ↓
Lead
   ↓
Agent
```

CRM details are defined separately.

---

## 66. Property Viewings

A property can have multiple:

```text
viewings
```

New viewing requests should stop when:

```text
sold
rented
```

or according to company policy.

---

## 67. Property Permissions

Recommended:

```text
Agent
  create
  edit assigned
  submit
  view assigned

Admin
  view all
  edit all
  approve
  reject
  publish
  pause
  reserve
  mark sold/rented
  archive
  assign

Super Admin
  all
```

---

## 68. Property Form Sections

Recommended form:

```text
1. Basic Information
2. Transaction
3. Property Details
4. Pricing
5. Location
6. Features
7. Amenities
8. Media
9. Agent Assignment
10. SEO
11. Publication
12. Internal Notes
```

---

## 69. Basic Information

```text
Title
Property Type
Purpose
Reference
Description
```

---

## 70. Transaction

```text
Sale/Rent
Price
Currency
Rental period
Availability
```

---

## 71. Property Details

Dynamic fields such as:

```text
Bedrooms
Bathrooms
Built-up Area
Plot Area
Floor
Parking
Year Built
Furnished
```

---

## 72. Location

```text
Governorate
City
Area
Neighborhood
Project
Address
Latitude
Longitude
```

Support map-based coordinate selection.

---

## 73. Features and Amenities

Use searchable selection.

Example:

```text
[x] Swimming Pool
[x] Gym
[x] Parking
[ ] Sea View
```

---

## 74. Media

Allow:

```text
Upload
Drag/drop
Reorder
Set primary
Delete
Edit alt text
```

---

## 75. SEO

Fields:

```text
SEO title
Meta description
Social image
Canonical URL
```

Provide automatic defaults.

---

## 76. Internal Notes

Admin/agent only:

```text
Owner information
Access instructions
Internal comments
Negotiation notes
```

Never expose these through public APIs.

---

## 77. Publication Controls

Admin:

```text
Status
Visibility
Featured
Publish date
Expiry date
```

---

## 78. Property API

Recommended:

```http
GET    /api/properties
POST   /api/properties
GET    /api/properties/:id
PATCH  /api/properties/:id
DELETE /api/properties/:id
```

Workflow actions:

```http
POST /api/properties/:id/submit
POST /api/properties/:id/approve
POST /api/properties/:id/reject
POST /api/properties/:id/publish
POST /api/properties/:id/pause
POST /api/properties/:id/reserve
POST /api/properties/:id/mark-sold
POST /api/properties/:id/mark-rented
POST /api/properties/:id/archive
POST /api/properties/:id/reassign
```

Use explicit workflow actions instead of allowing arbitrary client-side status changes.

---

## 79. Property Services

Recommended:

```text
src/services/properties/
├── property.service.ts
├── property-workflow.service.ts
├── property-validation.service.ts
├── property-assignment.service.ts
├── property-media.service.ts
├── property-price.service.ts
└── property-publication.service.ts
```

---

## 80. Workflow State Machine

Valid examples:

```text
draft
  → pending_review

pending_review
  → approved
  → rejected
  → draft

approved
  → published

published
  → paused
  → reserved
  → sold
  → rented
  → expired
  → archived

paused
  → published
  → archived

reserved
  → published
  → sold
  → rented
  → archived
```

Invalid transitions must fail server-side.

---

## 81. Publication Events

When published:

```text
property.published
```

may trigger:

```text
Search revalidation
Sitemap update
Saved-search matching
Notifications
Analytics
Cache invalidation
```

Use background jobs for expensive operations.

---

## 82. Property Events

Useful events:

```text
property.created
property.updated
property.submitted
property.approved
property.rejected
property.published
property.paused
property.reserved
property.sold
property.rented
property.archived
property.price_changed
property.agent_assigned
```

---

## 83. Definition of Done

```text
[ ] Property collection
[ ] Property reference
[ ] Property lifecycle
[ ] Status model
[ ] Availability model
[ ] Dynamic property fields
[ ] Property creation
[ ] Drafts
[ ] Submission
[ ] Admin review
[ ] Rejection
[ ] Change requests
[ ] Approval
[ ] Publishing
[ ] Pause
[ ] Reservation
[ ] Sold
[ ] Rented
[ ] Expiry
[ ] Archive
[ ] Agent assignment
[ ] Assignment history
[ ] Price history
[ ] Media
[ ] Amenities
[ ] Features
[ ] Location
[ ] Project relationship
[ ] Developer relationship
[ ] SEO fields
[ ] Internal notes
[ ] Audit trail
[ ] Version history
[ ] Duplicate detection
[ ] Bulk operations
[ ] API
[ ] Workflow service
[ ] Publication events
```

---

## 84. Recommended MVP

Build first:

```text
Property CRUD
+
Draft
+
Agent assignment
+
Media
+
Location
+
Amenities
+
Pricing
+
Submit for review
+
Admin approval/rejection
+
Publish
+
Pause
+
Reserved
+
Sold/Rented
+
Archive
+
Property search integration
```

Defer:

```text
Bulk import
Advanced duplicate detection
Complex property-specific workflows
Automated price intelligence
External listing integrations
```

until the core property lifecycle is stable.

---

## 85. Next Document

```text
15-payload-cms-architecture.md
```

It should define:

```text
Collections
Globals
Fields
Relationships
Access Control
Hooks
Versions
Drafts
Localization
Media
Admin UI
Jobs
Validation
API
Database integration
```

---

## 09-search-module.md

# Real Estate Listing Portal — Search & Discovery Architecture

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 33 — Search & Discovery Architecture  
**Version:** 1.0

---

## 1. Purpose

This document defines the property search and discovery system.

The search experience must allow customers to quickly discover relevant:

```text
Properties
Projects
Locations
```

The initial implementation should use:

```text
PostgreSQL
+
PostGIS
```

without requiring a dedicated search engine.

The architecture must allow migration to:

```text
OpenSearch
Elasticsearch
Algolia
```

later if inventory or query complexity requires it.

---

# 2. Search Architecture

```text
Next.js Search UI
        │
        ▼
Search API
        │
        ▼
Property Search Service
        │
   ┌────┴───────────────┐
   ▼                    ▼
PostgreSQL           PostGIS
   │                    │
   └────────┬───────────┘
            ▼
       Search Results
```

---

# 3. Search Responsibilities

Search service handles:

```text
Keyword search
Property filters
Location filters
Price filters
Specification filters
Amenities
Features
Map bounds
Radius
Sorting
Pagination
Ranking
```

---

# 4. Searchable Inventory

Public property search should normally include only:

```text
status = published
```

and properties allowed by:

```text
visibility = public
```

if visibility is implemented.

---

# 5. Search Endpoint

Recommended:

```text
GET /api/v1/properties/search
```

Example:

```text
/api/v1/properties/search
  ?purpose=sale
  &propertyType=villa
  &location=muscat
  &minPrice=50000
  &maxPrice=150000
```

---

# 6. Search URL

The browser URL should represent search state.

Example:

```text
/properties?purpose=sale&type=villa&location=muscat
```

Benefits:

```text
Shareable
Bookmarkable
Back/forward support
Analytics
SEO control
```

---

# 7. Search Parameters

Recommended:

```text
q
purpose
category
propertyType
location
project
developer
minPrice
maxPrice
bedrooms
bathrooms
minArea
maxArea
furnishing
condition
completionStatus
amenities
features
sort
page
limit
```

---

# 8. Map Parameters

Optional:

```text
north
south
east
west
```

or:

```text
lat
lng
radius
```

Do not expose unnecessary internal search parameters.

---

# 9. Keyword Search

Search field:

```text
q
```

can search:

```text
Property title
Description
Reference
Location name
Project name
Developer name
Features
```

---

# 10. Search Text Normalization

Normalize:

```text
Case
Whitespace
Punctuation
```

Handle common variations where practical.

Example:

```text
3 bed
3 bedroom
3 bedrooms
```

can be interpreted consistently if the search parser supports it.

---

# 11. Full-Text Search

PostgreSQL can provide:

```text
Full-text search
```

through:

```text
tsvector
tsquery
```

or application-generated search expressions.

---

# 12. Search Vector

Potential searchable fields:

```text
title
shortDescription
description
property reference
location name
project name
developer name
```

Do not index private/internal fields.

---

# 13. Search Weighting

Possible weighting:

```text
Title          A
Reference      A
Location       B
Project        B
Property type  B
Description    C
Features       C
```

Exact weighting should be validated using real search behavior.

---

# 14. Search Relevance

Ranking can consider:

```text
Exact match
Prefix match
Full-text rank
Location match
Property type
Freshness
Featured status
```

---

# 15. Exact Reference Search

If:

```text
q = PROP-000125
```

search should prioritize exact reference match.

---

# 16. Property Type Filter

Example:

```text
type=villa
```

Only return:

```text
Villa
```

---

# 17. Purpose Filter

Values:

```text
sale
rent
```

Example:

```text
purpose=sale
```

---

# 18. Category Filter

Values:

```text
residential
commercial
land
```

---

# 19. Location Filter

Search can accept:

```text
location=muscat
```

and include descendants where appropriate.

Example:

```text
Muscat
 ↓
Areas
 ↓
Properties
```

---

# 20. Location Descendant Search

If user selects:

```text
Muscat
```

the system may include:

```text
Areas within Muscat
```

provided the hierarchy identifies them as descendants.

---

# 21. Exact Location Search

If user selects:

```text
Al Mouj
```

search should target:

```text
Al Mouj
```

rather than all of Muscat.

---

# 22. Project Filter

Example:

```text
project=project-slug
```

Returns properties associated with the project.

---

# 23. Developer Filter

Example:

```text
developer=developer-slug
```

Returns developer-associated properties.

---

# 24. Price Filter

Parameters:

```text
minPrice
maxPrice
```

Validation:

```text
minPrice >= 0
maxPrice >= minPrice
```

---

# 25. Rental Price

For rentals:

```text
priceType
```

must be respected.

Example:

```text
monthly
yearly
```

Do not compare monthly and yearly prices as if they are the same unit.

---

# 26. Bedroom Filter

Examples:

```text
bedrooms=3
```

or:

```text
minBedrooms=3
```

Recommended UI:

```text
Studio
1+
2+
3+
4+
5+
```

---

# 27. Bathroom Filter

Support:

```text
minBathrooms
```

Example:

```text
3+
```

---

# 28. Area Filter

Parameters:

```text
minArea
maxArea
```

Primary unit:

```text
sqm
```

---

# 29. Furnishing Filter

Values:

```text
unfurnished
semi_furnished
fully_furnished
```

---

# 30. Completion Filter

Values:

```text
ready
under_construction
off_plan
```

---

# 31. Amenities Filter

Example:

```text
amenities=pool,gym,parking
```

Define whether multiple values mean:

```text
AND
```

or:

```text
OR
```

Recommended default:

```text
AND
```

for selected required amenities.

---

# 32. Features Filter

Same approach as amenities.

Example:

```text
features=sea-view,balcony
```

---

# 33. Multiple Property Types

Example:

```text
type=villa,apartment
```

Recommended semantics:

```text
OR
```

---

# 34. Filter Logic

Recommended:

```text
Different filter categories → AND

Multiple values inside same category → OR
```

Example:

```text
Villa OR Apartment
AND
Muscat
AND
Sale
AND
Price <= 150K
```

---

# 35. Search Result Count

Return:

```text
results
total
page
limit
```

or cursor metadata.

---

# 36. Pagination

MVP:

```text
page
limit
```

Future/high-scale:

```text
cursor
```

---

# 37. Maximum Page Size

Never allow unlimited:

```text
limit
```

Example:

```text
default = 24
maximum = 100
```

The final limits should be performance-tested.

---

# 38. Default Page Size

Recommended:

```text
24
```

for desktop grid layouts.

---

# 39. Sort Options

Recommended:

```text
relevance
newest
price_asc
price_desc
area_asc
area_desc
```

Optional:

```text
featured
distance
```

---

# 40. Default Sort

If keyword search exists:

```text
relevance
```

Otherwise:

```text
featured/newest
```

according to business policy.

---

# 41. Featured Ranking

If featured listings are enabled:

```text
Featured
```

may influence ranking.

Do not allow featured status to completely override relevance unless explicitly required.

---

# 42. New Property Ranking

Use:

```text
publishedAt
```

for freshness.

Do not rely on manually maintained:

```text
isNew
```

unless required.

---

# 43. Distance Sorting

When a location coordinate is supplied:

```text
distance
```

can be used.

Example:

```text
Nearest first
```

---

# 44. Relevance Ranking

Example conceptual ranking:

```text
Exact reference match
>
Exact title match
>
Location match
>
Property type match
>
Full-text relevance
>
Freshness
>
Featured
```

Actual weights should be tuned from analytics.

---

# 45. Search Facets

Search response can provide counts:

```text
Property types
Locations
Bedrooms
Amenities
```

Example:

```text
Villa (32)
Apartment (18)
Townhouse (7)
```

---

# 46. Facet Performance

Do not calculate expensive facet aggregations unnecessarily.

For MVP:

```text
Common filters only
```

can be sufficient.

---

# 47. Price Facets

Optional:

```text
Price ranges
```

Example:

```text
Under 50K
50K–100K
100K–150K
150K+
```

Use business-relevant ranges.

---

# 48. Location Facets

Show:

```text
Location
Count
```

Example:

```text
Muscat (45)
Seeb (21)
Qurum (12)
```

Counts must reflect the active search context.

---

# 49. Search Autocomplete

Endpoint:

```text
GET /api/v1/search/suggestions?q=...
```

Return grouped suggestions:

```text
Locations
Projects
Properties
Developers
```

---

# 50. Autocomplete UI

Example:

```text
Search
 ├── Locations
 │    Al Mouj
 │    Qurum
 │
 ├── Projects
 │    Project A
 │
 └── Properties
      Villa in Al Mouj
```

---

# 51. Autocomplete Debounce

Use:

```text
200–300ms
```

depending on UX and API performance.

---

# 52. Autocomplete Result Limit

Example:

```text
5–10 results per group
```

Do not return huge suggestion lists.

---

# 53. Recent Searches

Optional customer feature:

```text
Recent searches
```

Store locally or server-side depending on requirements.

Do not store unnecessary search history indefinitely.

---

# 54. Saved Searches

Saved searches are separate from temporary search state.

Store:

```text
Name
Filters
Notification settings
```

---

# 55. Saved Search Matching

When a new property is published:

```text
New property
 ↓
Match saved searches
 ↓
Queue notification
```

This should run asynchronously.

---

# 56. Map Search

Map search uses:

```text
Current viewport
+
Existing filters
```

---

# 57. Map Bounding Box

Parameters:

```text
north
south
east
west
```

Backend performs PostGIS query.

---

# 58. Radius Search

Parameters:

```text
lat
lng
radius
```

Example:

```text
radius = 5000 meters
```

---

# 59. Map Result Payload

Return only:

```text
id
slug
title
price
latitude
longitude
primaryImage
propertyType
bedrooms
area
```

Do not return full descriptions.

---

# 60. Map Clustering

At high density:

```text
Cluster
```

instead of returning thousands of markers.

---

# 61. Search and Map Consistency

List and map must use the same:

```text
filters
status rules
visibility rules
```

---

# 62. Search Cache

Cache public search requests where safe.

Potential key:

```text
search:
purpose=sale
type=villa
location=muscat
page=1
```

---

# 63. Cache TTL

MVP can use short TTL:

```text
30–120 seconds
```

plus event-driven invalidation.

Exact TTL should be based on traffic and update frequency.

---

# 64. Cache Invalidation

Invalidate search cache when:

```text
Property published
Property unpublished
Price changed
Status changed
Location changed
Property type changed
```

---

# 65. Cache Personalization

Do not use shared public cache for:

```text
Customer-specific results
Agent-specific results
Private properties
```

---

# 66. Search Query Optimization

Use:

```text
Database indexes
Composite indexes
PostGIS GIST index
Full-text indexes
Query limits
```

---

# 67. Database Indexes

Potential indexes:

```text
status
purpose
propertyType
location
project
developer
price
bedrooms
bathrooms
area
publishedAt
```

---

# 68. Composite Indexes

Potential:

```text
(status, purpose)
(status, propertyType)
(status, location)
(status, publishedAt)
(status, price)
```

Only retain indexes that support actual query patterns.

---

# 69. Full-Text Index

Use PostgreSQL:

```text
GIN
```

index for the search vector where appropriate.

---

# 70. Spatial Index

Use:

```text
GIST
```

for the PostGIS property coordinate.

---

# 71. Search Service

Recommended:

```text
src/services/search/
├── property-search.service.ts
├── search-parser.ts
├── search-ranking.service.ts
├── search-facets.service.ts
├── autocomplete.service.ts
├── map-search.service.ts
└── search-cache.service.ts
```

---

# 72. Search Parser

Responsible for:

```text
Validate query
Normalize values
Convert URL parameters
Resolve location
Parse price
Parse numeric ranges
```

---

# 73. Search Validation

Reject:

```text
Invalid price
Invalid coordinates
Invalid sort
Huge limit
Malformed filters
```

---

# 74. Search DTO

Example:

```ts
type PropertySearchQuery = {
  q?: string
  purpose?: string
  propertyType?: string[]
  location?: string
  project?: string
  minPrice?: number
  maxPrice?: number
  minBedrooms?: number
  minBathrooms?: number
  minArea?: number
  maxArea?: number
  amenities?: string[]
  features?: string[]
  sort?: string
  page?: number
  limit?: number
}
```

---

# 75. Search Response

Example:

```json
{
  "items": [],
  "pagination": {
    "page": 1,
    "limit": 24,
    "total": 124,
    "totalPages": 6
  },
  "facets": {},
  "query": {}
}
```

---

# 76. Empty Search

When no properties match:

```text
No properties found
```

Show:

```text
Clear filters
Broaden search
Nearby locations
```

---

# 77. Search Suggestions on Empty Results

Possible suggestions:

```text
Increase budget
Remove bedroom filter
Expand location
Try nearby areas
```

Do not automatically alter filters.

---

# 78. Search Error

If API fails:

```text
We couldn't load properties.
```

Actions:

```text
Retry
```

Preserve the user's search state.

---

# 79. Search Loading

Desktop:

```text
Skeleton cards
```

Mobile:

```text
Skeleton list
```

Map:

```text
Map loading state
```

---

# 80. Search Result URL Canonicalization

Avoid duplicate URLs caused by parameter ordering.

Example:

```text
?type=villa&purpose=sale
```

and:

```text
?purpose=sale&type=villa
```

should resolve to the same canonical representation if indexed.

---

# 81. SEO and Search Pages

Do not automatically index every filter combination.

Recommended:

```text
Index:
Curated location pages
Curated category pages
Important search landing pages

Noindex:
Arbitrary filter combinations
Deep pagination where appropriate
Personalized searches
```

---

# 82. SEO Search Landing Pages

Future:

```text
/properties-for-sale/muscat
/villas-for-sale/muscat
/apartments-for-rent/muscat
```

These should be deliberately curated/templated.

---

# 83. Search Analytics

Track:

```text
Search submitted
Search filters used
Search result count
Property clicked
Search result position
No-result search
Map search
Autocomplete selection
```

---

# 84. Search Event

Example:

```text
search.performed
```

Data:

```text
filters
resultCount
source
timestamp
```

Avoid storing unnecessary personal information.

---

# 85. Search Conversion

Track:

```text
Search
 ↓
Property view
 ↓
Enquiry
```

and:

```text
Search
 ↓
Property view
 ↓
Viewing
```

This helps optimize ranking.

---

# 86. Zero-Result Analytics

Track queries that produce:

```text
0 results
```

This is useful for:

```text
Inventory planning
SEO
New property acquisition
Filter optimization
```

---

# 87. Popular Searches

Admin analytics can show:

```text
Most searched locations
Most searched property types
Most common budgets
Popular bedrooms
```

Use aggregated data.

---

# 88. Search Ranking Analytics

Measure:

```text
Click-through rate
Enquiry rate
Viewing rate
Conversion rate
```

by:

```text
Search query
Property
Position
```

---

# 89. Anti-Abuse

Protect search API with:

```text
Rate limiting
Maximum query complexity
Pagination limits
```

---

# 90. Search Security

Do not allow:

```text
Raw SQL
Unvalidated sort fields
Unbounded limits
Private field queries
```

---

# 91. Sort Field Whitelist

Only allow:

```text
relevance
newest
price_asc
price_desc
area_asc
area_desc
distance
```

---

# 92. Filter Whitelist

Only allow known:

```text
property fields
```

Do not expose arbitrary database fields through query parameters.

---

# 93. SQL Safety

Use:

```text
Parameterized queries
```

for custom PostgreSQL/PostGIS queries.

---

# 94. Search Architecture Abstraction

Create:

```text
SearchProvider
```

interface.

Example:

```text
search()
suggest()
facets()
nearby()
```

Current implementation:

```text
PostgresSearchProvider
```

Future:

```text
OpenSearchProvider
```

---

# 95. Why Abstract Search

This allows migration:

```text
PostgreSQL
 ↓
OpenSearch
```

without rewriting:

```text
Frontend
Search API
Search UI
```

---

# 96. PostgreSQL First

MVP recommendation:

```text
PostgreSQL + PostGIS
```

because it reduces:

```text
Infrastructure
Cost
Operational complexity
Synchronization problems
```

---

# 97. When to Consider OpenSearch

Consider a dedicated engine when:

```text
Inventory becomes large
Full-text relevance becomes complex
Facets become expensive
Autocomplete needs become advanced
Search latency becomes unacceptable
```

Do not introduce it simply because it is available.

---

# 98. Search Index Synchronization

If OpenSearch is introduced:

```text
Property change
 ↓
Payload event
 ↓
Queue
 ↓
Search indexing worker
 ↓
OpenSearch
```

---

# 99. Reindexing

Must support:

```text
Full reindex
Partial reindex
Failed document retry
```

---

# 100. Search Index Document

Future OpenSearch document:

```text
propertyId
reference
title
description
purpose
propertyType
location
project
developer
price
bedrooms
bathrooms
area
amenities
features
coordinates
publishedAt
featured
```

Never index:

```text
Private owner data
Internal notes
Private documents
```

---

# 101. Search Index Versioning

Use index aliases/versioning:

```text
properties_v1
properties_v2
```

then:

```text
Alias → current index
```

for zero-downtime migration.

---

# 102. Search Cache vs Search Index

They solve different problems.

```text
Search index
→ finding/ranking data

Cache
→ avoiding repeated computation
```

Do not use cache as the primary search data store.

---

# 103. Search Result Hydration

If using a dedicated search engine:

```text
Search index
 ↓
IDs
 ↓
Backend validation/hydration
 ↓
Public property DTO
```

This prevents stale/private fields from leaking.

---

# 104. Search Result Consistency

For PostgreSQL-first MVP:

```text
Database = source of truth
```

For future OpenSearch:

```text
PostgreSQL = source of truth
OpenSearch = search projection
```

---

# 105. Search Failure Strategy

If dedicated search engine fails:

```text
Fallback to PostgreSQL
```

if performance permits.

---

# 106. Search Availability

Public website should degrade gracefully.

If advanced search fails:

```text
Basic property browsing
```

should remain available.

---

# 107. Recommended Search UI

Desktop:

```text
┌─────────────────────────────────────────────────────┐
│ Search location / keyword                           │
├───────────────┬───────────────────────┬─────────────┤
│ Filters       │ Property Results      │ Map         │
│               │                       │             │
│ Price         │ Card                  │             │
│ Type          │ Card                  │             │
│ Bedrooms      │ Card                  │             │
│ Amenities     │ Card                  │             │
└───────────────┴───────────────────────┴─────────────┘
```

Mobile:

```text
Search
 ↓
Sort | Filter | Map
 ↓
Property cards
```

---

# 108. Search UX Rules

Search should:

```text
Respond quickly
Preserve filters
Use URL state
Provide clear result counts
Show loading state
Handle zero results
Handle API failures
```

---

# 109. Search Definition of Done

```text
[ ] Search API
[ ] Query parser
[ ] Keyword search
[ ] Full-text search
[ ] Property filters
[ ] Location filters
[ ] Price
[ ] Bedrooms
[ ] Bathrooms
[ ] Area
[ ] Amenities
[ ] Features
[ ] Sorting
[ ] Pagination
[ ] Facets
[ ] Autocomplete
[ ] Map bounds
[ ] Radius
[ ] Distance sorting
[ ] Search caching
[ ] Search analytics
[ ] Zero-result tracking
[ ] Rate limiting
[ ] Security
[ ] PostgreSQL indexes
[ ] PostGIS index
[ ] Search provider abstraction
[ ] Tests
```

---

# 110. Recommended Implementation Order

```text
1. Search DTO
2. Search parser
3. Basic published-property query
4. Property filters
5. Sorting
6. Pagination
7. PostgreSQL full-text search
8. Location filtering
9. PostGIS radius search
10. Map bounding-box search
11. Autocomplete
12. Facets
13. Search ranking
14. Cache
15. Search analytics
16. Zero-result analytics
17. API rate limiting
18. Search provider abstraction
19. E2E tests
20. Performance optimization
```

---

# 111. Next Document

```text
34-lead-management-and-crm-architecture.md
```

It should define:

```text
Lead capture
Lead sources
Lead lifecycle
Lead statuses
Lead assignment
Agent ownership
Lead scoring
Lead activities
Calls
WhatsApp
Email
Notes
Follow-ups
Tasks
Lead-to-property relationship
Lead-to-viewing relationship
Customer profiles
Duplicate detection
Conversion
Lost reasons
CRM dashboard
Notifications
Audit trail
```

---

## 10-lead-crm-module.md

# Real Estate Listing Portal — Lead Management & CRM Architecture

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 34 — Lead Management & CRM Architecture  
**Version:** 1.0

---

## 1. Purpose

This document defines the CRM and lead-management system for the single real estate company.

The CRM must manage:

```text
Customers
Leads
Properties
Agents
Enquiries
Activities
Follow-ups
Viewings
Notes
Assignments
Conversions
Lost leads
Notifications
Audit history
```

The system is **not a multi-agency CRM**.

All agents belong to the same company.

---

# 2. CRM Architecture

```text
Website
Customer Portal
WhatsApp
Phone
Email
Other Sources
      │
      ▼
 Lead Capture
      │
      ▼
   Leads
      │
      ├──────────────► Agent Assignment
      │
      ├──────────────► Activities
      │
      ├──────────────► Follow-ups
      │
      ├──────────────► Viewings
      │
      └──────────────► Conversion
```

---

# 3. Core CRM Collections

Recommended:

```text
users
customers
leads
lead-activities
lead-follow-ups
lead-assignment-history
lead-status-history
lead-notes
lead-sources
lead-lost-reasons
```

Some entities can share the Payload `users` collection where appropriate.

---

# 4. Customer Model

A customer is the person interested in property.

Fields:

```text
name
email
phone
alternatePhone
preferredLanguage
preferredContactMethod
country
notes
status
```

Optional:

```text
dateOfBirth
nationality
```

Only collect personal information that is genuinely required.

---

# 5. Customer vs Lead

A customer is:

```text
Person
```

A lead is:

```text
A specific sales opportunity/interaction
```

Example:

```text
Customer: Ahmed
Lead 1 → Villa in Al Mouj
Lead 2 → Apartment in Qurum
```

One customer can have multiple leads.

---

# 6. Lead Collection

Recommended:

```text
leads
```

Fields:

```text
leadNumber
customer
property
project
source
status
priority
assignedAgent
score
budget
requirements
message
preferredContactMethod
nextFollowUpAt
lastContactedAt
convertedAt
lostAt
lostReason
createdAt
updatedAt
```

---

# 7. Lead Number

Generate a unique reference:

```text
LEAD-000001
LEAD-000002
```

Must never be reused.

Database constraint:

```text
UNIQUE(leadNumber)
```

---

# 8. Lead Sources

Collection:

```text
lead-sources
```

Examples:

```text
Website
Property Enquiry
Viewing Request
WhatsApp
Phone
Email
Walk-in
Referral
Social Media
Google Ads
Meta Ads
Campaign
Direct
```

---

# 9. Lead Source Tracking

Store:

```text
source
sourceDetail
campaign
utmSource
utmMedium
utmCampaign
utmContent
utmTerm
landingPage
referrer
```

Only capture UTM/referrer data when available and appropriate.

---

# 10. Lead Status

Recommended:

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

Optional:

```text
unresponsive
on_hold
```

---

# 11. Lead Lifecycle

```text
New
 ↓
Assigned
 ↓
Contacted
 ↓
Qualified
 ↓
Viewing Requested
 ↓
Viewing Scheduled
 ↓
Negotiating
 ↓
Converted
```

Alternative:

```text
Any active stage
 ↓
Lost
```

---

# 12. New

Lead has been created but not processed.

Target:

```text
Fast response
```

---

# 13. Assigned

Lead has an assigned agent.

---

# 14. Contacted

Agent has successfully contacted the customer.

---

# 15. Qualified

Customer has genuine interest and sufficient requirements are known.

---

# 16. Viewing Requested

Customer requested an in-person/property viewing.

---

# 17. Viewing Scheduled

Viewing appointment has been confirmed.

---

# 18. Negotiating

Customer is discussing:

```text
Price
Terms
Availability
Contract
```

---

# 19. Converted

Lead resulted in a successful business outcome.

Examples:

```text
Sale
Rental
```

---

# 20. Lost

Lead is no longer active.

A lost reason should be required.

---

# 21. Lost Reasons

Collection:

```text
lead-lost-reasons
```

Examples:

```text
Price too high
Bought another property
Rented elsewhere
Not responding
Changed requirements
Not interested
Property unavailable
Duplicate lead
Invalid enquiry
Other
```

---

# 22. Lead Priority

Recommended:

```text
low
normal
high
urgent
```

Priority should be adjustable by authorized staff.

---

# 23. Lead Score

Optional numeric:

```text
0–100
```

Example factors:

```text
Budget
Property match
Response
Viewing request
Engagement
Urgency
```

Do not make automated scoring a critical business decision without review.

---

# 24. Lead Requirements

Store structured requirements:

```text
purpose
propertyTypes
locations
minBudget
maxBudget
bedrooms
bathrooms
minArea
maxArea
furnishing
moveInDate
```

This supports:

```text
Customer-property matching
```

---

# 25. Lead Property Relationship

A lead may reference:

```text
property
```

when the enquiry originates from a specific property.

---

# 26. Lead Project Relationship

Optional:

```text
project
```

for project-level enquiries.

---

# 27. General Property Search Lead

A lead may not have a specific property.

Example:

```text
Customer wants:
3-bedroom villa
Muscat
Budget OMR 120K
```

In this case:

```text
property = null
```

but requirements are populated.

---

# 28. Lead Assignment

Field:

```text
assignedAgent
```

Relationship:

```text
users
```

Agent must have:

```text
role = agent
```

---

# 29. Assignment Strategy

MVP:

```text
Manual assignment
```

Admin assigns lead to an agent.

Future:

```text
Round robin
Location-based assignment
Property-based assignment
Workload-based assignment
```

---

# 30. Manual Assignment

Flow:

```text
New lead
 ↓
Admin
 ↓
Select agent
 ↓
Assign
 ↓
Notify agent
```

---

# 31. Assignment History

Collection:

```text
lead-assignment-history
```

Fields:

```text
lead
previousAgent
newAgent
changedBy
reason
createdAt
```

---

# 32. Lead Status History

Collection:

```text
lead-status-history
```

Fields:

```text
lead
fromStatus
toStatus
changedBy
reason
createdAt
```

---

# 33. Lead Activities

Collection:

```text
lead-activities
```

Types:

```text
call
email
whatsapp
sms
note
meeting
viewing
status_change
assignment
follow_up
```

---

# 34. Activity Fields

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

# 35. Call Activity

Fields:

```text
direction
duration
outcome
notes
```

Direction:

```text
inbound
outbound
```

---

# 36. WhatsApp Activity

Possible:

```text
messageSent
messageReceived
```

Do not store full message histories unless required and legally/operationally justified.

---

# 37. Email Activity

Store metadata:

```text
subject
direction
status
messageId
sentAt
```

Avoid storing sensitive full email content unless needed.

---

# 38. Notes

Collection:

```text
lead-notes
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

# 39. Internal Notes

Internal CRM notes must never appear in:

```text
Customer portal
Public API
Public property page
```

---

# 40. Follow-ups

Collection:

```text
lead-follow-ups
```

Fields:

```text
lead
assignedTo
dueAt
type
title
description
priority
status
completedAt
createdBy
```

---

# 41. Follow-up Types

Examples:

```text
Call
WhatsApp
Email
Send property options
Price discussion
Viewing confirmation
Contract follow-up
```

---

# 42. Follow-up Status

```text
pending
completed
cancelled
overdue
```

Overdue can be derived from:

```text
dueAt < now
AND
status = pending
```

---

# 43. Follow-up Dashboard

Agent should see:

```text
Due today
Overdue
Upcoming
Completed
```

---

# 44. Lead Timeline

Display chronological activity:

```text
Lead created
 ↓
Assigned to Ajin
 ↓
Called customer
 ↓
Customer requested viewing
 ↓
Viewing scheduled
 ↓
Follow-up completed
```

---

# 45. Customer Timeline

Customer profile can show:

```text
Leads
Enquiries
Viewings
Favorites
Saved searches
```

Only authorized staff can see internal CRM information.

---

# 46. Duplicate Detection

Potential duplicate criteria:

```text
Email
Phone
```

Strongest matching fields:

```text
Normalized phone
Normalized email
```

---

# 47. Duplicate Lead Detection

A new enquiry should check:

```text
Existing customer
Active lead
Same property
Recent activity
```

---

# 48. Duplicate Strategy

Do not automatically merge records.

Instead:

```text
Potential duplicate
```

with admin review.

---

# 49. Customer Matching

When a new lead arrives:

```text
Normalize email
Normalize phone
 ↓
Find customer
 ↓
Existing customer?
 ├─ Yes → attach lead
 └─ No → create customer
```

---

# 50. Lead Creation

Website enquiry:

```text
Property page
 ↓
Enquiry form
 ↓
API validation
 ↓
Find/create customer
 ↓
Create lead
 ↓
Create activity
 ↓
Queue notification
```

---

# 51. Viewing Lead

When customer requests a viewing:

```text
Viewing request
 ↓
Find/create customer
 ↓
Find/create lead
 ↓
Create viewing
 ↓
Notify agent
```

---

# 52. WhatsApp Lead

If WhatsApp integration is enabled:

```text
WhatsApp conversation
 ↓
Webhook
 ↓
Lead matching
 ↓
Activity
 ↓
Agent notification
```

Exact implementation depends on the selected WhatsApp provider/API.

---

# 53. Phone Lead

Phone enquiries can be manually entered:

```text
Agent
 ↓
Create lead
 ↓
Customer
 ↓
Property
```

Future telephony integration can automate call metadata.

---

# 54. Email Lead

Inbound email can optionally create leads through:

```text
Email provider webhook
```

Example:

```text
website@company.com
```

---

# 55. Lead Notifications

Notify assigned agent for:

```text
New lead
New message
Viewing request
Follow-up due
Lead reassignment
Customer response
```

---

# 56. Admin Notifications

Admin can receive:

```text
Unassigned lead
High-priority lead
Overdue follow-up
Failed assignment
```

---

# 57. Lead Response Time

Store:

```text
createdAt
firstContactedAt
```

Then calculate:

```text
First response time
```

Useful KPI.

---

# 58. SLA

Optional:

```text
New lead should be contacted within X minutes
```

The exact SLA must be defined by the company.

---

# 59. SLA Monitoring

Dashboard:

```text
Within SLA
At risk
Overdue
```

---

# 60. Lead Conversion

When converted:

```text
status = converted
convertedAt
convertedBy
```

Optional:

```text
transactionType
transactionValue
```

---

# 61. Conversion Types

```text
sale
rent
other
```

---

# 62. Conversion Value

Optional:

```text
transactionValue
currency
```

Do not expose commission/revenue information to unauthorized agents.

---

# 63. Lost Lead

Required:

```text
lostReason
lostAt
lostBy
```

Optional:

```text
lostNotes
```

---

# 64. Reopening Lost Lead

Authorized staff can:

```text
lost → contacted
```

if the customer returns.

Record the action in status history.

---

# 65. Lead Ownership

Only the assigned agent should normally manage the lead.

Admin can:

```text
View
Edit
Assign
Reassign
```

---

# 66. Agent Access

Agent can see:

```text
Assigned leads
Assigned properties
Assigned viewings
Relevant customer information
```

Agent should not automatically see all company CRM data.

---

# 67. Admin Access

Admin can:

```text
View all leads
Assign
Reassign
Edit
Close
Convert
View reports
```

---

# 68. Super Admin

Super Admin can:

```text
Manage CRM configuration
Manage roles
Manage users
Access audit logs
```

---

# 69. Customer Access

Customer can see:

```text
Own enquiries
Own viewings
Own profile
Own favorites
```

Customer cannot see:

```text
Internal notes
Agent notes
Lead score
Internal status
```

unless explicitly designed for customer visibility.

---

# 70. CRM Dashboard

Admin dashboard:

```text
New leads
Unassigned
Open leads
Qualified
Today's follow-ups
Overdue
Viewings
Conversions
Lost
```

---

# 71. Agent Dashboard

Agent dashboard:

```text
My new leads
My follow-ups
Today's viewings
Overdue tasks
Open leads
Conversions
```

---

# 72. Lead Filters

Admin/agent can filter by:

```text
Status
Priority
Agent
Source
Property
Project
Location
Created date
Follow-up date
```

---

# 73. Lead Search

Search:

```text
Lead number
Customer name
Phone
Email
Property reference
```

Phone/email search must respect authorization.

---

# 74. Lead Sorting

Recommended:

```text
Newest
Oldest
Priority
Follow-up due
Last contacted
```

---

# 75. Lead Detail Page

Structure:

```text
Customer
 ↓
Lead summary
 ↓
Property
 ↓
Requirements
 ↓
Status
 ↓
Agent
 ↓
Timeline
 ↓
Activities
 ↓
Follow-ups
 ↓
Viewings
```

---

# 76. Quick Actions

Agent:

```text
Call
WhatsApp
Email
Add note
Schedule follow-up
Book viewing
Change status
```

---

# 77. Customer Contact Links

Use:

```text
tel:
mailto:
WhatsApp
```

only when the corresponding information exists and the user has permission.

---

# 78. Lead Status Transitions

Recommended:

```text
new → assigned
assigned → contacted
contacted → qualified
qualified → viewing_requested
viewing_requested → viewing_scheduled
viewing_scheduled → negotiating
negotiating → converted
```

At any active stage:

```text
→ lost
```

---

# 79. Status Validation

Do not permit arbitrary transitions from UI.

Use:

```text
lead-workflow.service.ts
```

---

# 80. Lead Workflow Service

Recommended:

```text
services/leads/
├── lead.service.ts
├── lead-workflow.service.ts
├── lead-assignment.service.ts
├── lead-scoring.service.ts
├── lead-duplicate.service.ts
├── lead-activity.service.ts
├── lead-follow-up.service.ts
└── lead-conversion.service.ts
```

---

# 81. Lead Events

Recommended:

```text
lead.created
lead.assigned
lead.reassigned
lead.contacted
lead.qualified
lead.viewing_requested
lead.viewing_scheduled
lead.negotiating
lead.converted
lead.lost
lead.reopened
lead.follow_up_due
```

---

# 82. Event Consumers

Events may trigger:

```text
Agent notification
Admin notification
Email
WhatsApp
Analytics
Audit
SLA tracking
```

---

# 83. CRM Queue

Background jobs should handle:

```text
Notifications
Follow-up reminders
SLA alerts
Saved-search matching
External integrations
```

---

# 84. Lead Number Search

Index:

```text
leadNumber
```

---

# 85. Lead Database Indexes

Recommended:

```text
leadNumber
customer
assignedAgent
status
priority
source
property
project
createdAt
nextFollowUpAt
```

---

# 86. Composite Indexes

Potential:

```text
assignedAgent + status
status + createdAt
assignedAgent + nextFollowUpAt
source + createdAt
property + status
```

Verify using actual workload.

---

# 87. CRM Audit Trail

Record:

```text
Created
Updated
Assigned
Reassigned
Status changed
Converted
Lost
Note added
Follow-up completed
```

---

# 88. Audit Security

Audit logs should not be editable by normal agents.

Recommended:

```text
Admin read
Super Admin management
```

---

# 89. CRM Data Retention

Define retention periods for:

```text
Leads
Activities
Notes
Contact information
Audit logs
```

based on company/legal requirements.

Do not keep personal data indefinitely without a documented reason.

---

# 90. Personal Data

CRM contains personal information:

```text
Name
Phone
Email
Messages
```

Apply:

```text
Least privilege
Access control
Encryption in transit
Secure storage
Retention rules
```

---

# 91. Data Export

Authorized admin may export:

```text
Lead list
Activities
Conversion data
```

Exports should be:

```text
Logged
Permission-protected
Rate-limited
```

---

# 92. Bulk Operations

Admin may need:

```text
Bulk assignment
Bulk status update
Bulk export
```

Every bulk operation should:

```text
Validate permissions
Create audit record
Process safely
```

---

# 93. Bulk Assignment

Example:

```text
Select 20 leads
 ↓
Assign to Agent A
 ↓
Confirm
 ↓
Assignment history
 ↓
Notifications
```

---

# 94. Lead Import

Future:

```text
CSV import
```

Requirements:

```text
Validation
Duplicate detection
Preview
Error report
Rollback strategy
```

---

# 95. CRM Reports

Recommended:

```text
Leads by source
Leads by agent
Leads by property
Conversion rate
Average response time
Viewing conversion
Lost reasons
```

---

# 96. Lead Funnel

Dashboard:

```text
New
 ↓
Contacted
 ↓
Qualified
 ↓
Viewing
 ↓
Negotiating
 ↓
Converted
```

Show:

```text
Count
Conversion %
```

---

# 97. Agent Performance

Metrics:

```text
Leads received
Response time
Contact rate
Qualified rate
Viewing rate
Conversion rate
```

Do not use performance metrics without defining their calculation rules.

---

# 98. Source Performance

Measure:

```text
Website
Google
Meta
WhatsApp
Referral
```

against:

```text
Lead count
Qualified leads
Viewings
Conversions
```

---

# 99. Property Performance

Measure:

```text
Views
Enquiries
Viewings
Conversions
```

This can connect CRM data with property analytics.

---

# 100. Customer-Property Matching

Future service:

```text
Customer requirements
+
Property inventory
 ↓
Matching properties
```

Potential ranking:

```text
Location
Budget
Property type
Bedrooms
Area
Features
```

---

# 101. Matching Notifications

Optional:

```text
Agent receives suggested properties
```

when a suitable new property is published.

---

# 102. CRM API

Recommended:

```text
GET /api/v1/leads
GET /api/v1/leads/:id

POST /api/v1/leads
PATCH /api/v1/leads/:id

POST /api/v1/leads/:id/assign
POST /api/v1/leads/:id/status
POST /api/v1/leads/:id/activity
POST /api/v1/leads/:id/follow-up
POST /api/v1/leads/:id/convert
POST /api/v1/leads/:id/lost
POST /api/v1/leads/:id/reopen
```

---

# 103. Public Lead API

Public endpoint:

```text
POST /api/v1/enquiries
```

It should accept only fields required for lead creation.

Never expose internal CRM fields.

---

# 104. Public Enquiry Flow

```text
Customer
 ↓
Enquiry form
 ↓
Rate limit
 ↓
Validation
 ↓
Spam protection
 ↓
Find/create customer
 ↓
Create lead
 ↓
Notify agent
 ↓
Return success
```

---

# 105. Spam Protection

Protect public lead forms with:

```text
Rate limiting
Bot detection
Honeypot
Provider CAPTCHA when necessary
```

Do not make the UX unnecessarily difficult for genuine users.

---

# 106. Idempotency

Public enquiry submissions should support an idempotency mechanism where appropriate to prevent duplicate submissions caused by retries.

---

# 107. CRM Error Handling

Example:

```json
{
  "success": false,
  "error": {
    "code": "LEAD_CREATE_FAILED",
    "message": "We couldn't submit your enquiry. Please try again."
  }
}
```

Do not expose database errors.

---

# 108. Notification Failure

If agent notification fails:

```text
Lead creation should still succeed
```

Notification should be retried asynchronously.

---

# 109. Transaction Safety

Lead creation may require:

```text
Customer
+
Lead
+
Activity
```

Use a database transaction when these records must be created atomically.

---

# 110. Viewing Relationship

A viewing should reference:

```text
lead
customer
property
agent
```

where applicable.

CRM should not duplicate the complete viewing model.

---

# 111. Property Relationship

A lead can have:

```text
Primary property
```

and potentially:

```text
Interested properties
```

Future option:

```text
lead-property-interest
```

if customers regularly enquire about multiple properties.

---

# 112. Multiple Property Interest

Do not add a complex many-to-many relationship for MVP unless required.

Start with:

```text
lead.property
```

and add multi-property interest later.

---

# 113. Lead Lifecycle Automation

Potential automation:

```text
New lead
 ↓
Auto-assignment
 ↓
Agent notification
 ↓
Follow-up task
```

This should be configurable.

---

# 114. Auto Assignment

Future rules:

```text
Agent availability
Location
Property
Workload
Round robin
```

MVP:

```text
Manual
```

---

# 115. Follow-up Automation

When lead enters:

```text
contacted
```

system may create:

```text
Follow-up in X hours/days
```

Only if company workflow requires it.

---

# 116. Overdue Automation

Scheduled job:

```text
Find pending follow-ups
 ↓
dueAt < now
 ↓
Mark overdue / derive overdue
 ↓
Notify agent
```

---

# 117. Lead Conversion Workflow

```text
Negotiating
 ↓
Confirm business outcome
 ↓
Enter conversion details
 ↓
Converted
 ↓
Create audit event
```

---

# 118. Conversion Validation

Require:

```text
Conversion type
Conversion date
```

Optional:

```text
Transaction value
```

---

# 119. Lost Validation

Require:

```text
Lost reason
```

Optional:

```text
Notes
```

---

# 120. CRM Definition of Done

```text
[ ] Customer model
[ ] Lead model
[ ] Lead number
[ ] Lead sources
[ ] Lead statuses
[ ] Lead priorities
[ ] Lead scoring
[ ] Requirements
[ ] Agent assignment
[ ] Assignment history
[ ] Status history
[ ] Activities
[ ] Notes
[ ] Follow-ups
[ ] Duplicate detection
[ ] Enquiry capture
[ ] Viewing relationship
[ ] Conversion
[ ] Lost reasons
[ ] Notifications
[ ] Dashboard
[ ] Reports
[ ] Search
[ ] Filters
[ ] Audit
[ ] Data retention
[ ] Export
[ ] API
[ ] Spam protection
[ ] Rate limiting
[ ] Tests
```

---

# 121. Recommended Implementation Order

```text
1. Customer model
2. Lead sources
3. Lead collection
4. Lead status model
5. Lead creation API
6. Customer matching
7. Assignment
8. Assignment history
9. Status workflow
10. Activities
11. Notes
12. Follow-ups
13. Duplicate detection
14. Notifications
15. Agent dashboard
16. Admin CRM dashboard
17. Conversion
18. Lost reasons
19. Reports
20. Audit
21. Security
22. Testing
```

---

# 122. Next Document

```text
35-viewing-and-appointment-architecture.md
```

It should define:

```text
Agent working hours
Availability
Blocked time
Viewing slots
Booking
Slot locking
Concurrency
Confirmation
Cancellation
Rescheduling
Customer reminders
Agent reminders
Calendar
Time zones
Buffer time
Minimum notice
Maximum booking window
Viewing status
Viewing history
No-show handling
```

---

## 11-viewing-booking-module.md

# Real Estate Listing Portal — Viewing & Appointment Architecture

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 35 — Viewing & Appointment Architecture  
**Version:** 1.0

---

## 1. Purpose

This document defines the property viewing and appointment system.

The system must allow customers and company staff to:

```text
Request a viewing
Select available dates
Select available time slots
Confirm appointments
Reschedule
Cancel
Complete viewings
Record no-shows
Manage agent availability
Manage blocked time
Send reminders
Track appointment history
```

The system is for one real estate company.

---

# 2. Appointment Architecture

```text
Customer
   │
   ▼
Property
   │
   ▼
Viewing Request
   │
   ▼
Availability Engine
   │
   ▼
Available Slots
   │
   ▼
Booking
   │
   ├── Customer
   ├── Property
   ├── Agent
   └── Time Slot
        │
        ▼
Notifications
```

---

# 3. Core Collections

Recommended:

```text
viewings
agent-availability
agent-blocked-times
viewing-status-history
viewing-notes
```

Optional:

```text
calendar-connections
```

if external calendar synchronization is introduced.

---

# 4. Viewing Collection

Recommended fields:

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
createdAt
updatedAt
```

---

# 5. Viewing Reference

Generate:

```text
VIEW-000001
VIEW-000002
```

Must be unique.

Database constraint:

```text
UNIQUE(reference)
```

---

# 6. Viewing Types

Recommended:

```text
property_viewing
```

Future:

```text
virtual_viewing
office_meeting
```

Only add types when the business requires them.

---

# 7. Viewing Status

Recommended:

```text
requested
pending_confirmation
confirmed
rescheduled
cancelled
completed
no_show
declined
```

---

# 8. Viewing Lifecycle

```text
Requested
 ↓
Pending Confirmation
 ↓
Confirmed
 ↓
Completed
```

Alternative:

```text
Confirmed → Cancelled
Confirmed → Rescheduled
Confirmed → No Show
```

---

# 9. Requested

Customer has submitted a viewing request.

Depending on company policy, the appointment may not yet be confirmed.

---

# 10. Pending Confirmation

Agent/admin must confirm:

```text
Date
Time
Property
Availability
```

---

# 11. Confirmed

Viewing is officially scheduled.

Customer and agent receive confirmation.

---

# 12. Rescheduled

Original appointment was changed.

Maintain the history of previous times.

---

# 13. Cancelled

Viewing will not occur.

Cancellation reason should be stored.

---

# 14. Completed

Agent records that the viewing happened.

Optional:

```text
Outcome
Customer feedback
Next action
```

---

# 15. No Show

Customer or agent did not attend.

Record:

```text
whoNoShowed
notes
```

---

# 16. Declined

Agent/company could not accept the requested viewing.

Reason required.

---

# 17. Agent Availability

Collection:

```text
agent-availability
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

# 18. Weekly Availability

Example:

```text
Monday
09:00–18:00

Tuesday
09:00–18:00

Wednesday
09:00–18:00
```

---

# 19. Multiple Availability Windows

An agent may have:

```text
09:00–13:00
15:00–18:00
```

on the same day.

Store separate availability records.

---

# 20. Day of Week

Use:

```text
0–6
```

or a clear enum:

```text
monday
tuesday
...
sunday
```

The enum approach is easier to read.

---

# 21. Agent Time Zone

Store:

```text
timezone
```

Recommended Oman default:

```text
Asia/Muscat
```

But keep timezone configurable for future expansion.

---

# 22. Company Time Zone

Default:

```text
Asia/Muscat
```

All scheduling logic must be timezone-aware.

---

# 23. Database Date Storage

Store appointment timestamps in:

```text
UTC
```

Display them in:

```text
Asia/Muscat
```

or the user's relevant timezone.

---

# 24. Availability Exceptions

Weekly availability is not enough.

Support:

```text
Holiday
Leave
Meeting
Training
Personal block
Company event
```

through:

```text
agent-blocked-times
```

---

# 25. Blocked Time Collection

Fields:

```text
agent
startAt
endAt
reason
type
createdBy
```

---

# 26. Block Types

Examples:

```text
leave
meeting
holiday
personal
property_related
other
```

---

# 27. Blocking a Full Day

Example:

```text
2026-08-20 00:00
→
2026-08-21 00:00
```

for the selected timezone.

---

# 28. Slot Duration

Configurable:

```text
30 minutes
45 minutes
60 minutes
```

Recommended default:

```text
30 minutes
```

---

# 29. Buffer Time

Optional buffer:

```text
15 minutes
```

between viewings.

Example:

```text
10:00–10:30 viewing
10:30–10:45 buffer
10:45–11:15 viewing
```

---

# 30. Travel Buffer

Future enhancement:

```text
Travel time between properties
```

can be calculated using:

```text
Property coordinates
```

and route/travel provider APIs.

MVP:

```text
Fixed buffer
```

---

# 31. Minimum Notice

Configurable:

```text
Minimum booking notice
```

Example:

```text
2 hours
```

Meaning:

```text
Current time + 2 hours
```

must be before the appointment start.

---

# 32. Maximum Booking Window

Configurable:

```text
30 days
```

Example:

```text
Customer cannot book more than 30 days ahead.
```

---

# 33. Booking Date Availability

Availability engine checks:

```text
Agent weekly availability
+
Blocked time
+
Existing confirmed viewings
+
Minimum notice
+
Maximum booking window
+
Company holidays
```

---

# 34. Slot Generation

Concept:

```text
Working hours
 ↓
Generate slots
 ↓
Remove blocked periods
 ↓
Remove booked periods
 ↓
Apply buffer
 ↓
Apply notice
 ↓
Return available slots
```

---

# 35. Slot Duration Configuration

Company setting:

```text
viewingDurationMinutes
```

Agent-specific override can be added later.

---

# 36. Slot Generation Example

Working:

```text
09:00–12:00
```

Duration:

```text
30 min
```

Slots:

```text
09:00
09:30
10:00
10:30
11:00
11:30
```

---

# 37. Existing Appointment

If:

```text
10:00–10:30
```

is booked:

```text
10:00
```

must not be returned.

---

# 38. Buffer Example

With 15-minute buffer:

```text
09:00–09:30
09:45–10:15
```

The availability engine must ensure appointments do not overlap the buffer.

---

# 39. Conflict Detection

Never rely only on:

```text
Frontend availability
```

The backend must re-check availability during booking.

---

# 40. Concurrency Problem

Example:

```text
Customer A sees 10:00
Customer B sees 10:00
A books
B books simultaneously
```

Only one booking must succeed.

---

# 41. Slot Locking

Use database transaction/locking strategy.

Possible:

```text
Transaction
+
Conflict query
+
Database constraint/locking
```

The exact implementation should be selected after testing PostgreSQL behavior.

---

# 42. Booking Transaction

Concept:

```text
BEGIN
 ↓
Check availability
 ↓
Lock/check conflicting appointments
 ↓
Create viewing
 ↓
COMMIT
```

If conflict:

```text
ROLLBACK
```

and return:

```text
SLOT_UNAVAILABLE
```

---

# 43. Booking API

Customer:

```text
GET /api/v1/properties/:id/availability
POST /api/v1/viewings
```

---

# 44. Availability API

Example:

```text
GET /api/v1/properties/:id/availability
  ?date=2026-08-20
```

Response:

```json
{
  "date": "2026-08-20",
  "timezone": "Asia/Muscat",
  "slots": [
    {
      "start": "09:00",
      "end": "09:30",
      "available": true
    }
  ]
}
```

---

# 45. Booking Request

Example:

```json
{
  "propertyId": "property-id",
  "agentId": "agent-id",
  "startAt": "2026-08-20T09:00:00",
  "endAt": "2026-08-20T09:30:00",
  "timezone": "Asia/Muscat",
  "notes": "Prefer morning"
}
```

The backend should determine/validate the assigned agent rather than trusting arbitrary client input.

---

# 46. Booking Response

Return:

```text
Viewing reference
Property
Date
Time
Agent
Status
```

Never return internal fields.

---

# 47. Customer Booking Flow

```text
Property page
 ↓
Book a Viewing
 ↓
Select date
 ↓
Load availability
 ↓
Select time
 ↓
Customer details/login
 ↓
Confirm
 ↓
Backend availability check
 ↓
Create viewing
 ↓
Success
```

---

# 48. Guest Booking

MVP decision:

```text
Allow guest enquiry/viewing request
```

if desired.

Guest fields:

```text
Name
Phone
Email
```

Then:

```text
Create/find customer
```

---

# 49. Authenticated Booking

If customer is logged in:

```text
Use customer profile
```

Allow editing:

```text
Phone
Preferred contact method
```

where appropriate.

---

# 50. Booking Confirmation

After successful booking:

```text
Viewing confirmed
```

Show:

```text
Reference
Property
Agent
Date
Time
Location
```

---

# 51. Confirmation Notifications

Send:

```text
Customer notification
Agent notification
```

Potential channels:

```text
Email
WhatsApp
SMS
In-app
```

depending on configured providers.

---

# 52. Reminder Notifications

Recommended:

```text
24 hours before
2 hours before
```

Exact timing should be configurable.

Do not send duplicate reminders.

---

# 53. Reminder Jobs

Use background queue:

```text
Viewing reminder job
```

Do not make the user-facing request wait for notification delivery.

---

# 54. Reminder Idempotency

Each reminder should have an identifier/state so retries do not create duplicate notifications.

---

# 55. Cancellation

Customer can cancel according to company policy.

Fields:

```text
cancelledBy
cancelledAt
cancellationReason
```

---

# 56. Cancellation Policy

Configurable:

```text
Customer can cancel up to X hours before
```

Example:

```text
2 hours before
```

---

# 57. Agent Cancellation

Agent/admin can cancel if:

```text
Property unavailable
Agent unavailable
Emergency
Company decision
```

Reason required.

---

# 58. Rescheduling

Flow:

```text
Existing viewing
 ↓
Reschedule
 ↓
Available slots
 ↓
Select new slot
 ↓
Conflict check
 ↓
Update appointment
 ↓
Record history
 ↓
Notify customer/agent
```

---

# 59. Reschedule History

Do not overwrite history without recording it.

Collection:

```text
viewing-status-history
```

can record status changes.

For full time-change history, use:

```text
viewing-change-history
```

if required.

---

# 60. Viewing History

Recommended fields:

```text
fromStartAt
fromEndAt
toStartAt
toEndAt
changedBy
reason
createdAt
```

---

# 61. Viewing Status History

Collection:

```text
viewing-status-history
```

Fields:

```text
viewing
fromStatus
toStatus
changedBy
reason
createdAt
```

---

# 62. Viewing Notes

Collection:

```text
viewing-notes
```

Types:

```text
customer_feedback
agent_note
follow_up
internal
```

Visibility must be controlled.

---

# 63. Customer Feedback

After completed viewing:

```text
Interested
Not interested
Needs follow-up
Considering
```

Optional free-text feedback.

---

# 64. Viewing Outcome

Recommended:

```text
interested
not_interested
follow_up_required
negotiating
no_show
unknown
```

---

# 65. Agent Outcome

Agent can record:

```text
Customer interest
Next action
Follow-up date
```

---

# 66. No-Show

If customer does not attend:

```text
status = no_show
```

Store:

```text
noShowBy = customer
```

If agent is absent:

```text
noShowBy = agent
```

---

# 67. No-Show Follow-up

Optional automatic task:

```text
Contact customer
```

or:

```text
Reschedule
```

---

# 68. Viewing Completion

Agent/admin action:

```text
Mark as completed
```

Optional:

```text
Outcome
Notes
Next follow-up
```

---

# 69. Agent Calendar

Agent portal should provide:

```text
Day
Week
Month
```

views.

MVP:

```text
Day + Week
```

may be sufficient.

---

# 70. Calendar Colors

Use semantic status:

```text
Confirmed
Pending
Completed
Cancelled
No-show
```

Do not rely only on color.

---

# 71. Calendar Event Detail

Show:

```text
Property
Customer
Time
Status
Contact
Notes
```

based on agent permissions.

---

# 72. Admin Calendar

Admin can filter by:

```text
Agent
Property
Location
Status
Date
```

---

# 73. Availability Management

Agent can manage:

```text
Working hours
Blocked periods
Leave
```

Admin can override agent availability.

---

# 74. Agent Availability Permissions

Recommended:

```text
Agent:
Manage own availability

Admin:
Manage all availability

Super Admin:
Manage all + settings
```

---

# 75. Company Holidays

Collection:

```text
company-holidays
```

Fields:

```text
name
date
startAt
endAt
enabled
```

A holiday should block availability according to company policy.

---

# 76. Property-Specific Availability

Some properties may require:

```text
Owner approval
Security access
Building access
```

Optional collection:

```text
property-viewing-rules
```

---

# 77. Property Viewing Rules

Possible fields:

```text
requiresConfirmation
minimumNoticeMinutes
allowedDays
allowedStartTime
allowedEndTime
```

---

# 78. Confirmation Mode

Property can use:

```text
instant
manual
```

MVP recommendation:

```text
manual confirmation
```

for properties where availability may be uncertain.

---

# 79. Instant Booking

Can be enabled when:

```text
Agent availability is reliable
Property access is guaranteed
```

---

# 80. Manual Confirmation Flow

```text
Customer requests
 ↓
requested
 ↓
Agent/admin reviews
 ↓
confirmed
```

---

# 81. Instant Booking Flow

```text
Customer selects slot
 ↓
Backend conflict check
 ↓
confirmed
```

---

# 82. Appointment Time Zone

Every viewing should store:

```text
timezone
```

even if currently all appointments are in:

```text
Asia/Muscat
```

---

# 83. UTC Storage

Database timestamps:

```text
UTC
```

Frontend:

```text
Localized
```

This prevents future timezone problems.

---

# 84. Daylight Saving

Oman does not currently use seasonal daylight-saving changes, but timezone-aware storage should still be used rather than manually adding offsets.

---

# 85. Booking Window

Settings:

```text
minimumNoticeMinutes
maximumBookingDays
```

Example:

```text
minimumNotice = 120
maximumBookingDays = 30
```

---

# 86. Slot Duration Settings

Company settings:

```text
defaultViewingDuration
defaultBufferDuration
```

---

# 87. Agent Overrides

Future:

```text
agentViewingDuration
agentBufferDuration
```

Only add if operationally necessary.

---

# 88. Appointment Conflict Rules

Two viewings conflict when:

```text
same agent
AND
time ranges overlap
```

Also consider:

```text
same property
```

if the property cannot accommodate simultaneous viewings.

---

# 89. Property Conflict

Optional rule:

```text
Property cannot have two viewings at same time.
```

This is useful when:

```text
Owner occupied
Access controlled
Physical key required
```

---

# 90. Agent Conflict

Mandatory rule:

```text
Agent cannot have overlapping confirmed viewings.
```

---

# 91. Buffer Conflict

If buffer is configured:

```text
Viewing A
+
Buffer
```

must not overlap:

```text
Viewing B
```

---

# 92. Booking Race Condition

Backend must re-check:

```text
Agent conflict
Property conflict
Blocked time
```

inside the final booking transaction.

---

# 93. API Idempotency

Booking endpoint should support:

```text
Idempotency-Key
```

to prevent duplicate appointments caused by:

```text
Double click
Network retry
Mobile retry
```

---

# 94. Booking Rate Limit

Public booking API should have:

```text
Rate limiting
```

to prevent abuse.

---

# 95. Spam Protection

Viewing request should support:

```text
Bot protection
Honeypot
Rate limiting
CAPTCHA when required
```

---

# 96. Viewing API

Recommended:

```text
GET /api/v1/viewings
GET /api/v1/viewings/:id

POST /api/v1/viewings
PATCH /api/v1/viewings/:id

POST /api/v1/viewings/:id/confirm
POST /api/v1/viewings/:id/cancel
POST /api/v1/viewings/:id/reschedule
POST /api/v1/viewings/:id/complete
POST /api/v1/viewings/:id/no-show
```

---

# 97. Agent Availability API

```text
GET /api/v1/agents/:id/availability
POST /api/v1/agents/:id/availability
PATCH /api/v1/agents/:id/availability/:availabilityId
DELETE /api/v1/agents/:id/availability/:availabilityId
```

---

# 98. Blocked Time API

```text
GET /api/v1/agents/:id/blocked-times
POST /api/v1/agents/:id/blocked-times
PATCH /api/v1/agents/:id/blocked-times/:id
DELETE /api/v1/agents/:id/blocked-times/:id
```

---

# 99. Availability Service

Recommended:

```text
services/viewings/
├── viewing.service.ts
├── availability.service.ts
├── slot-generation.service.ts
├── booking.service.ts
├── conflict.service.ts
├── reminder.service.ts
├── cancellation.service.ts
├── rescheduling.service.ts
└── viewing-notification.service.ts
```

---

# 100. Availability Algorithm

Conceptual:

```text
Input:
property
agent
date

1. Load company settings
2. Load agent weekly availability
3. Load company holidays
4. Load agent blocked times
5. Load existing appointments
6. Load property-specific restrictions
7. Generate candidate slots
8. Remove invalid slots
9. Apply minimum notice
10. Apply maximum booking window
11. Apply duration
12. Apply buffer
13. Return available slots
```

---

# 101. Slot Generation Rules

A slot is valid only if:

```text
slotStart >= availabilityStart
slotEnd <= availabilityEnd
```

and:

```text
slot does not overlap blocked time
slot does not overlap appointment
slot satisfies notice
slot satisfies booking window
```

---

# 102. Booking Transaction

Recommended:

```text
BEGIN

Validate request
Validate property
Validate customer
Resolve agent
Validate slot
Check conflicts
Create viewing
Create status history
Create CRM activity

COMMIT
```

Notifications should normally be queued after the successful transaction.

---

# 103. Failed Booking

If conflict occurs:

```text
HTTP 409
```

Example code:

```text
VIEWING_SLOT_UNAVAILABLE
```

Frontend:

```text
Refresh available slots
```

---

# 104. Cancellation Conflict

A cancelled appointment no longer blocks the slot.

Status:

```text
cancelled
```

must be excluded from active conflict queries.

---

# 105. Reschedule Transaction

Concept:

```text
BEGIN
 ↓
Lock/check current viewing
 ↓
Validate new slot
 ↓
Check conflict
 ↓
Update time
 ↓
Create history
 ↓
COMMIT
```

---

# 106. Notification Queue

Notifications should not block:

```text
Booking response
```

Use:

```text
Redis/BullMQ
```

or another reliable job queue.

---

# 107. Notification Events

```text
viewing.requested
viewing.confirmed
viewing.rescheduled
viewing.cancelled
viewing.reminder_due
viewing.completed
viewing.no_show
```

---

# 108. Reminder Scheduling

On confirmation:

```text
Create reminder jobs
```

For example:

```text
24h reminder
2h reminder
```

If viewing is cancelled:

```text
Cancel reminder jobs
```

---

# 109. Reminder Failure

Retry notification delivery.

Do not retry indefinitely.

Use:

```text
Maximum retry count
Backoff
Dead-letter handling
```

---

# 110. Calendar Integration

Future:

```text
Google Calendar
Microsoft Outlook
Apple Calendar
```

MVP can provide:

```text
ICS calendar file
```

without requiring account synchronization.

---

# 111. ICS

After confirmation:

```text
Add to calendar
```

can generate:

```text
.ics
```

with:

```text
Title
Start
End
Location
Description
```

---

# 112. External Calendar Sync

If implemented later:

```text
Company/agent connects calendar
 ↓
External busy periods
 ↓
Availability engine
```

Only synchronize necessary free/busy information where possible.

---

# 113. External Calendar Security

Use:

```text
OAuth
Encrypted tokens
Least privilege scopes
Token refresh
Disconnect
```

Never store raw passwords.

---

# 114. Customer Calendar

Customer can:

```text
Add to Google Calendar
Download ICS
```

---

# 115. Viewing Location

Depending on property privacy:

```text
Exact address
Approximate location
Office meeting point
```

The booking confirmation must respect property location visibility rules.

---

# 116. Customer Reminder Content

Should include:

```text
Viewing reference
Property
Date
Time
Location
Agent
Contact method
Cancel/reschedule option
```

---

# 117. Agent Reminder Content

Include:

```text
Viewing reference
Customer
Property
Date
Time
Contact
Notes
```

---

# 118. Reminder Privacy

Do not include unnecessary sensitive information in:

```text
Push notification
Email subject
SMS preview
```

---

# 119. Customer Portal

Customer should see:

```text
Upcoming viewings
Past viewings
Cancelled viewings
```

---

# 120. Customer Actions

Depending on policy:

```text
View details
Reschedule
Cancel
Add to calendar
Contact agent
```

---

# 121. Agent Portal

Agent should see:

```text
Today's viewings
Upcoming
Completed
Cancelled
No-shows
```

---

# 122. Admin Portal

Admin should see:

```text
All viewings
Calendar
Agent filter
Property filter
Status filter
Date filter
```

---

# 123. Viewing Filters

Recommended:

```text
Date
Agent
Property
Location
Status
Type
```

---

# 124. Viewing Search

Search by:

```text
Viewing reference
Customer name
Phone
Property reference
```

---

# 125. Viewing Analytics

Track:

```text
Requested
Confirmed
Cancelled
Completed
No-show
```

---

# 126. Conversion Analytics

Track:

```text
Viewing
 ↓
Follow-up
 ↓
Negotiation
 ↓
Conversion
```

This connects viewing data with CRM.

---

# 127. Viewing-to-Lead Relationship

Every viewing should normally reference:

```text
lead
```

where the appointment originated from a lead.

---

# 128. Customer-Only Viewing

If guest booking is allowed:

```text
Viewing
```

should still create or associate:

```text
customer
lead
```

for CRM continuity.

---

# 129. Viewing Data Retention

Define retention for:

```text
Appointments
Customer details
Notes
Calendar records
Notification logs
```

according to business/legal requirements.

---

# 130. Audit Trail

Record:

```text
Created
Confirmed
Rescheduled
Cancelled
Completed
No-show
Declined
```

with:

```text
actor
timestamp
reason
```

---

# 131. Viewing Permissions

## Customer

```text
Own viewings only
```

## Agent

```text
Assigned/relevant viewings
Own availability
```

## Admin

```text
All company viewings
All agent availability
```

## Super Admin

```text
All + configuration
```

---

# 132. Security

Protect:

```text
Customer contact information
Private property addresses
Agent schedules
Internal notes
Calendar integrations
```

Use:

```text
RBAC
Authorization checks
Rate limiting
Audit logs
```

---

# 133. Definition of Done

```text
[ ] Viewing collection
[ ] Viewing reference
[ ] Viewing statuses
[ ] Agent availability
[ ] Blocked time
[ ] Company holidays
[ ] Slot generation
[ ] Minimum notice
[ ] Maximum booking window
[ ] Viewing duration
[ ] Buffer time
[ ] Conflict detection
[ ] Transaction-safe booking
[ ] Idempotency
[ ] Confirmation
[ ] Cancellation
[ ] Rescheduling
[ ] Completion
[ ] No-show
[ ] Viewing history
[ ] Notifications
[ ] Reminders
[ ] Customer portal
[ ] Agent calendar
[ ] Admin calendar
[ ] ICS
[ ] API
[ ] Security
[ ] Audit
[ ] Tests
```

---

# 134. Recommended Implementation Order

```text
1. Viewing model
2. Status model
3. Agent availability
4. Blocked times
5. Company holidays
6. Slot generation
7. Conflict service
8. Availability API
9. Booking API
10. Transaction/locking
11. Confirmation
12. Cancellation
13. Rescheduling
14. Completion/no-show
15. CRM activity integration
16. Notifications
17. Reminder queue
18. Customer portal
19. Agent calendar
20. Admin calendar
21. ICS
22. Analytics
23. Security
24. Tests
```

---

# 135. Next Document

```text
36-authentication-and-rbac-specification.md
```

It should define:

```text
Authentication
Customer accounts
Agent accounts
Admin accounts
Super Admin
Roles
Permissions
Permission matrix
Session management
Password security
Email verification
Password reset
MFA
Login protection
Authorization
Payload access control
Next.js route protection
API authorization
Audit logging
Account suspension
```

---

## 12-notification-module.md

# Real Estate Listing Portal — Notification Architecture

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + Redis/Queue  
**Document:** 37 — Notification Architecture  
**Version:** 1.0

---

## 1. Purpose

This document defines the notification system for:

```text
Customers
Agents
Admins
Super Admins
```

Notification channels:

```text
Email
WhatsApp
SMS
In-app
```

The system must be asynchronous, retryable, auditable, and provider-independent.

---

# 2. Notification Architecture

```text
Application Event
       │
       ▼
Notification Service
       │
       ▼
Notification Queue
       │
       ├── Email Worker
       ├── WhatsApp Worker
       ├── SMS Worker
       └── In-App Worker
              │
              ▼
         Delivery Provider
              │
              ▼
       Delivery Status
```

---

# 3. Core Principles

Notifications must be:

```text
Asynchronous
Retryable
Idempotent
Auditable
Template-based
Permission-aware
User-preference-aware
Provider-independent
```

---

# 4. Notification Events

Property:

```text
property.published
property.price_changed
property.status_changed
```

Lead:

```text
lead.created
lead.assigned
lead.reassigned
lead.status_changed
lead.follow_up_due
lead.converted
lead.lost
```

Viewing:

```text
viewing.requested
viewing.confirmed
viewing.rescheduled
viewing.cancelled
viewing.reminder_due
viewing.completed
viewing.no_show
```

Account:

```text
user.created
user.email_verification_required
user.password_changed
user.password_reset
user.account_suspended
user.role_changed
```

---

# 5. Notification Types

Recommended:

```text
transactional
operational
marketing
```

---

# 6. Transactional Notifications

Examples:

```text
Email verification
Password reset
Viewing confirmation
Viewing cancellation
```

These are essential system communications.

---

# 7. Operational Notifications

Examples:

```text
New lead
Lead assignment
Follow-up reminder
New viewing request
Agent schedule change
```

---

# 8. Marketing Notifications

Examples:

```text
New property alerts
Saved search matches
Promotions
Newsletter
```

Marketing notifications must respect:

```text
Consent
Unsubscribe preferences
Applicable regulations
```

---

# 9. Notification Channels

## Email

Best for:

```text
Confirmation
Detailed information
Receipts
Account security
```

## WhatsApp

Useful for:

```text
Lead communication
Viewing reminders
Customer updates
```

Subject to the selected WhatsApp provider/API and applicable messaging policies.

## SMS

Useful for:

```text
Time-sensitive reminders
OTP
Fallback communication
```

## In-App

Useful for:

```text
Agent dashboard
Customer dashboard
Internal alerts
```

---

# 10. Provider Abstraction

Do not hard-code a single provider into business logic.

Recommended:

```text
NotificationProvider
```

Methods:

```text
send()
getStatus()
handleWebhook()
```

Implement provider adapters:

```text
EmailProvider
WhatsAppProvider
SmsProvider
```

---

# 11. Email Provider

Possible providers:

```text
Amazon SES
Postmark
Resend
SendGrid
Mailgun
```

Select one provider for production.

---

# 12. WhatsApp Provider

Possible architecture:

```text
Official WhatsApp Business Platform
```

or an approved business messaging provider.

Do not design the application around unofficial WhatsApp automation.

---

# 13. SMS Provider

Provider should support:

```text
Oman delivery
International delivery if required
Delivery reports
Sender identity
```

Provider selection should be based on:

```text
Coverage
Cost
API reliability
Delivery reports
```

---

# 14. In-App Notification

Stored in:

```text
notifications
```

Fields:

```text
recipient
type
title
body
link
readAt
createdAt
```

---

# 15. Notification Collection

Recommended:

```text
notifications
```

Fields:

```text
id
recipient
channel
type
template
subject
payload
status
provider
providerMessageId
scheduledAt
sentAt
deliveredAt
failedAt
readAt
errorCode
errorMessage
attempts
createdAt
updatedAt
```

---

# 16. Notification Status

Recommended:

```text
queued
processing
sent
delivered
read
failed
cancelled
```

---

# 17. Email Status

Provider-specific statuses may include:

```text
accepted
sent
delivered
bounced
complained
failed
```

Normalize provider states into internal statuses.

---

# 18. WhatsApp Status

Possible normalized states:

```text
queued
sent
delivered
read
failed
```

---

# 19. SMS Status

Possible:

```text
queued
sent
delivered
failed
```

---

# 20. In-App Status

Use:

```text
unread
read
```

or:

```text
readAt = null
```

---

# 21. Notification Templates

Collection:

```text
notification-templates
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
enabled
version
```

---

# 22. Template Examples

```text
lead-new-agent
viewing-confirmed-customer
viewing-confirmed-agent
viewing-reminder-customer
password-reset
email-verification
```

---

# 23. Template Localization

Support:

```text
English
Arabic
```

Use user:

```text
preferredLanguage
```

to determine template language.

---

# 24. Language Fallback

If Arabic template is missing:

```text
Fallback to English
```

Do not fail the notification entirely because a localized template is missing.

---

# 25. Template Variables

Example:

```text
{{customerName}}
{{propertyTitle}}
{{propertyReference}}
{{viewingDate}}
{{viewingTime}}
{{agentName}}
{{viewingReference}}
```

---

# 26. Template Safety

Do not allow arbitrary template execution.

Only approved variables should be available.

---

# 27. HTML Email

HTML emails should:

```text
Be responsive
Have plain-text fallback
Use accessible markup
Avoid excessive images
```

---

# 28. Email Subject

Keep concise.

Example:

```text
Viewing confirmed — PROP-00125
```

---

# 29. WhatsApp Templates

Where WhatsApp template messaging is required, use provider/platform-approved templates and variable placeholders.

Do not assume arbitrary free-form messages are available for every outbound scenario.

---

# 30. SMS Templates

Keep concise:

```text
Your viewing for [Property] is confirmed for [Date] at [Time].
```

Avoid exposing unnecessary personal information.

---

# 31. Notification Preferences

Customer settings:

```text
email
whatsapp
sms
inApp
```

and categories:

```text
viewings
propertyAlerts
marketing
```

---

# 32. Mandatory Notifications

Security/transactional notifications should generally not be disabled.

Examples:

```text
Password reset
Email verification
Security alert
Booking confirmation
```

---

# 33. Optional Notifications

Customer may control:

```text
New property alerts
Marketing
Promotions
```

---

# 34. Agent Preferences

Agent can configure:

```text
New lead
Lead reassignment
Viewing request
Viewing reminder
Follow-up reminder
```

---

# 35. Admin Preferences

Admin can configure:

```text
Unassigned lead
High-priority lead
System alert
Failed notification
```

---

# 36. Notification Event Flow

Example:

```text
Customer books viewing
 ↓
Viewing created
 ↓
Database transaction committed
 ↓
viewing.confirmed event
 ↓
Notification jobs created
 ↓
Queue
 ↓
Email/WhatsApp/SMS/In-App workers
```

---

# 37. Queue

Use a background queue such as:

```text
Redis + BullMQ
```

or another reliable job system.

---

# 38. Why Queue Notifications

Avoid making API response depend on:

```text
Email provider latency
WhatsApp provider latency
SMS provider latency
```

---

# 39. Queue Job

Example:

```text
notification.send
```

Payload:

```text
notificationId
channel
recipient
template
payload
```

---

# 40. Idempotency

Every notification job should have a unique:

```text
idempotencyKey
```

Example:

```text
viewing:VIEW-000123:reminder:24h:customer
```

This prevents duplicate notifications.

---

# 41. Retry Strategy

Retry temporary failures.

Example:

```text
Attempt 1
 ↓
30 seconds
 ↓
Attempt 2
 ↓
2 minutes
 ↓
Attempt 3
 ↓
10 minutes
```

Use exponential backoff with a maximum retry count.

---

# 42. Permanent Failure

Do not repeatedly retry:

```text
Invalid email
Invalid phone
Invalid template
Unauthorized provider request
```

Mark:

```text
failed
```

and log the reason.

---

# 43. Dead Letter Queue

Failed jobs after maximum retries should move to:

```text
dead-letter queue
```

for investigation/reprocessing.

---

# 44. Notification Logs

Store:

```text
event
channel
recipient
provider
providerMessageId
status
attempts
timestamps
error
```

---

# 45. Provider Webhooks

Providers may send:

```text
delivered
opened
clicked
bounced
failed
read
```

Webhook endpoint:

```text
POST /api/v1/webhooks/notifications/:provider
```

---

# 46. Webhook Security

Verify:

```text
Signature
Timestamp
Provider identity
```

Do not trust arbitrary webhook requests.

---

# 47. Webhook Idempotency

Provider webhook events may be delivered multiple times.

Store:

```text
providerEventId
```

and ignore duplicates.

---

# 48. Email Bounce

If email bounces repeatedly:

```text
Mark address as problematic
```

Do not continue sending unlimited messages.

---

# 49. Email Complaint

If provider reports complaint:

```text
Suppress marketing email
```

and review transactional requirements separately.

---

# 50. WhatsApp Opt-In

Store:

```text
whatsappOptIn
whatsappOptInAt
```

where required.

---

# 51. WhatsApp Opt-Out

Support:

```text
STOP
```

or the provider's supported opt-out mechanism where applicable.

Update:

```text
whatsappMarketingOptIn = false
```

---

# 52. SMS Opt-Out

Respect applicable:

```text
unsubscribe
```

requirements.

---

# 53. Marketing Consent

Store:

```text
marketingConsent
marketingConsentAt
marketingConsentSource
```

Do not assume that account creation equals marketing consent.

---

# 54. Consent Audit

Record:

```text
Granted
Withdrawn
Timestamp
Source
```

---

# 55. Notification Preferences Data

Possible structure:

```text
notification-preferences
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

# 56. Channel Fallback

Optional:

```text
Primary channel fails
 ↓
Fallback channel
```

Example:

```text
SMS → Email
```

Only use fallback where business rules permit.

Do not create duplicate messages across multiple channels without intent.

---

# 57. Critical Viewing Reminder

For high-value reminders:

```text
WhatsApp
+
Email
```

may be used if consent/business rules permit.

---

# 58. New Lead Notification

Agent receives:

```text
New lead
Customer
Property
Source
Message
```

Action:

```text
Open lead
```

---

# 59. Lead Assignment Notification

When assigned:

```text
Lead assigned to you
```

Include:

```text
Lead reference
Customer
Property
Priority
```

---

# 60. Lead Reassignment

Notify:

```text
New agent
```

Optionally:

```text
Previous agent
```

according to company policy.

---

# 61. Viewing Request Notification

Agent receives:

```text
New viewing request
```

with:

```text
Property
Customer
Requested time
```

---

# 62. Viewing Confirmation

Customer:

```text
Viewing confirmed
```

Agent:

```text
Viewing confirmed
```

---

# 63. Viewing Rescheduled

Notify both:

```text
Customer
Agent
```

Include:

```text
Old time
New time
```

---

# 64. Viewing Cancellation

Notify relevant parties.

Include:

```text
Property
Original time
Cancellation reason
```

Avoid exposing internal reasons to customers if inappropriate.

---

# 65. Viewing Reminder

Customer:

```text
Your viewing is tomorrow at 10:00 AM.
```

Agent:

```text
Viewing tomorrow
```

---

# 66. Follow-up Reminder

Agent:

```text
Follow-up due for LEAD-000125
```

---

# 67. Unassigned Lead Alert

Admin:

```text
New lead requires assignment.
```

---

# 68. High-Priority Lead Alert

Admin/agent:

```text
High-priority lead received.
```

---

# 69. Security Notification

Customer:

```text
Your password was changed.
```

Admin:

```text
Admin role changed.
```

---

# 70. In-App Notification UI

Components:

```text
Notification bell
Unread badge
Notification list
Mark as read
Mark all as read
```

---

# 71. Notification Pagination

Use:

```text
cursor
```

or:

```text
page
```

with a sensible limit.

---

# 72. Notification Read State

API:

```text
POST /api/v1/notifications/:id/read
POST /api/v1/notifications/read-all
```

---

# 73. Notification API

Recommended:

```text
GET /api/v1/notifications
POST /api/v1/notifications/:id/read
POST /api/v1/notifications/read-all
GET /api/v1/notification-preferences
PATCH /api/v1/notification-preferences
```

Internal/admin:

```text
GET /api/v1/notifications/logs
```

---

# 74. Notification Service

Recommended:

```text
services/notifications/
├── notification.service.ts
├── notification-template.service.ts
├── notification-preference.service.ts
├── notification-queue.service.ts
├── notification-delivery.service.ts
├── notification-retry.service.ts
├── notification-webhook.service.ts
└── providers/
    ├── email.provider.ts
    ├── whatsapp.provider.ts
    └── sms.provider.ts
```

---

# 75. Notification Dispatcher

Central function:

```text
dispatchNotification(event)
```

Responsibilities:

```text
Resolve recipients
Resolve templates
Check preferences
Create notification records
Queue delivery
```

---

# 76. Recipient Resolution

Example:

```text
lead.created
 ↓
Resolve assignedAgent
 ↓
Create agent notification
```

Another:

```text
viewing.confirmed
 ↓
Resolve customer
 ↓
Resolve agent
 ↓
Create notifications
```

---

# 77. Notification Authorization

Do not allow users to manually send arbitrary system notifications to other users.

Only authorized workflows should generate notifications.

---

# 78. Notification Content Security

Sanitize dynamic content before inserting into:

```text
HTML
WhatsApp
SMS
```

---

# 79. Link Security

Notification links should point to:

```text
HTTPS
```

and require authorization when the destination is private.

---

# 80. Deep Links

Example:

```text
/dashboard/leads/LEAD-000125
/dashboard/viewings/VIEW-000125
/properties/3-bedroom-villa-al-mouj
```

---

# 81. Notification Analytics

Track:

```text
Queued
Sent
Delivered
Read
Clicked
Failed
```

where supported by the provider/channel.

---

# 82. Notification Metrics

Admin dashboard can show:

```text
Delivery rate
Failure rate
Email bounce rate
WhatsApp delivery rate
SMS delivery rate
```

---

# 83. Notification Cost Tracking

Optional.

Store:

```text
provider
channel
estimatedCost
currency
```

if provider pricing is available.

Useful for:

```text
SMS
WhatsApp
```

---

# 84. Notification Suppression

Suppress when:

```text
User opted out
Invalid destination
Duplicate event
Notification no longer relevant
Viewing cancelled
```

---

# 85. Reminder Cancellation

When appointment is:

```text
cancelled
rescheduled
```

old reminder jobs should be invalidated.

New reminders should be created for the new schedule.

---

# 86. Notification Scheduling

Support:

```text
sendNow
scheduledAt
```

---

# 87. Scheduled Notification

Example:

```text
Viewing at 10:00 tomorrow
 ↓
Schedule reminder at 10:00 today
```

---

# 88. Timezone-Aware Scheduling

Schedule according to:

```text
Viewing timezone
```

not server timezone.

---

# 89. Notification Worker

Worker flow:

```text
Fetch job
 ↓
Validate notification
 ↓
Check suppression
 ↓
Resolve provider
 ↓
Send
 ↓
Update status
 ↓
Handle retry/failure
```

---

# 90. Provider Timeout

Set provider request timeout.

Do not allow a worker to hang indefinitely.

---

# 91. Provider Circuit Breaker

Future enhancement:

```text
Provider repeatedly failing
 ↓
Temporarily stop requests
 ↓
Retry after cooldown
```

Useful at larger scale.

---

# 92. Multi-Provider Failover

Future:

```text
Primary email provider
 ↓
Failure
 ↓
Secondary provider
```

Only implement if reliability requirements justify the complexity.

---

# 93. Notification Template Versioning

Templates should have:

```text
version
```

When updated:

```text
New notifications use new version
```

Historical notification records retain enough information for auditing.

---

# 94. Template Preview

Admin should be able to preview:

```text
English
Arabic
Email
WhatsApp
SMS
```

with sample variables.

---

# 95. Template Testing

Test:

```text
Missing variable
Long customer name
Arabic content
Long property title
Special characters
```

---

# 96. Arabic Notification

Arabic messages should use:

```text
RTL-compatible formatting
```

and be tested on:

```text
Email
WhatsApp
SMS
```

---

# 97. SMS Character Limits

Arabic Unicode SMS may use different encoding/segment behavior.

Provider implementation should account for:

```text
Message length
Unicode segmentation
Cost per segment
```

---

# 98. Email Accessibility

Use:

```text
Readable font sizes
Alt text
Good contrast
Semantic headings
Accessible buttons
```

---

# 99. Notification Privacy

Do not include sensitive data in:

```text
Push previews
SMS
Email subjects
```

Examples to avoid:

```text
Full owner information
Internal CRM notes
Private property coordinates
```

---

# 100. Notification Data Retention

Define retention for:

```text
Notification logs
Provider payloads
Webhook events
Delivery metadata
```

Avoid storing provider payloads indefinitely.

---

# 101. Webhook Storage

Store minimal:

```text
providerEventId
notificationId
eventType
timestamp
processedAt
```

where possible.

---

# 102. Failure Monitoring

Alert administrators when:

```text
Provider failure rate exceeds threshold
Queue backlog grows
Dead-letter queue grows
```

---

# 103. Queue Monitoring

Track:

```text
Queue depth
Processing rate
Failed jobs
Retry count
Oldest queued job
```

---

# 104. Notification Definition of Done

```text
[ ] Notification collection
[ ] Templates
[ ] English
[ ] Arabic
[ ] Email
[ ] WhatsApp
[ ] SMS
[ ] In-app
[ ] Provider abstraction
[ ] Event dispatcher
[ ] Queue
[ ] Worker
[ ] Retry
[ ] Dead-letter handling
[ ] Idempotency
[ ] Webhooks
[ ] Delivery tracking
[ ] Preferences
[ ] Consent
[ ] Unsubscribe
[ ] Reminder scheduling
[ ] Notification logs
[ ] Analytics
[ ] Security
[ ] Privacy
[ ] Tests
```

---

# 105. Recommended Implementation Order

```text
1. Notification event definitions
2. Notification collection
3. Template model
4. English templates
5. Arabic templates
6. In-app notifications
7. Email provider
8. Queue
9. Email worker
10. Delivery status
11. Webhooks
12. Preferences
13. Viewing reminders
14. Lead notifications
15. WhatsApp integration
16. SMS integration
17. Retry/dead-letter handling
18. Analytics
19. Monitoring
20. Tests
```

---

# 106. Next Document

```text
38-api-specification.md
```

It should define:

```text
Public API
Authentication API
Property API
Search API
Location API
Lead/CRM API
Viewing API
Notification API
Customer API
Agent API
Admin API
Request schemas
Response schemas
Pagination
Filtering
Sorting
Errors
HTTP status codes
Authorization
Rate limits
Idempotency
Webhooks
API versioning
```

---

## 13-frontend-ui-system.md

# Real Estate Listing Portal — Frontend Architecture & UI System

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 42 — Frontend Architecture & UI System  
**Version:** 1.0

---

## 1. Purpose

This document defines the frontend architecture and UI system for the public real estate portal and authenticated dashboards.

The frontend must support:

```text
Public website
Property discovery
Advanced search
Map search
Property details
Enquiries
Viewing booking
Customer account
Agent CRM
Admin operations
Arabic + English
Responsive layouts
SEO
Accessibility
```

---

# 2. Frontend Architecture

Use:

```text
Next.js App Router
React
TypeScript
Server Components by default
Client Components only when interaction/state requires them
```

---

# 3. Architectural Principle

Prefer:

```text
Server Component
    ↓
Server-side data fetching
    ↓
Rendered HTML
```

Use Client Components for:

```text
Filters
Maps
Favorites
Calendars
Forms
Interactive dashboards
Modals
Dropdowns
```

---

# 4. Recommended Project Structure

```text
src/
├── app/
│   ├── (public)/
│   ├── (auth)/
│   ├── (customer)/
│   ├── (agent)/
│   ├── (admin)/
│   ├── api/
│   ├── sitemap.ts
│   ├── robots.ts
│   └── layout.tsx
│
├── components/
│   ├── ui/
│   ├── layout/
│   ├── property/
│   ├── search/
│   ├── map/
│   ├── lead/
│   ├── viewing/
│   ├── dashboard/
│   └── forms/
│
├── lib/
│   ├── api/
│   ├── auth/
│   ├── permissions/
│   ├── seo/
│   ├── formatting/
│   └── validation/
│
├── hooks/
├── types/
├── config/
├── styles/
└── payload/
```

---

# 5. Route Groups

Use Next.js route groups:

```text
(public)
(auth)
(customer)
(agent)
(admin)
```

This allows different layouts without affecting URLs.

---

# 6. Public Routes

Recommended:

```text
/
 /properties
 /properties/[slug]
 /properties/sale
 /properties/rent
 /projects
 /projects/[slug]
 /locations
 /locations/[slug]
 /search
 /about
 /contact
 /privacy
 /terms
```

---

# 7. Authentication Routes

```text
/login
/register
/forgot-password
/reset-password
/verify-email
```

---

# 8. Customer Routes

```text
/account
/account/profile
/account/favorites
/account/saved-searches
/account/enquiries
/account/viewings
/account/notifications
```

---

# 9. Agent Routes

```text
/agent
/agent/properties
/agent/leads
/agent/leads/[id]
/agent/calendar
/agent/follow-ups
/agent/notifications
/profile
```

---

# 10. Admin Routes

```text
/admin
/admin/properties
/admin/properties/[id]
/admin/leads
/admin/leads/[id]
/admin/viewings
/admin/customers
/admin/agents
/admin/projects
/admin/locations
/admin/reports
/admin/settings
/admin/audit-logs
```

Payload admin can remain:

```text
/admin-cms
```

or another protected CMS route if desired.

---

# 11. Layout Architecture

Public:

```text
Root
 ├── Header
 ├── Main
 └── Footer
```

Customer:

```text
Dashboard Layout
 ├── Sidebar
 ├── Header
 └── Content
```

Agent:

```text
CRM Layout
 ├── Sidebar
 ├── Header
 └── Content
```

Admin:

```text
Admin Layout
 ├── Sidebar
 ├── Header
 └── Content
```

---

# 12. Server Components

Prefer Server Components for:

```text
Property listing
Property detail
Project detail
Location pages
SEO metadata
Public content
Initial dashboard data
```

---

# 13. Client Components

Use Client Components for:

```text
Interactive filters
Map
Favorite button
Viewing calendar
Search autocomplete
Dialogs
Form state
Drag-and-drop
Charts
```

---

# 14. Data Fetching

Public SEO pages:

```text
Server-side
```

Authenticated interactive data:

```text
Server fetch
+
Client refresh where required
```

---

# 15. API Client

Create:

```text
src/lib/api/
```

Example:

```text
properties.ts
search.ts
leads.ts
viewings.ts
favorites.ts
notifications.ts
users.ts
```

---

# 16. Typed API

API responses should have TypeScript types.

Example:

```text
Property
PropertyListResponse
Lead
Viewing
Notification
```

Avoid:

```text
any
```

for API responses.

---

# 17. State Management

Do not introduce a global state library unless necessary.

Use:

```text
React state
URL search params
Server state
```

For complex client state, consider:

```text
Zustand
```

or another lightweight store.

---

# 18. URL as Search State

Search filters should be represented in URL parameters.

Example:

```text
/properties?
purpose=sale
&propertyType=villa
&location=muscat
&minPrice=50000
&maxPrice=150000
&bedrooms=3
```

Benefits:

```text
Shareable
Bookmarkable
SEO-friendly where appropriate
Browser back/forward support
```

---

# 19. Search State

The URL should be the source of truth for public search.

Avoid keeping duplicate filter state that can diverge from URL parameters.

---

# 20. Search UI

Main components:

```text
SearchBar
FilterPanel
PriceRange
PropertyTypeFilter
LocationFilter
BedroomFilter
BathroomFilter
AmenityFilter
SortSelect
ActiveFilters
SearchResults
```

---

# 21. Search Experience

Desktop:

```text
Filters + Results
```

Optional:

```text
Results + Map
```

Mobile:

```text
Search
 ↓
Filter button
 ↓
Results
 ↓
Map toggle
```

---

# 22. Search Results

Property card should display:

```text
Primary image
Purpose
Property type
Title
Price
Bedrooms
Bathrooms
Area
Location
Favorite
```

---

# 23. Property Card

Reusable:

```text
<PropertyCard />
```

Variants:

```text
grid
list
compact
map-popup
featured
```

---

# 24. Property Image

Use responsive image handling.

Provide:

```text
width
height
alt
priority
sizes
```

Avoid layout shifts.

---

# 25. Property Detail Page

Structure:

```text
Breadcrumb
Gallery
Title
Price
Key details
Location
Description
Amenities
Features
Floor plan
Project
Map
Agent
Enquiry
Viewing booking
Similar properties
```

---

# 26. Property Gallery

Features:

```text
Thumbnail navigation
Fullscreen
Swipe
Keyboard navigation
Lazy loading
```

---

# 27. Property Gallery Accessibility

Support:

```text
Alt text
Keyboard navigation
Focus management
Accessible dialog
```

---

# 28. Property Enquiry

CTA:

```text
Enquire Now
```

Form:

```text
Name
Email
Phone
Message
Preferred contact
```

If authenticated:

```text
Prefill customer information
```

---

# 29. Viewing CTA

```text
Schedule Viewing
```

Flow:

```text
Select date
 ↓
Load availability
 ↓
Select time
 ↓
Confirm details
 ↓
Submit
 ↓
Confirmation
```

---

# 30. Viewing Calendar

Show:

```text
Available
Unavailable
Selected
Booked
```

Never expose internal booking information.

---

# 31. Favorite

Unauthenticated:

```text
Ask user to login
```

Authenticated:

```text
Toggle favorite
```

Use optimistic UI only when rollback behavior is implemented correctly.

---

# 32. Saved Search

Allow:

```text
Save search
Name search
Enable alerts
Disable alerts
Delete search
```

---

# 33. Header

Public header:

```text
Logo
Buy
Rent
Projects
Locations
Search
Favorites
Login
```

Mobile:

```text
Logo
Search
Menu
```

---

# 34. Footer

Include:

```text
Company
Properties
Projects
Locations
Contact
Privacy
Terms
Social links
```

---

# 35. Mobile Navigation

Use:

```text
Bottom navigation
```

only for authenticated dashboards if it improves usability.

Public site can use:

```text
Mobile drawer
```

---

# 36. Design System

Create reusable design tokens:

```text
Colors
Typography
Spacing
Radius
Shadows
Borders
Transitions
Breakpoints
```

---

# 37. Recommended Visual Direction

For a professional Oman real estate brand:

```text
Clean
Premium
Corporate
Trustworthy
Minimal
Image-focused
```

Avoid excessive:

```text
Gradients
Animations
Decorative UI
```

---

# 38. Color Tokens

Use semantic tokens:

```text
primary
secondary
accent
background
surface
foreground
muted
border
success
warning
danger
```

Do not hardcode colors throughout components.

---

# 39. Typography

Recommended:

```text
Inter
```

or:

```text
Poppins
```

For Arabic, choose a font with strong Arabic glyph coverage.

---

# 40. Typography Scale

Define:

```text
Display
H1
H2
H3
H4
Body
Small
Caption
```

Keep a consistent scale.

---

# 41. Spacing

Use a consistent spacing system:

```text
4
8
12
16
20
24
32
40
48
64
80
```

Exact scale can be implemented using the selected CSS/design-system framework.

---

# 42. Border Radius

Define:

```text
sm
md
lg
xl
pill
```

Avoid arbitrary values throughout the application.

---

# 43. Buttons

Variants:

```text
primary
secondary
outline
ghost
danger
link
```

States:

```text
default
hover
focus
active
disabled
loading
```

---

# 44. Form Controls

Reusable:

```text
Input
Select
Combobox
Textarea
Checkbox
Radio
Switch
DatePicker
TimePicker
FileUpload
```

---

# 45. Form Validation

Use shared schemas.

Recommended:

```text
Zod
```

The same validation concepts should exist on:

```text
Frontend
API
```

but API remains authoritative.

---

# 46. Form Error UX

Display:

```text
Field error
Summary error where needed
Server error
```

Never rely only on color.

---

# 47. Loading States

Use:

```text
Skeleton
Spinner
Button loading
Progress indicator
```

Avoid blank pages during loading.

---

# 48. Empty States

Examples:

```text
No properties found
No favorites
No saved searches
No enquiries
No viewings
No leads
```

Each should explain:

```text
What happened
What to do next
```

---

# 49. Error States

Examples:

```text
Property unavailable
Search failed
Viewing unavailable
Network error
Permission denied
```

Provide:

```text
Clear message
Retry
Alternative action
```

---

# 50. Toast Notifications

Use for:

```text
Saved
Deleted
Updated
Copied
Booking confirmed
```

Do not use to communicate critical information that must remain visible.

---

# 51. Modal Strategy

Use modals for:

```text
Confirmation
Quick actions
Viewing booking
Image gallery
```

Avoid putting complex workflows inside unnecessarily small dialogs.

---

# 52. Drawer Strategy

Use mobile drawers for:

```text
Filters
Navigation
Secondary details
```

---

# 53. Dashboard Architecture

Common dashboard components:

```text
StatCard
DataTable
FilterBar
DateRange
ActivityList
Timeline
Calendar
Chart
```

---

# 54. Customer Dashboard

Overview:

```text
Favorites
Saved searches
Recent enquiries
Upcoming viewings
Notifications
```

---

# 55. Customer Dashboard UX

Prioritize:

```text
Upcoming viewing
Recent enquiry
Saved properties
```

above less important metrics.

---

# 56. Agent Dashboard

Display:

```text
New leads
Open leads
Today's follow-ups
Today's viewings
Upcoming viewings
```

---

# 57. Agent Lead Table

Columns:

```text
Lead
Property
Status
Priority
Source
Next follow-up
Assigned date
```

---

# 58. Lead Detail UI

Sections:

```text
Customer
Property
Status
Timeline
Activities
Notes
Follow-ups
Viewings
```

---

# 59. Lead Timeline

Display:

```text
Created
Assigned
Contacted
Viewing
Follow-up
Status change
```

---

# 60. Admin Dashboard

Display:

```text
Total properties
Published properties
New leads
Open leads
Upcoming viewings
Conversion rate
```

---

# 61. Admin Property Table

Columns:

```text
Reference
Title
Type
Purpose
Price
Location
Agent
Status
Updated
```

---

# 62. Admin Bulk Actions

Potential:

```text
Publish
Archive
Assign agent
Change status
Delete/restore where allowed
```

Require confirmation for destructive operations.

---

# 63. Property Management Form

Sections:

```text
Basic information
Pricing
Property details
Location
Media
Amenities
Features
SEO
Publishing
```

---

# 64. Property Form UX

Use:

```text
Tabs
Sections
Progressive disclosure
Autosave where appropriate
```

Avoid one extremely long form.

---

# 65. Property Media Upload UX

Display:

```text
Upload area
Progress
Preview
Primary image
Reorder
Delete
Validation errors
```

---

# 66. Property Map Picker

Admin/agent can:

```text
Search location
Drag marker
Set coordinates
```

Public exact location exposure must follow the property privacy rules.

---

# 67. Map Architecture

Use a map provider abstraction.

Possible providers:

```text
Google Maps
Mapbox
OpenStreetMap-based provider
```

Do not hardcode provider-specific business logic into property components.

---

# 68. Map Components

```text
PropertyMap
PropertyMarker
ClusterMarker
MapPopup
MapSearch
```

---

# 69. Map Performance

Do not render hundreds/thousands of DOM markers individually.

Use:

```text
Marker clustering
Viewport-based loading
Server-side bounding-box query
```

---

# 70. Map Data

Return lightweight data:

```text
id
lat
lng
price
type
slug
thumbnail
```

Do not return full property records for map markers.

---

# 71. Arabic RTL

The application must support:

```text
LTR
RTL
```

based on locale.

---

# 72. Locale Routes

Possible:

```text
/en/...
/ar/...
```

or another locale strategy supported by the application architecture.

---

# 73. RTL Layout

Do not manually mirror every component.

Use logical CSS properties:

```text
margin-inline
padding-inline
inset-inline
text-align: start
```

where possible.

---

# 74. Arabic Typography

Test:

```text
Headings
Body
Tables
Forms
Numbers
Mixed-language content
```

---

# 75. Bidirectional Text

Special care for:

```text
Phone numbers
Property references
OMR values
URLs
Emails
```

Use appropriate directional isolation where necessary.

---

# 76. Currency Formatting

Use:

```text
Intl.NumberFormat
```

with:

```text
OMR
```

and locale.

---

# 77. Phone Formatting

Display normalized Oman numbers.

Example:

```text
+968 XXXXXXXX
```

---

# 78. SEO Architecture

Every public page should define:

```text
title
description
canonical
Open Graph
Twitter/X metadata where required
```

---

# 79. Dynamic Property SEO

Property detail should dynamically generate:

```text
title
description
canonical
Open Graph image
```

---

# 80. Structured Data

Potential:

```text
RealEstateAgent
Organization
Residence
Product/Offer where appropriate
BreadcrumbList
WebSite
```

Use only schema types that accurately describe the page.

---

# 81. Sitemap

Generate:

```text
Static pages
Published properties
Published projects
Location pages
```

Exclude:

```text
Draft
Private
Archived
```

---

# 82. Robots

Block:

```text
/admin
/account
/agent
/api
```

as appropriate.

Do not accidentally block public property pages.

---

# 83. Canonical URLs

Canonical must prevent:

```text
Duplicate filter URLs
Tracking parameters
Alternate URL variations
```

from creating unnecessary indexable duplicates.

---

# 84. Frontend Security

Never trust:

```text
URL params
Client state
Hidden fields
Client-side permissions
```

Server/API must enforce security.

---

# 85. Permission-Based Rendering

The UI may hide:

```text
Admin actions
Agent actions
```

but the API must independently enforce permissions.

---

# 86. Authentication State

Use secure server-aware authentication.

Avoid storing sensitive authentication tokens in:

```text
localStorage
```

when HTTP-only cookies can be used.

---

# 87. Session Handling

Frontend should handle:

```text
Authenticated
Unauthenticated
Expired
Suspended
```

states.

---

# 88. Error Boundary

Create route-level error boundaries for:

```text
Public pages
Customer
Agent
Admin
```

---

# 89. Not Found

Create:

```text
not-found.tsx
```

with useful navigation.

---

# 90. Global Error

Provide a controlled:

```text
global-error.tsx
```

strategy.

Do not expose internal stack traces.

---

# 91. Performance Strategy

Use:

```text
Server Components
Image optimization
Code splitting
Lazy loading
Streaming
Caching
CDN
```

---

# 92. Property Listing Performance

Optimize:

```text
Images
API payload
Number of cards
Pagination
Server rendering
```

---

# 93. Infinite Scroll

Do not use infinite scroll by default for SEO-critical property listing pages.

Prefer:

```text
Pagination
```

or:

```text
Load more
```

with crawlable URLs.

---

# 94. Search Debouncing

Autocomplete should debounce network requests.

Example:

```text
200–300ms
```

Tune based on actual UX.

---

# 95. Search Cancellation

Cancel obsolete requests when users type rapidly.

Prevent:

```text
Old result replacing newer result
```

---

# 96. Optimistic UI

Appropriate for:

```text
Favorite toggle
Read notification
```

Use carefully for:

```text
Viewing booking
Lead status
Property publishing
```

because server validation is critical.

---

# 97. Accessibility

All interactive components require:

```text
Keyboard access
Visible focus
Accessible labels
Correct semantics
```

---

# 98. Accessibility for Property Cards

Entire card should not become an inaccessible nested-link/button structure.

Design a clear interaction model:

```text
Card link
Favorite button
```

with separate semantics.

---

# 99. Accessibility for Filters

Filter drawer must:

```text
Trap focus when modal
Have accessible title
Close with Escape
Return focus to trigger
```

---

# 100. Accessibility for Maps

Map should not be the only way to discover properties.

Always provide:

```text
List view
```

alongside the map.

---

# 101. Responsive Breakpoints

Define a consistent system such as:

```text
sm
md
lg
xl
2xl
```

Do not scatter arbitrary breakpoint values.

---

# 102. Mobile-First

Build:

```text
Mobile
 ↓
Tablet
 ↓
Desktop
```

rather than designing desktop and shrinking it.

---

# 103. Touch Targets

Interactive controls should have comfortable touch areas.

Target approximately:

```text
44 × 44 CSS px
```

where practical.

---

# 104. Navigation Accessibility

Support:

```text
Skip link
Keyboard navigation
Accessible menu
Visible focus
```

---

# 105. Design Tokens

Centralize:

```text
colors
typography
spacing
radii
shadows
z-index
breakpoints
```

---

# 106. Component Architecture

Recommended:

```text
Primitive UI
 ↓
Domain components
 ↓
Page sections
 ↓
Pages
```

Example:

```text
Button
 ↓
FavoriteButton
 ↓
PropertyCard
 ↓
PropertyGrid
 ↓
PropertyListingPage
```

---

# 107. Avoid Giant Components

Avoid:

```text
PropertyPage.tsx
```

containing thousands of lines.

Split into:

```text
PropertyGallery
PropertySummary
PropertyFeatures
PropertyLocation
PropertyAgent
PropertyEnquiry
ViewingBooking
SimilarProperties
```

---

# 108. Reusable Domain Components

Create reusable components for:

```text
Property
Lead
Viewing
Notification
Dashboard
Search
```

---

# 109. Component Naming

Use clear names:

```text
PropertyCard
PropertyGallery
PropertyPrice
ViewingCalendar
LeadTimeline
```

Avoid generic names such as:

```text
Box1
Panel2
```

---

# 110. Styling Strategy

Choose one primary styling system.

Recommended:

```text
Tailwind CSS
```

or:

```text
CSS Modules
```

Do not mix multiple systems unnecessarily.

---

# 111. UI Library

Optional:

```text
shadcn/ui
```

or another accessible component system.

Use it as a foundation rather than blindly importing every component.

---

# 112. Form Library

For complex forms:

```text
React Hook Form
+
Zod
```

is recommended.

---

# 113. Tables

For CRM/admin:

```text
Server-side pagination
Server-side filtering
Column visibility
Sorting
```

Avoid loading thousands of records into the browser.

---

# 114. Charts

Dashboard charts should request aggregated data from the API.

Do not fetch:

```text
100,000 lead records
```

just to calculate a chart in the browser.

---

# 115. Dashboard Date Filters

Support:

```text
Today
7 days
30 days
This month
Previous month
Custom
```

---

# 116. Dashboard Empty State

If there is no data:

```text
Show meaningful empty state
```

Do not show broken charts.

---

# 117. Frontend Error Monitoring

Track:

```text
Unhandled client exceptions
API errors
Navigation errors
Performance issues
```

Avoid sending sensitive customer data.

---

# 118. Analytics

Track meaningful events:

```text
property_view
property_search
favorite_added
enquiry_submitted
viewing_started
viewing_booked
```

---

# 119. Analytics Privacy

Do not send:

```text
Passwords
Private CRM notes
Full phone numbers
Sensitive customer information
```

unless explicitly required and legally appropriate.

---

# 120. Conversion Funnel

Measure:

```text
Property impression
 ↓
Property view
 ↓
Enquiry
 ↓
Lead qualification
 ↓
Viewing
 ↓
Conversion
```

---

# 121. Frontend Caching

Public property data can use:

```text
Next.js caching/revalidation
```

where appropriate.

Private CRM data should use:

```text
No public caching
```

---

# 122. Revalidation

Property pages may be revalidated when:

```text
Property updated
Price changed
Status changed
Images changed
```

---

# 123. Preview/Draft

CMS users should be able to preview unpublished content where required.

Preview must be protected.

---

# 124. CMS Preview

Potential flow:

```text
Admin edits property
 ↓
Preview
 ↓
Frontend renders draft
```

Do not make draft content publicly indexable.

---

# 125. Internationalization

Keep UI strings separate from content.

Example:

```text
translations/en
translations/ar
```

CMS content can have localized fields where necessary.

---

# 126. Translation Strategy

System UI:

```text
i18n files
```

Property/content:

```text
Payload localized fields
```

---

# 127. Content Fallback

If Arabic content is missing:

```text
Use configured fallback language
```

Do not render empty critical sections.

---

# 128. SEO Localization

Each localized page should have:

```text
Localized title
Localized description
Canonical
Language alternate
```

---

# 129. Frontend Environment Configuration

Use:

```text
NEXT_PUBLIC_SITE_URL
NEXT_PUBLIC_MAP_PROVIDER
NEXT_PUBLIC_ANALYTICS_ID
```

Only expose values intended for the browser.

---

# 130. Frontend Testing Requirements

Every major UI component should test:

```text
Loading
Success
Empty
Error
Mobile
Desktop
Keyboard
```

---

# 131. Frontend Definition of Done

```text
[ ] Responsive
[ ] Accessible
[ ] Arabic RTL
[ ] Loading state
[ ] Empty state
[ ] Error state
[ ] API integration
[ ] Authorization behavior
[ ] SEO
[ ] Analytics
[ ] Performance
[ ] Automated tests
```

---

# 132. Public Website Definition of Done

```text
[ ] Homepage
[ ] Property listing
[ ] Search
[ ] Filters
[ ] Map
[ ] Property detail
[ ] Projects
[ ] Locations
[ ] Enquiry
[ ] Viewing booking
[ ] Favorites
[ ] Responsive
[ ] Arabic
[ ] English
[ ] SEO
```

---

# 133. Customer Portal Definition of Done

```text
[ ] Login
[ ] Profile
[ ] Favorites
[ ] Saved searches
[ ] Enquiries
[ ] Viewings
[ ] Notifications
```

---

# 134. Agent Portal Definition of Done

```text
[ ] Dashboard
[ ] Leads
[ ] Lead detail
[ ] Activities
[ ] Follow-ups
[ ] Calendar
[ ] Availability
[ ] Notifications
```

---

# 135. Admin Portal Definition of Done

```text
[ ] Dashboard
[ ] Properties
[ ] Approval
[ ] Leads
[ ] Customers
[ ] Agents
[ ] Projects
[ ] Locations
[ ] Viewings
[ ] Reports
[ ] Audit logs
[ ] Settings
```

---

# 136. Recommended Implementation Order

```text
1. Design tokens
2. Base UI primitives
3. Public layout
4. Header/footer
5. Property card
6. Property listing
7. Search/filter system
8. Property detail
9. Map
10. Enquiry
11. Viewing booking
12. Authentication
13. Customer dashboard
14. Agent dashboard
15. Admin dashboard
16. Arabic/RTL
17. SEO
18. Accessibility
19. Analytics
20. Performance optimization
```

---

# 137. Final Frontend Principle

The frontend should be:

```text
SEO-first
Mobile-first
Accessibility-first
Server-rendered where possible
API-driven
Componentized
Localized
Performance-conscious
```

The application should not become a giant client-side SPA when Next.js Server Components can provide faster and simpler public pages.

---

# 138. Next Document

```text
43-payload-cms-architecture-and-collections.md
```

It should define:

```text
Payload CMS configuration
Collections
Globals
Access control
Hooks
Admin UI
Draft/publish
Versioning
Localization
Media
Relationships
Workflows
Custom fields
Rich text
SEO fields
User roles
Payload API integration
Database mapping
CMS/editor workflow

---

## 14-testing.md

# Real Estate Listing Portal — Testing & Quality Assurance Specification

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS + Redis  
**Document:** 41 — Testing & Quality Assurance Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines the quality strategy for the entire application.

Testing must cover:

```text
Frontend
Backend
Payload CMS
Database
APIs
Authentication
Authorization
Search
CRM
Viewing booking
Notifications
Media
Performance
Security
Accessibility
SEO
Deployment
```

The objective is not merely high test coverage. The objective is confidence that business-critical workflows cannot silently break.

---

# 2. QA Principles

Use:

```text
Automated tests
+
Manual QA
+
CI quality gates
+
Production smoke tests
```

Prioritize:

```text
Business-critical workflows
Security
Data integrity
Booking concurrency
Authorization
```

---

# 3. Testing Pyramid

```text
              E2E
             /             API / Integration
          /                 Unit Tests     Component Tests
```

Most tests should be:

```text
Unit
Integration
Component
```

Use E2E for critical user journeys.

---

# 4. Test Environments

Use:

```text
Local
CI
Staging
Production smoke
```

Never run destructive tests against production.

---

# 5. Test Data

Use deterministic test fixtures.

Examples:

```text
test customer
test agent
test admin
test properties
test locations
test leads
test viewing schedules
```

---

# 6. Test Database

CI should use an isolated database:

```text
PostgreSQL + PostGIS
```

Do not use developer production databases.

---

# 7. Test Data Reset

Each test suite should have controlled:

```text
setup
seed
cleanup
```

Use transactions where appropriate.

---

# 8. Test Categories

Required:

```text
Unit
Component
Integration
API
Database
Authorization
Security
E2E
Performance
Accessibility
SEO
Regression
```

---

# 9. Unit Testing

Unit tests validate isolated functions.

Examples:

```text
price formatting
slug generation
property filters
lead status transitions
slot generation
notification template rendering
permission checks
```

---

# 10. Unit Test Tool

Recommended:

```text
Vitest
```

or Jest.

Use one consistently.

---

# 11. Unit Test Example Areas

Test:

```text
formatCurrency()
generateReference()
normalizePhone()
normalizeEmail()
calculateAvailableSlots()
canAccessProperty()
canAccessLead()
```

---

# 12. Property Validation Tests

Test:

```text
Missing title
Invalid price
Negative area
Invalid coordinates
Invalid property type
Missing required location
```

---

# 13. Lead Status Tests

Test valid transitions:

```text
new → assigned
assigned → contacted
contacted → qualified
qualified → converted
```

Test invalid transitions:

```text
converted → new
lost → contacted
```

unless explicit reopen logic exists.

---

# 14. Viewing Slot Tests

Test:

```text
Working hours
Blocked times
Existing bookings
Company holidays
Buffer times
Minimum notice
Maximum booking window
Timezone
```

---

# 15. Timezone Tests

Important cases:

```text
Asia/Muscat
UTC conversion
DST-aware future architecture
Date boundary
Midnight
```

Even though Oman does not currently use DST, timezone-safe code is still required.

---

# 16. Notification Template Tests

Test:

```text
All variables supplied
Missing variable
Arabic template
English template
Special characters
Long property title
Long customer name
```

---

# 17. Permission Unit Tests

Test every critical permission:

```text
customer
agent
admin
super_admin
```

---

# 18. Component Testing

Test UI components independently.

Examples:

```text
PropertyCard
PropertyFilters
SearchBar
PriceFilter
FavoriteButton
ViewingCalendar
LeadTable
NotificationBell
```

---

# 19. Component Test Areas

Verify:

```text
Rendering
Interaction
Loading
Empty state
Error state
Accessibility
Responsive behavior
```

---

# 20. API Testing

Test all API endpoints.

For each endpoint:

```text
Valid request
Invalid request
Unauthenticated request
Unauthorized request
Not found
Conflict
Rate limit
```

---

# 21. API Contract Testing

Verify:

```text
Request schema
Response schema
HTTP status
Error format
Pagination
```

---

# 22. Property API Tests

Test:

```text
GET property list
GET property detail
POST property
PATCH property
publish
archive
```

---

# 23. Property Authorization Tests

Critical:

```text
Customer cannot edit property
Agent can edit assigned property
Agent cannot edit another agent's property
Admin can edit all
Super Admin can edit all
```

---

# 24. Lead API Tests

Test:

```text
Create
Read
Update
Assign
Status change
Follow-up
Activity
Convert
Lose
Reopen
```

---

# 25. Lead Authorization Tests

Test:

```text
Customer sees own customer-facing data
Agent sees assigned leads
Agent cannot access another agent's private lead
Admin sees all
```

---

# 26. Viewing API Tests

Test:

```text
Availability
Booking
Confirm
Cancel
Reschedule
Complete
No-show
```

---

# 27. Viewing Concurrency Testing

This is a high-priority test.

Scenario:

```text
Customer A requests 10:00
Customer B requests 10:00
```

Expected:

```text
Only one booking succeeds
```

---

# 28. Booking Race Condition Test

Run concurrent requests:

```text
20–100 simultaneous booking requests
```

for one slot.

Expected:

```text
Exactly one valid booking
```

or the configured capacity.

---

# 29. Booking Transaction Test

Verify that booking creation and related records are atomic.

If any required operation fails:

```text
Transaction rolls back
```

---

# 30. Idempotency Test

Send the same:

```text
Idempotency-Key
```

multiple times.

Expected:

```text
One business operation
```

---

# 31. Retry Test

Simulate:

```text
Network timeout
Provider 500
Temporary Redis failure
```

Verify:

```text
Retry occurs
```

without duplicate business records.

---

# 32. Notification Tests

Test:

```text
Email
WhatsApp
SMS
In-app
```

using mocked providers in CI.

---

# 33. Notification Failure Tests

Simulate:

```text
Provider unavailable
Invalid recipient
Rate limit
Timeout
Webhook failure
```

Expected:

```text
Correct retry/failure state
```

---

# 34. Webhook Tests

Test:

```text
Valid signature
Invalid signature
Duplicate event
Unknown event
Delayed event
Out-of-order event
```

---

# 35. Database Testing

Test:

```text
Foreign keys
Unique constraints
Check constraints
Indexes
Transactions
Migration
Seed data
```

---

# 36. Migration Tests

For every migration:

```text
Fresh database
Existing database
Upgrade
Application startup
```

---

# 37. Seed Tests

Verify:

```text
Seeds run successfully
Seeds are idempotent
Required reference data exists
```

---

# 38. PostGIS Tests

Test:

```text
Point storage
Distance query
Bounding box
Nearby properties
Coordinate validation
Spatial index
```

---

# 39. Map Search Test

Example:

```text
Search within 5 km
```

Verify only properties inside expected radius are returned.

---

# 40. Search Testing

Test:

```text
Keyword
Location
Property type
Purpose
Price
Bedrooms
Bathrooms
Area
Amenities
Features
Project
Combined filters
Sorting
Pagination
```

---

# 41. Search Edge Cases

Test:

```text
No results
Very broad search
Very narrow search
Special characters
Arabic search
Mixed Arabic/English
Long query
Unknown location
```

---

# 42. Arabic Search

Test:

```text
Arabic property title
Arabic location
Arabic description
```

Verify:

```text
Search
Sorting
Display
URLs
```

---

# 43. Full-Text Search Tests

Verify:

```text
search_vector updates
```

when:

```text
Title changes
Description changes
Location changes
Property type changes
```

---

# 44. Pagination Tests

Test:

```text
page=1
page=2
last page
empty page
limit=1
maximum limit
invalid limit
```

---

# 45. Filtering Tests

Verify filters combine correctly.

Example:

```text
Sale
+
Villa
+
Muscat
+
OMR 100k–150k
+
3 bedrooms
```

---

# 46. Sorting Tests

Test:

```text
Newest
Oldest
Price low-high
Price high-low
Area
Featured
```

Only permitted sort fields should work.

---

# 47. Authentication Testing

Test:

```text
Registration
Login
Logout
Email verification
Password reset
Password change
Session expiration
Session revocation
```

---

# 48. Authentication Security Tests

Test:

```text
Brute force
Invalid password
Expired reset token
Used reset token
Invalid verification token
Session reuse after logout
```

---

# 49. Authorization Testing

Build a permission matrix test suite.

For each role:

```text
Customer
Agent
Admin
Super Admin
```

test every protected resource.

---

# 50. IDOR Testing

Attempt:

```text
Customer A → Customer B data
Agent A → Agent B lead
Agent A → Agent B property
Customer → Admin records
```

Expected:

```text
Access denied
```

---

# 51. Mass Assignment Testing

Attempt to submit:

```json
{
  "role": "super_admin",
  "status": "active"
}
```

through customer-facing endpoints.

Expected:

```text
Sensitive fields ignored/rejected
```

---

# 52. CSRF Testing

Where cookie-based authenticated mutations are used, test:

```text
Cross-origin mutation
Invalid CSRF token where applicable
SameSite behavior
```

---

# 53. XSS Testing

Test user-generated fields:

```text
Property description
Lead message
Customer notes
Agent notes
CMS content
```

Payloads should be sanitized according to rendering context.

---

# 54. SQL Injection Testing

Test API parameters:

```text
search
sort
filter
location
property ID
```

Expected:

```text
No raw SQL execution
No database error exposure
```

---

# 55. File Upload Security Testing

Test:

```text
Oversized file
Invalid MIME type
Executable file
Malformed image
SVG with unsafe content
Duplicate file
```

---

# 56. File Upload Limits

Verify:

```text
Maximum file size
Maximum dimensions
Allowed extensions
Allowed MIME types
```

---

# 57. Admin Testing

Test:

```text
Property approval
Property publishing
Lead assignment
Agent management
User management
Reports
Content
Audit logs
```

---

# 58. Role Change Testing

Test:

```text
Agent → Admin
Admin → Agent
Customer → Agent
```

Verify:

```text
Permissions change
Sessions handled correctly
Audit event created
```

---

# 59. Suspension Testing

Suspend user.

Verify:

```text
Login blocked
Existing sessions revoked
API blocked
```

---

# 60. E2E Testing

Recommended tool:

```text
Playwright
```

---

# 61. Customer E2E Flow

Test:

```text
Open website
 ↓
Search property
 ↓
Open property
 ↓
Favorite
 ↓
Submit enquiry
 ↓
Login/register
 ↓
Book viewing
 ↓
View confirmation
```

---

# 62. Agent E2E Flow

Test:

```text
Login
 ↓
Dashboard
 ↓
View assigned lead
 ↓
Contact lead
 ↓
Schedule follow-up
 ↓
View today's appointments
 ↓
Complete viewing
```

---

# 63. Admin E2E Flow

Test:

```text
Login
 ↓
Review property
 ↓
Approve
 ↓
Publish
 ↓
Review lead
 ↓
Assign agent
 ↓
View analytics
```

---

# 64. Property Publishing E2E

Test:

```text
Draft
 ↓
Submit
 ↓
Admin approval
 ↓
Publish
 ↓
Public URL
 ↓
Search result
```

---

# 65. Viewing E2E

Test:

```text
Customer opens property
 ↓
Selects date
 ↓
Selects slot
 ↓
Books
 ↓
Agent notified
 ↓
Customer notified
 ↓
Reminder
 ↓
Viewing completed
```

---

# 66. Viewing Conflict E2E

Two browser sessions:

```text
Customer A
Customer B
```

attempt same slot.

Expected:

```text
One succeeds
One receives slot unavailable
```

---

# 67. Notification E2E

Use staging provider/test mailbox.

Verify:

```text
Event
 ↓
Queue
 ↓
Worker
 ↓
Provider
 ↓
Status
```

---

# 68. Email Testing

Test:

```text
HTML
Plain text
Links
Arabic RTL
Mobile rendering
Desktop rendering
```

---

# 69. WhatsApp Testing

Use provider test environment where available.

Verify:

```text
Template
Variables
Language
Delivery callback
Duplicate prevention
```

---

# 70. SMS Testing

Verify:

```text
Unicode
Arabic
Message segmentation
Delivery status
Opt-out behavior
```

---

# 71. Accessibility Testing

Target:

```text
WCAG 2.2 AA
```

where practical.

---

# 72. Accessibility Areas

Test:

```text
Keyboard navigation
Focus states
Labels
Forms
Buttons
Images
Color contrast
Headings
Screen readers
Dialogs
Menus
```

---

# 73. Accessibility Automation

Use:

```text
axe
```

or equivalent.

Automation should be supplemented by manual keyboard/screen-reader testing.

---

# 74. Responsive Testing

Test at least:

```text
Mobile
Tablet
Desktop
Large desktop
```

---

# 75. Browser Testing

Recommended:

```text
Chrome
Firefox
Safari
Edge
```

Mobile:

```text
iOS Safari
Android Chrome
```

---

# 76. SEO Testing

Verify:

```text
Title
Meta description
Canonical
Open Graph
Structured data
Sitemap
Robots
Clean URLs
```

---

# 77. Property SEO Tests

Published property should have:

```text
Unique title
Unique description
Canonical URL
Structured property data where applicable
Indexable URL
```

---

# 78. SEO Security

Ensure private pages have:

```text
noindex
```

where appropriate.

---

# 79. Performance Testing

Measure:

```text
LCP
INP
CLS
TTFB
```

and server/API latency.

---

# 80. Core Web Vitals

Target strong real-user performance.

Pay particular attention to:

```text
Property images
Search results
Mobile navigation
Maps
```

---

# 81. Image Performance Tests

Verify:

```text
Responsive images
Lazy loading
Correct dimensions
Modern formats
CDN delivery
```

---

# 82. API Performance Tests

Measure:

```text
Property list
Search
Property detail
Availability
Lead creation
Viewing booking
```

---

# 83. Database Performance Tests

Use realistic data volumes:

```text
10,000+ properties
100,000+ leads
```

where practical in staging/load-test environments.

---

# 84. Search Performance

Test:

```text
Simple query
Complex filter query
Map query
Full-text query
```

with realistic indexes.

---

# 85. Load Testing

Use:

```text
k6
```

or equivalent.

Test:

```text
Homepage
Property listing
Property search
Property detail
API
```

---

# 86. Booking Load Test

High priority.

Simulate:

```text
Concurrent users
Same property
Same time slot
```

Verify:

```text
No double booking
No inconsistent state
```

---

# 87. Queue Load Test

Simulate:

```text
Thousands of notification jobs
```

Verify:

```text
Queue processing
Retries
No duplicate sends
```

---

# 88. Stress Testing

Gradually increase:

```text
Requests
Concurrent users
Search complexity
Queue jobs
```

until performance limits are identified.

---

# 89. Soak Testing

Run moderate load for:

```text
1–4 hours
```

to detect:

```text
Memory leaks
Queue accumulation
Connection leaks
Database degradation
```

---

# 90. Regression Testing

Every major release should run:

```text
Authentication
Property search
Property detail
Lead
Viewing
Notification
Admin
```

regression suite.

---

# 91. Smoke Testing

After every deployment:

```text
Health endpoint
Homepage
Property search
Property detail
Login
Admin
```

---

# 92. Production Smoke Testing

Use only non-destructive checks.

Do not:

```text
Create real leads
Book real appointments
Send real marketing messages
```

unless a controlled test account/process exists.

---

# 93. Contract Testing

Verify external providers:

```text
Email
WhatsApp
SMS
Storage
```

against expected request/response formats.

---

# 94. Mocking External Providers

CI should mock:

```text
Email
WhatsApp
SMS
Maps
Storage
```

unless a dedicated integration-test environment is required.

---

# 95. Test Fixtures

Recommended fixtures:

```text
customerFixture
agentFixture
adminFixture
propertyFixture
leadFixture
viewingFixture
notificationFixture
```

---

# 96. Test Factories

Use factories rather than copying large static JSON fixtures.

Example:

```text
createTestProperty()
createTestLead()
createTestViewing()
```

Allow overrides:

```text
createTestProperty({
  status: "published"
})
```

---

# 97. Test Naming

Use clear names:

```text
should prevent an agent from accessing another agent's lead
```

rather than:

```text
test1
```

---

# 98. Test Isolation

Tests must not depend on:

```text
Execution order
Other test data
Developer machine state
External provider availability
```

---

# 99. Flaky Test Policy

Any flaky test must be:

```text
Investigated
Fixed
or
Explicitly quarantined with an issue
```

Do not simply retry indefinitely.

---

# 100. CI Quality Gates

Required:

```text
Lint passes
Type check passes
Unit tests pass
Integration tests pass
Build passes
```

Security-sensitive releases:

```text
Security tests pass
```

---

# 101. Coverage

Coverage targets should be risk-based.

Recommended initial target:

```text
Critical business logic: 90%+
Overall application: 70–80%+
```

Do not optimize only for coverage percentage.

---

# 102. Critical Code Requiring High Coverage

```text
Authorization
Viewing booking
Availability
Lead status transitions
Property publishing
Notification idempotency
Payment logic if added later
```

---

# 103. Mutation Testing

Optional future:

```text
Stryker
```

Useful for critical business logic.

---

# 104. Security Scanning

CI should include:

```text
Dependency scanning
Container scanning
Secret scanning
```

---

# 105. Secret Scanning

Prevent commits containing:

```text
API keys
Private keys
Database credentials
Tokens
```

---

# 106. Database Security Tests

Verify:

```text
Application user permissions
No public database access
No superuser usage
```

---

# 107. Infrastructure Tests

Staging should verify:

```text
HTTPS
DNS
CDN
Firewall
Database
Redis
Object storage
Health checks
```

---

# 108. Disaster Recovery Test

Periodically test:

```text
Database restore
Object restore
Application redeployment
DNS/traffic recovery
```

---

# 109. Backup Test

A successful backup job is not enough.

Verify:

```text
Backup exists
Backup is readable
Restore succeeds
Application can connect
Data is consistent
```

---

# 110. Data Integrity Tests

Verify:

```text
No orphaned properties
No orphaned leads
No orphaned viewings
No invalid references
No duplicate references
```

---

# 111. Referential Integrity

Run periodic checks for:

```text
Broken foreign keys
Missing related records
Invalid statuses
```

---

# 112. Audit Tests

Critical actions must generate audit records:

```text
Property publish
Property archive
Lead assignment
Lead status change
Viewing cancellation
Role change
User suspension
```

---

# 113. Audit Immutability Test

Attempt:

```text
Edit audit log
Delete audit log
```

Expected:

```text
Denied
```

---

# 114. Search Data Integrity

When a property changes:

```text
Search index/vector updated
```

Test:

```text
Change title
Change price
Change location
Change status
```

---

# 115. Cache Tests

Verify that:

```text
Public cache updates after important property changes
```

and:

```text
Private data never enters shared cache
```

---

# 116. Media Tests

Verify:

```text
Upload
Processing
Optimization
CDN delivery
Deletion
Authorization
```

---

# 117. Media Failure Test

Simulate:

```text
Storage unavailable
Image processing failure
Large upload
Malformed image
```

Expected:

```text
Graceful error
No corrupt property record
```

---

# 118. Admin UX Testing

Admin workflows must be tested for:

```text
Bulk actions
Filters
Pagination
Tables
Forms
Validation
Permissions
```

---

# 119. Customer UX Testing

Test:

```text
Search
Filters
Favorites
Saved searches
Enquiries
Viewing booking
Account
Notifications
```

---

# 120. Agent UX Testing

Test:

```text
Dashboard
Leads
Properties
Calendar
Availability
Follow-ups
Notifications
```

---

# 121. Arabic UI Testing

Verify:

```text
RTL layout
Arabic fonts
Mixed Arabic/English
Numbers
Dates
Currency
Forms
Tables
```

---

# 122. Oman-Specific Testing

Verify:

```text
OMR formatting
+968 phone numbers
Asia/Muscat timezone
Arabic/English
Oman locations
```

---

# 123. Date/Time Testing

Test:

```text
Same-day booking
Next-day booking
Month boundary
Year boundary
UTC conversion
Invalid date
```

---

# 124. Data Privacy Testing

Verify customers cannot access:

```text
Other customers
Internal notes
Agent notes
Private coordinates
Audit logs
```

---

# 125. Logging Privacy Testing

Verify logs do not contain:

```text
Passwords
Authentication tokens
Full private messages unnecessarily
Secrets
```

---

# 126. Production Readiness Test

Before launch:

```text
Functional tests
Security tests
Performance tests
Accessibility tests
SEO tests
Backup test
Restore test
Monitoring test
```

must be completed.

---

# 127. Release Candidate Process

```text
Feature complete
 ↓
Automated test suite
 ↓
Staging deployment
 ↓
Regression
 ↓
Security
 ↓
Performance
 ↓
UAT
 ↓
Release approval
 ↓
Production
```

---

# 128. UAT

User Acceptance Testing should cover real business workflows.

Participants:

```text
Admin
Agent
Customer representative
```

---

# 129. UAT Scenarios

Minimum:

```text
Create property
Approve property
Publish property
Search property
Submit enquiry
Assign lead
Schedule viewing
Reschedule viewing
Complete viewing
```

---

# 130. Bug Severity

Recommended:

```text
P0 Critical
P1 High
P2 Medium
P3 Low
```

---

# 131. P0 Example

```text
Double booking
Data loss
Authentication bypass
Customer sees private CRM data
Production unavailable
```

---

# 132. P1 Example

```text
Lead assignment broken
Property publishing broken
Notifications unavailable
Search fundamentally broken
```

---

# 133. P2 Example

```text
Non-critical dashboard issue
Minor filtering issue
```

---

# 134. P3 Example

```text
Cosmetic issue
Minor copy issue
```

---

# 135. Defect Workflow

```text
Detected
 ↓
Triaged
 ↓
Assigned
 ↓
Fixed
 ↓
Tested
 ↓
Regression tested
 ↓
Closed
```

---

# 136. QA Documentation

Maintain:

```text
Test plan
Test cases
Automation suite
Bug reports
UAT checklist
Release checklist
```

---

# 137. Test Case Format

Each important manual test should contain:

```text
ID
Title
Preconditions
Steps
Expected result
Actual result
Status
```

---

# 138. QA Definition of Done

A feature is complete only when:

```text
Code complete
Unit tests
Integration tests
UI tests
Authorization tests
Error states
Loading states
Accessibility
Responsive behavior
Documentation
```

are complete as applicable.

---

# 139. Project-Level Definition of Done

```text
[ ] Unit tests
[ ] Component tests
[ ] API tests
[ ] Integration tests
[ ] Database tests
[ ] Authorization tests
[ ] Security tests
[ ] E2E tests
[ ] Search tests
[ ] Booking concurrency tests
[ ] Notification tests
[ ] Performance tests
[ ] Load tests
[ ] Accessibility
[ ] SEO
[ ] Arabic/RTL
[ ] Oman-specific validation
[ ] Backup/restore
[ ] CI quality gates
[ ] Production smoke tests
```

---

# 140. Recommended Implementation Order

```text
1. Testing framework
2. Test database
3. Unit tests
4. Component tests
5. API tests
6. Authorization tests
7. Database tests
8. Search tests
9. Viewing concurrency tests
10. Notification tests
11. E2E tests
12. Accessibility
13. SEO
14. Performance
15. Load testing
16. Security scanning
17. UAT
18. Production smoke tests
```

---

# 141. Next Document

```text
42-frontend-architecture-and-ui-system.md
```

It should define:

```text
Next.js application structure
App Router
Layouts
Pages
Server Components
Client Components
Data fetching
State management
Forms
Design system
Tailwind/UI strategy
Responsive design
Property listing UI
Property detail UI
Search UI
Map UI
Customer dashboard
Agent dashboard
Admin dashboard
Arabic RTL
Accessibility
SEO
Loading/error/empty states
Reusable components
Frontend performance

---

## 15-development-roadmap.md

# Real Estate Listing Portal — Implementation Roadmap

**Project:** Single-Company Real Estate Listing Portal  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 19 — Implementation Roadmap  
**Version:** 1.0

---

## 1. Purpose

This document converts the architecture and specification documents into an executable development plan.

The implementation should proceed in controlled phases.

The target is a production-ready single-company real estate listing portal, not a multi-agency marketplace.

---

# 2. Implementation Philosophy

Build vertically where possible:

```text
Database
 ↓
Payload
 ↓
Service
 ↓
API
 ↓
Frontend
 ↓
Test
```

Do not build the entire frontend first and postpone backend implementation.

Each major phase should produce something testable.

---

# 3. Phase Overview

```text
Phase 0  → Project decisions
Phase 1  → Repository & environment
Phase 2  → Payload foundation
Phase 3  → Core database/master data
Phase 4  → Authentication & RBAC
Phase 5  → Property management
Phase 6  → Public website
Phase 7  → Search & maps
Phase 8  → Customer portal
Phase 9  → Leads / CRM
Phase 10 → Viewing management
Phase 11 → Agent portal
Phase 12 → Notifications
Phase 13 → SEO & content
Phase 14 → Testing & QA
Phase 15 → Performance & security
Phase 16 → Staging
Phase 17 → Production
```

---

# 4. Phase 0 — Final Project Decisions

Before writing application code, confirm:

```text
[ ] Company branding
[ ] Primary domain
[ ] Arabic required
[ ] English required
[ ] Property categories
[ ] Sale/rent requirements
[ ] Property types
[ ] Oman location hierarchy
[ ] Agent roles
[ ] Customer roles
[ ] Admin roles
[ ] Viewing rules
[ ] Lead workflow
[ ] WhatsApp provider
[ ] Email provider
[ ] Map provider
[ ] Object storage provider
```

Do not block on optional future features.

---

# 5. Phase 1 — Repository & Environment

Create:

```text
Git repository
Next.js application
Payload CMS
PostgreSQL
PostGIS
Docker configuration
Environment configuration
Testing framework
Linting
Formatting
```

Deliverables:

```text
[ ] Application starts
[ ] Payload Admin loads
[ ] PostgreSQL connects
[ ] PostGIS works
[ ] Environment validation works
[ ] Git baseline committed
```

---

# 6. Phase 1 — Recommended Folder Setup

Create:

```text
src/
├── app/
├── components/
├── collections/
├── globals/
├── fields/
├── hooks/
├── services/
├── features/
├── lib/
├── types/
└── config/
```

Also:

```text
tests/
scripts/
docs/
migrations/
```

---

# 7. Phase 2 — Payload Foundation

Implement:

```text
Payload configuration
PostgreSQL adapter
Media configuration
Localization
Admin configuration
Access-control foundation
Global configuration
```

Create initial globals:

```text
SiteSettings
SeoSettings
ContactSettings
Navigation
Footer
```

---

# 8. Phase 2 — Media

Implement:

```text
Media collection
Image upload
Image metadata
Public/private access
Image size handling
```

Development:

```text
Local storage
```

Production:

```text
S3-compatible storage
```

---

# 9. Phase 3 — Master Data

Create collections:

```text
PropertyTypes
Amenities
Features
Locations
Developers
Projects
```

Build relationships correctly before creating advanced property functionality.

---

# 10. Phase 3 — Location Hierarchy

Implement:

```text
Oman
 ↓
Governorate
 ↓
Wilayat/City
 ↓
Area
 ↓
Neighborhood
```

Properties should reference canonical locations rather than storing duplicate location names.

---

# 11. Phase 3 — Geospatial Foundation

Implement:

```text
Latitude
Longitude
PostGIS point
```

Add indexes suitable for:

```text
Radius search
Nearby properties
Map bounds
Distance sorting
```

Exact database implementation should follow the selected Payload/PostgreSQL adapter strategy.

---

# 12. Phase 4 — Authentication

Implement:

```text
Users
Authentication
Password reset
Email verification where required
Session handling
```

Roles:

```text
customer
agent
admin
super_admin
```

---

# 13. Phase 4 — RBAC

Define permissions for:

```text
Customer
Agent
Admin
Super Admin
```

Test:

```text
Read
Create
Update
Delete
Publish
Assign
Approve
Archive
```

---

# 14. Phase 5 — Property Collection

Implement the core:

```text
Properties
```

Fields:

```text
reference
title
slug
description
purpose
propertyType
status
availability
price
currency
pricePeriod
bedrooms
bathrooms
area
plotArea
floor
yearBuilt
furnished
parkingSpaces
location
project
developer
assignedAgent
media
amenities
features
seo
visibility
featured
expiry
internalNotes
```

---

# 15. Phase 5 — Property Workflow

Implement:

```text
draft
pending_review
approved
rejected
published
paused
reserved
sold
rented
expired
archived
```

Build explicit transition services.

Example:

```text
submitProperty()
approveProperty()
rejectProperty()
publishProperty()
pauseProperty()
reserveProperty()
markSold()
markRented()
archiveProperty()
```

---

# 16. Phase 5 — Property Validation

Validate:

```text
Required fields
Price
Area
Bedrooms
Bathrooms
Location
Property type
Purpose
Media
Agent
Status transition
```

Rules should be configurable where the business may change.

---

# 17. Phase 5 — Property Media

Implement:

```text
Upload
Reorder
Delete
Primary image
Gallery
Floor plan
Video
```

Public/private access must be enforced.

---

# 18. Phase 5 — Property Assignment

Implement:

```text
Assign agent
Reassign agent
Assignment history
```

Only authorized roles can assign/reassign properties.

---

# 19. Phase 5 — Price History

Implement:

```text
property-price-history
```

Whenever the price changes:

```text
Old price
New price
Currency
Changed by
Reason
Timestamp
```

---

# 20. Phase 5 — Audit Logs

Implement:

```text
audit-logs
```

Capture important actions:

```text
Property created
Property edited
Property approved
Property published
Property rejected
Property assigned
Price changed
Property archived
```

---

# 21. Phase 5 — First Vertical Test

At the end of Phase 5:

```text
Admin login
 ↓
Create location
 ↓
Create property type
 ↓
Create amenities
 ↓
Create property
 ↓
Upload images
 ↓
Assign agent
 ↓
Submit
 ↓
Approve
 ↓
Publish
```

This is the first major acceptance test.

---

# 22. Phase 6 — Public Website Foundation

Build:

```text
Global header
Global footer
Navigation
Responsive layout
Design system
Typography
Buttons
Forms
Cards
Breadcrumbs
```

---

# 23. Phase 6 — Home Page

Implement:

```text
Hero
Search
Featured properties
Latest properties
Property types
Locations
Projects
Company section
CTA
Articles
Footer
```

Keep initial homepage performance high.

---

# 24. Phase 6 — Property Listing

Route:

```text
/properties
```

Implement:

```text
Property cards
Pagination
Sort
Basic filters
Loading state
Empty state
Error state
```

---

# 25. Phase 6 — Property Detail

Route:

```text
/properties/[slug]
```

Implement:

```text
Gallery
Title
Price
Location
Facts
Description
Amenities
Features
Agent
Map
Enquiry
Viewing CTA
Similar properties
```

---

# 26. Phase 6 — Public Data Security

Before exposing property data verify:

```text
Only published listings
Only public fields
No internal notes
No private documents
No private owner information
No internal agent data
```

---

# 27. Phase 7 — Search

Start with PostgreSQL:

```text
Text search
pg_trgm
Filters
Sorting
Pagination
```

Do not add an external search engine initially.

---

# 28. Phase 7 — Search Filters

Implement:

```text
Purpose
Property type
Location
Price
Bedrooms
Bathrooms
Area
Amenities
Furnished
Project
Developer
```

---

# 29. Phase 7 — Map Search

Implement:

```text
Map
Property markers
Clusters
Map bounds
Search this area
Distance/nearby search
```

The map must not expose private exact locations if the business requires approximate public locations.

---

# 30. Phase 7 — Search URL State

Example:

```text
/properties?
purpose=sale
&type=villa
&location=muscat
&bedrooms=3
&minPrice=50000
&maxPrice=150000
```

URL state must be shareable and refresh-safe.

---

# 31. Phase 7 — Search Performance

Add:

```text
Indexes
Pagination
Selective fields
Controlled relationship depth
Query limits
Caching where appropriate
```

Test with realistic property volumes.

---

# 32. Phase 8 — Customer Portal

Implement:

```text
Registration
Login
Profile
Favorites
Saved searches
Enquiries
Viewings
Notifications
```

---

# 33. Phase 8 — Favorites

Customer can:

```text
Save
Remove
View saved properties
```

Add:

```text
favorite
```

relationship/data model.

---

# 34. Phase 8 — Saved Searches

Customer can save:

```text
Purpose
Property type
Location
Price range
Bedrooms
Bathrooms
Area
Amenities
```

Optional notifications can be added later.

---

# 35. Phase 8 — Customer Enquiries

Customer can submit:

```text
Name
Phone
Email
Property
Message
Preferred contact method
```

Create lead/enquiry record.

---

# 36. Phase 9 — CRM / Leads

Implement:

```text
Leads
Lead activities
Assignment
Status
Priority
Notes
Follow-up
```

Recommended lead stages:

```text
new
contacted
qualified
viewing
negotiation
converted
lost
```

---

# 37. Phase 9 — Lead Assignment

Implement:

```text
Automatic assignment where appropriate
Manual assignment
Reassignment
Assignment history
```

Keep the first version simple.

---

# 38. Phase 9 — Lead Activities

Support:

```text
Call
Email
WhatsApp
Note
Meeting
Viewing
Follow-up
Status change
```

---

# 39. Phase 10 — Viewings

Implement:

```text
Viewing request
Agent availability
Blocked time
Calendar
Confirmation
Reschedule
Cancellation
Completion
Status history
```

---

# 40. Phase 10 — Viewing Conflict Detection

Prevent:

```text
Agent double booking
Invalid time range
Past booking
Unavailable property
Blocked time conflict
```

Conflicts must be checked server-side.

---

# 41. Phase 10 — Viewing Flow

```text
Customer requests
 ↓
Validate property
 ↓
Validate agent
 ↓
Check availability
 ↓
Check conflicts
 ↓
Create viewing
 ↓
Notify agent
 ↓
Confirm
```

---

# 42. Phase 11 — Agent Portal

Implement:

```text
Dashboard
Properties
Leads
Calendar
Viewings
Tasks
Notifications
Profile
```

---

# 43. Phase 11 — Agent Dashboard

Show:

```text
Assigned properties
Active listings
New leads
Pending follow-ups
Upcoming viewings
Conversion metrics
```

Avoid advanced BI in the MVP.

---

# 44. Phase 11 — Agent Property Management

Agent can:

```text
Create
Edit
Upload media
Save draft
Submit for review
View status
```

Agent cannot publish unless explicitly authorized by business rules.

---

# 45. Phase 11 — Agent Lead Management

Agent can:

```text
View assigned leads
Change lead stage
Add activities
Schedule follow-up
Update notes
View associated property
```

Internal notes remain hidden from customers.

---

# 46. Phase 12 — Notifications

Implement notification framework:

```text
In-app
Email
WhatsApp
SMS
```

Do not implement every provider at once unless required.

Start with:

```text
In-app
Email
```

Then add WhatsApp.

---

# 47. Phase 12 — Notification Events

Important events:

```text
Lead created
Lead assigned
Viewing requested
Viewing confirmed
Viewing changed
Viewing cancelled
Property approved
Property published
Saved-search match
```

---

# 48. Phase 12 — Background Jobs

Move asynchronous work to jobs:

```text
Email
WhatsApp
Viewing reminders
Listing expiry
Featured expiry
Saved-search alerts
Sitemap updates
```

---

# 49. Phase 13 — Content

Implement:

```text
Pages
Blog posts
Categories
SEO fields
Navigation
Footer
```

---

# 50. Phase 13 — Location SEO

Create SEO-friendly pages for important locations:

```text
/location/muscat
/location/al-khuwair
/location/al-mouj
```

Use only verified business/location data.

---

# 51. Phase 13 — Property SEO

Each public property should have:

```text
Unique title
Description
Canonical URL
Open Graph
Structured data where appropriate
```

---

# 52. Phase 13 — Structured Data

Evaluate:

```text
RealEstateAgent
Residence / accommodation-related schema where appropriate
BreadcrumbList
Article
Organization
```

Only use schema types that accurately represent the content.

---

# 53. Phase 14 — Testing

Testing layers:

```text
Unit
Integration
E2E
Accessibility
Performance
Security
```

---

# 54. Critical Unit Tests

Test:

```text
Property status transitions
Price validation
Permission rules
Search parameter validation
Viewing conflict logic
Lead stage transitions
```

---

# 55. Critical Integration Tests

Test:

```text
Property creation
Property publication
Agent assignment
Lead creation
Lead assignment
Viewing creation
Viewing conflict
Favorites
Saved searches
```

---

# 56. Critical E2E Tests

Test complete journeys:

```text
Guest searches property
 ↓
Opens property
 ↓
Submits enquiry

Customer logs in
 ↓
Saves property
 ↓
Requests viewing

Agent logs in
 ↓
Handles lead
 ↓
Updates viewing

Admin logs in
 ↓
Approves property
 ↓
Publishes property
```

---

# 57. Phase 15 — Security

Review:

```text
RBAC
Payload access
Field-level access
API authorization
Rate limiting
File upload security
Private media
CSRF where applicable
Security headers
Secret management
Audit logs
```

---

# 58. Security Tests

Attempt:

```text
Customer reads another customer's data
Agent edits another agent's property
Agent publishes property without permission
Guest reads draft property
Guest reads private media
Unauthorized viewing modification
Unauthorized lead access
```

All must fail safely.

---

# 59. Phase 15 — Performance

Measure:

```text
LCP
INP
CLS
TTFB
Database query time
Search response time
Image performance
JavaScript bundle
```

---

# 60. Performance Priorities

Optimize in this order:

```text
1. Database queries
2. Images
3. Server rendering
4. Client JavaScript
5. Caching
6. Search
7. Map loading
```

Do not prematurely optimize minor code.

---

# 61. Phase 15 — Database Performance

Add indexes for frequently queried fields such as:

```text
status
availability
purpose
propertyType
location
project
developer
assignedAgent
price
createdAt
```

Exact composite indexes should be based on real query patterns.

---

# 62. Phase 15 — Search Performance

Test with progressively larger datasets:

```text
1,000 properties
10,000 properties
50,000 properties
```

Determine when external search infrastructure becomes justified.

---

# 63. Phase 16 — Staging

Deploy a staging environment.

Verify:

```text
Build
Database migration
Media
Authentication
Search
Maps
Email
WhatsApp sandbox
SEO
Arabic
RTL
Mobile
Desktop
```

---

# 64. Staging Acceptance

Business stakeholders should test:

```text
Property creation
Property approval
Property publication
Search
Enquiry
Viewing
Agent workflow
Customer portal
```

Record defects before production.

---

# 65. Phase 17 — Production Preparation

Before production:

```text
[ ] Production domain
[ ] HTTPS
[ ] Database
[ ] Database backup
[ ] Object storage
[ ] CDN
[ ] Email
[ ] WhatsApp
[ ] Map provider
[ ] Monitoring
[ ] Error tracking
[ ] Logging
[ ] Health checks
[ ] Environment secrets
[ ] Admin accounts
[ ] Rollback plan
```

---

# 66. Production Deployment

Recommended sequence:

```text
Backup
 ↓
Deploy compatible application
 ↓
Run database migration
 ↓
Verify health
 ↓
Verify Payload Admin
 ↓
Verify public website
 ↓
Verify search
 ↓
Verify authentication
 ↓
Verify enquiry
 ↓
Monitor
```

---

# 67. Rollback Strategy

Before each major deployment define:

```text
Application rollback
Database rollback strategy
Migration recovery
Media recovery
Configuration recovery
```

Never assume every database migration is automatically reversible.

---

# 68. Post-Launch Monitoring

Monitor:

```text
Application errors
Database errors
Search errors
API latency
Viewing failures
Email failures
WhatsApp failures
Storage errors
Traffic
Core Web Vitals
```

---

# 69. Phase 18 — Post-MVP

Only after the core system is stable, evaluate:

```text
Advanced analytics
Saved-search automation
AI property recommendations
Mortgage calculator
Property comparison
Advanced map tools
Virtual tours
Owner portal
Mobile app
External CRM integrations
Advanced reporting
```

---

# 70. Features Explicitly Out of Initial Scope

Do not build initially:

```text
Multi-agency tenancy
Agency subscription plans
Agency billing
Marketplace commissions
Multi-company account hierarchy
Complex property monetization
```

This is a:

```text
Single-company real estate portal
```

---

# 71. MVP Definition

The MVP is complete when a company can:

```text
Create property
 ↓
Assign agent
 ↓
Review property
 ↓
Publish property
 ↓
Display property publicly
 ↓
Customer searches
 ↓
Customer views property
 ↓
Customer submits enquiry
 ↓
Agent receives lead
 ↓
Customer requests viewing
 ↓
Agent manages viewing
```

---

# 72. MVP Acceptance Criteria

```text
[ ] Admin can manage properties
[ ] Agents can manage assigned properties
[ ] Public users can search
[ ] Public property pages work
[ ] Customers can register
[ ] Customers can save properties
[ ] Customers can submit enquiries
[ ] Agents can manage leads
[ ] Customers can request viewings
[ ] Agents can manage viewing availability
[ ] Admin can approve/publish
[ ] Arabic works
[ ] Mobile works
[ ] SEO works
[ ] Security tests pass
[ ] Critical E2E tests pass
```

---

# 73. Recommended Development Order

The exact implementation order should be:

```text
1. Environment
2. Payload configuration
3. Database
4. Master data
5. Users/RBAC
6. Properties
7. Property workflow
8. Media
9. Public property pages
10. Search
11. Maps
12. Customers
13. Favorites
14. Leads
15. Viewings
16. Agent portal
17. Notifications
18. Content/SEO
19. Testing
20. Security
21. Performance
22. Staging
23. Production
```

---

# 74. Development Milestones

## Milestone A — Foundation

```text
Next.js
Payload
PostgreSQL
PostGIS
Git
Docker
Environment
```

## Milestone B — Property Core

```text
Locations
Property types
Amenities
Features
Properties
Media
Agents
Workflow
```

## Milestone C — Public Portal

```text
Home
Search
Property details
Projects
Locations
```

## Milestone D — Customer

```text
Authentication
Favorites
Enquiries
Viewings
```

## Milestone E — Operations

```text
CRM
Agent portal
Admin operations
Notifications
```

## Milestone F — Production

```text
SEO
Testing
Security
Performance
Staging
Production
```

---

# 75. Definition of Ready for Development

The project is ready to start implementation when:

```text
[ ] Architecture documents approved
[ ] Database structure approved
[ ] Payload collections approved
[ ] Frontend architecture approved
[ ] Development environment defined
[ ] Coding standards defined
[ ] Business workflows defined
[ ] User roles defined
[ ] MVP scope defined
```

---

# 76. Definition of Production Ready

The application is production-ready when:

```text
[ ] MVP workflows pass
[ ] Security tests pass
[ ] E2E tests pass
[ ] Database backups work
[ ] Restore procedure tested
[ ] Monitoring configured
[ ] Error tracking configured
[ ] HTTPS configured
[ ] SEO verified
[ ] Arabic verified
[ ] Mobile verified
[ ] Performance acceptable
[ ] Staging acceptance completed
[ ] Rollback plan documented
```

---

# 77. First Coding Session

When actual coding begins, do not start with the homepage.

Start with:

```text
1. Create repository
2. Initialize Next.js + Payload
3. Configure PostgreSQL
4. Enable PostGIS
5. Configure environment
6. Configure Payload
7. Create Users
8. Create Media
9. Create PropertyTypes
10. Create Locations
11. Create Amenities
12. Create Features
13. Create Properties
14. Seed initial data
15. Test Admin workflow
```

Only after this foundation is stable should the public frontend be built.

---

# 78. Project Control Rule

Every future feature request should be checked against:

```text
MVP
Architecture
Database
Payload
Access control
API
Frontend
Testing
Security
SEO
Performance
```

If a requested feature affects architecture or database structure, update the relevant `.md` specification before implementation.

---

# 79. Final Roadmap

```text
DOCUMENTATION
      ↓
FOUNDATION
      ↓
PAYLOAD + DATABASE
      ↓
AUTH + RBAC
      ↓
PROPERTY MANAGEMENT
      ↓
PUBLIC WEBSITE
      ↓
SEARCH + MAP
      ↓
CUSTOMER PORTAL
      ↓
CRM
      ↓
VIEWINGS
      ↓
AGENT PORTAL
      ↓
NOTIFICATIONS
      ↓
SEO + CONTENT
      ↓
TESTING
      ↓
SECURITY
      ↓
PERFORMANCE
      ↓
STAGING
      ↓
PRODUCTION
```

---

# 80. Next Document

```text
20-api-specification.md
```

This should define the application's API contract:

```text
Authentication endpoints
Property endpoints
Search endpoints
Location endpoints
Project endpoints
Developer endpoints
Favorite endpoints
Saved-search endpoints
Lead/enquiry endpoints
Viewing endpoints
Agent endpoints
Notification endpoints
Admin workflow endpoints
Validation
Authorization
Pagination
Filtering
Sorting
Error codes
Request/response structures
```

---
