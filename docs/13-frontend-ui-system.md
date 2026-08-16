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
