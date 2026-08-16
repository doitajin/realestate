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
