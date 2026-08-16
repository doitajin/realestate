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
