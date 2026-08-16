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
