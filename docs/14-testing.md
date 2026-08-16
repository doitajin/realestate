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
