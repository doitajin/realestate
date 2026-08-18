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
