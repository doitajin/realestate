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
