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
