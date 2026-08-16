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
