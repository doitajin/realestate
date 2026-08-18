# Super Admin Portal — Modules & Functionalities

**Project:** Single-Company Real Estate Listing Portal  
**Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL/PostGIS + Redis

## 1. Purpose

The Super Admin is the highest-privilege internal role.

The Super Admin controls:
- Users and roles
- Agents
- Customers
- Properties
- Projects
- Locations
- Leads and CRM
- Viewings
- CMS content
- Media
- SEO
- Notifications
- Integrations
- Analytics
- Audit logs
- Security
- System configuration
- Maintenance and platform health

Super Admin is separate from the normal Admin role.

---

## 2. Super Admin Modules

```text
Super Admin
│
├── 1. Dashboard
├── 2. User & Role Management
├── 3. Agent Management
├── 4. Customer Management
├── 5. Property Management
├── 6. Project Management
├── 7. Location Management
├── 8. Lead & CRM Management
├── 9. Viewing & Booking Management
├── 10. CMS & Content Management
├── 11. Media Management
├── 12. SEO Management
├── 13. Notification Management
├── 14. Communication Integrations
├── 15. Search Management
├── 16. Analytics & Reports
├── 17. Audit Logs
├── 18. Security & Access Control
├── 19. System Configuration
├── 20. Database & Maintenance
├── 21. Backup & Recovery
├── 22. Monitoring & Health
└── 23. Platform Settings
```

---

## 3. Super Admin Dashboard

Route:

```text
/admin
```

KPIs:

```text
Total Properties
Published Properties
Pending Approval
Sold
Rented
Reserved

Total Customers
Active Customers

Total Agents
Active Agents

New Leads
Open Leads
Qualified Leads
Converted Leads

Today's Viewings
Upcoming Viewings

Enquiries
Conversion Rate
```

Operational alerts:

```text
Overdue Leads
Overdue Follow-ups
Pending Properties
Failed Notifications
Failed Jobs
System Errors
Storage Warnings
Backup Status
```

---

## 4. User Management

Route:

```text
/admin/users
```

Super Admin can:

- Create users
- Edit users
- Suspend users
- Disable users
- Reactivate users
- Reset passwords
- Assign roles
- Change permissions
- View login activity
- Revoke sessions

Supported roles:

```text
Customer
Agent
Admin
Super Admin
```

---

## 5. Role & Permission Management

Route:

```text
/admin/roles
```

Manage:

```text
Roles
Permissions
Resource Access
Action Permissions
```

Example permissions:

```text
properties.read
properties.create
properties.update
properties.publish
properties.delete

leads.read
leads.assign
leads.update

viewings.read
viewings.create
viewings.update

users.read
users.create
users.update
users.delete

settings.manage
```

Use RBAC and enforce authorization server-side.

---

## 6. Agent Management

Route:

```text
/admin/agents
```

Capabilities:

- Create agents
- Edit agents
- Activate/deactivate agents
- Assign properties
- Assign leads
- View performance
- Configure availability
- View activity
- Reset access
- Change permissions

---

## 7. Agent Assignment

Super Admin can assign:

```text
Property → Agent
Lead → Agent
Viewing → Agent
```

Future automatic assignment can consider:

```text
Location
Property Type
Agent Workload
Availability
Language
```

---

## 8. Customer Management

Route:

```text
/admin/customers
```

Capabilities:

- Search customers
- View profiles
- View enquiries
- View viewings
- View favorites
- View saved searches
- Suspend customers
- Restore customers
- Delete/anonymize accounts according to policy

---

## 9. Property Management

Route:

```text
/admin/properties
```

Full capabilities:

```text
Create
Read
Update
Approve
Publish
Unpublish
Reserve
Mark Sold
Mark Rented
Archive
Restore
```

---

## 10. Property Approval

Workflow:

```text
Draft
 ↓
Pending Review
 ↓
Approved
 ↓
Published
```

Review:

```text
Property Information
Images
Location
Price
Amenities
SEO
Assigned Agent
```

---

## 11. Property Status

Supported statuses:

```text
Draft
Pending Review
Approved
Published
Reserved
Sold
Rented
Archived
```

---

## 12. Property Price History

Track:

```text
Previous Price
New Price
Changed By
Changed Date
Reason
```

Never silently overwrite important historical pricing information.

---

## 13. Project Management

Route:

```text
/admin/projects
```

Manage:

```text
Projects
Descriptions
Media
Locations
Project Status
Project Properties
SEO
```

---

## 14. Location Management

Route:

```text
/admin/locations
```

Manage:

```text
Governorates
Wilayats
Cities
Areas
Neighborhoods
Landmarks
```

Recommended hierarchy:

```text
Governorate
 ↓
Wilayat
 ↓
City
 ↓
Area
 ↓
Neighborhood
```

---

## 15. Amenities & Features

Manage:

```text
Amenities
Property Features
Categories
Icons
Arabic Labels
English Labels
Sort Order
Active/Inactive
```

---

## 16. Lead & CRM Management

Route:

```text
/admin/leads
```

Super Admin can:

```text
Create
Read
Update
Assign
Reassign
Change Status
Change Priority
Add Notes
Add Activities
Create Follow-ups
Close
Reopen
Convert
Mark Lost
```

Super Admin has access to all company leads.

---

## 17. Lead Assignment

Capabilities:

```text
Assign Lead
Reassign Lead
Bulk Assign
View Assignment History
```

Example:

```text
Lead
 ↓
Agent A
 ↓
Agent B
```

Assignment history must be retained.

---

## 18. CRM Pipeline

Configure:

```text
Lead Statuses
Lead Priorities
Lead Sources
Lost Reasons
Conversion Rules
```

Keep status transitions controlled so reporting remains consistent.

---

## 19. Viewing Management

Route:

```text
/admin/viewings
```

View:

```text
Upcoming
Pending
Confirmed
Cancelled
Completed
No-show
```

Capabilities:

- Reschedule
- Cancel
- Reassign agent
- Change status
- View customer
- View property
- View agent
- Add internal notes

---

## 20. Company Viewing Calendar

Route:

```text
/admin/calendar
```

Views:

```text
Day
Week
Month
Agent
Property
```

Filters:

```text
Agent
Location
Property
Status
Date
```

---

## 21. Viewing Conflict Management

Identify:

```text
Double Booking
Agent Conflict
Blocked Availability
Unavailable Property
```

The backend booking service must enforce concurrency and prevent invalid bookings.

---

## 22. CMS Management

Payload CMS manages:

```text
Pages
Navigation
Footer
Homepage
Content Blocks
Projects
Locations
SEO Content
Media
```

The custom Next.js admin dashboard handles operational workflows.

---

## 23. Page Builder

Supported blocks:

```text
Hero
Property Grid
Search
Project Grid
Location Grid
CTA
Rich Text
Gallery
FAQ
Testimonials
Contact
```

---

## 24. Homepage Management

Configure:

```text
Hero
Property Search
Featured Properties
Latest Properties
Featured Projects
Locations
CTA
Content Sections
```

---

## 25. Navigation Management

Manage:

```text
Header
Main Navigation
Footer Navigation
Mobile Navigation
CTA Links
Language Switcher
```

---

## 26. Media Management

Route:

```text
/admin/media
```

Manage:

```text
Property Images
Project Images
Page Images
Floor Plans
Brochures
Documents
```

Actions:

```text
Upload
Replace
Delete
Search
Filter
View Relationships
```

---

## 27. Media Security

Configure:

```text
Allowed File Types
Maximum File Size
Image Dimensions
Storage Provider
Access Rules
```

---

## 28. SEO Management

Route:

```text
/admin/seo
```

Global settings:

```text
Global Title
Global Description
Default OG Image
Robots
Sitemap Settings
Canonical Rules
```

Entity-level SEO:

```text
Properties
Projects
Locations
Pages
```

---

## 29. SEO Controls

Manage:

```text
Index
Noindex
Canonical
Redirects
```

Changes affecting the entire website should require strong confirmation and auditing.

---

## 30. Notification Management

Route:

```text
/admin/notifications
```

Monitor:

```text
Queued
Processing
Sent
Delivered
Failed
Retrying
```

---

## 31. Notification Templates

Templates:

```text
Lead Created
Lead Assigned
Viewing Requested
Viewing Confirmed
Viewing Cancelled
Viewing Reminder
Property Alert
Password Reset
Email Verification
```

Languages:

```text
English
Arabic
```

---

## 32. Communication Integrations

Configure:

```text
Email
WhatsApp
SMS
```

Provider credentials must be securely stored and never exposed in the UI.

---

## 33. Communication Logs

Track:

```text
Message ID
Recipient
Channel
Template
Status
Provider
Sent Time
Delivery Time
Failure Reason
```

Never expose provider secrets.

---

## 34. Search Management

Manage:

```text
Property Types
Search Filters
Amenities
Features
Location Hierarchy
Search Configuration
```

---

## 35. Search Health

Monitor:

```text
Search Latency
Zero-Result Searches
Popular Searches
Failed Searches
```

Future:

```text
Search Analytics
```

---

## 36. Analytics & Reports

Route:

```text
/admin/reports
```

### Property Metrics

```text
Total
Published
Sold
Rented
Reserved
Archived
```

### Lead Metrics

```text
New
Contacted
Qualified
Viewing
Converted
Lost
```

### Viewing Metrics

```text
Scheduled
Completed
Cancelled
No-show
```

---

## 37. Agent Performance

Metrics:

```text
Leads
Response Time
Contact Rate
Qualified Leads
Viewings
Conversions
```

Performance reporting must account for data quality and business rules.

---

## 38. Conversion Funnel

```text
Property Views
 ↓
Enquiries
 ↓
Leads
 ↓
Contacted
 ↓
Qualified
 ↓
Viewings
 ↓
Conversions
```

---

## 39. Audit Logs

Route:

```text
/admin/audit-logs
```

Track:

```text
User Created
User Suspended
Role Changed
Property Published
Property Archived
Price Changed
Lead Assigned
Lead Status Changed
Viewing Cancelled
Settings Changed
```

---

## 40. Audit Log Fields

```text
User
Action
Resource
Resource ID
Old Value
New Value
IP
User Agent
Timestamp
```

Sensitive values must be redacted.

---

## 41. Audit Log Security

Audit records should be:

```text
Immutable
Protected
Access Controlled
Retained According to Policy
```

Super Admin should not casually delete audit history.

---

## 42. Security Center

Route:

```text
/admin/security
```

Display:

```text
Active Sessions
Recent Logins
Failed Login Attempts
Suspended Accounts
Admin Sessions
Security Events
```

---

## 43. Session Management

Super Admin can:

```text
View Active Sessions
Revoke User Sessions
Revoke All Sessions
```

Especially after:

```text
Account Compromise
Role Change
Password Reset
Suspension
```

---

## 44. MFA Management

Capabilities:

```text
Require MFA for Admins
Require MFA for Super Admins
Reset MFA
View MFA Status
```

Recommended:

```text
MFA mandatory for Super Admin
```

---

## 45. System Settings

Route:

```text
/admin/settings
```

Manage:

```text
Company Information
Contact Information
Currency
Timezone
Languages
Property Defaults
Lead Settings
Viewing Settings
Notification Defaults
```

---

## 46. Viewing Settings

Configure:

```text
Minimum Booking Notice
Maximum Booking Window
Slot Duration
Buffer Duration
Working Days
Holiday Calendar
Cancellation Policy
Rescheduling Policy
```

---

## 47. Lead Settings

Configure:

```text
Lead Statuses
Priorities
Sources
Assignment Rules
Follow-up Defaults
```

---

## 48. Property Settings

Configure:

```text
Property Types
Purpose
Statuses
Amenities
Features
Required Fields
Publishing Requirements
```

---

## 49. Localization Settings

Manage:

```text
Enabled Languages
Default Language
Fallback Language
```

Initial languages:

```text
English
Arabic
```

---

## 50. Integration Settings

Manage:

```text
Email
WhatsApp
SMS
Maps
Analytics
Storage
CDN
```

Secrets must never be displayed in plaintext.

---

## 51. Background Jobs

Monitor:

```text
Queued
Running
Completed
Failed
Retrying
```

Typical jobs:

```text
Notifications
Property Alerts
Image Processing
Search Indexing
Scheduled Reminders
```

---

## 52. Failed Jobs

Display:

```text
Job ID
Type
Created
Attempts
Error
Last Retry
```

Actions:

```text
Retry
Cancel
Inspect
```

Sensitive job payloads must not be exposed.

---

## 53. Cache Management

Controlled operations:

```text
Clear Property Cache
Clear Page Cache
Revalidate Property
Revalidate Sitemap
```

Avoid an unrestricted global "Clear Everything" operation.

---

## 54. Search Reindexing

Allow:

```text
Reindex Properties
Reindex Locations
Rebuild Search Data
```

These operations should execute as background jobs.

---

## 55. Database & Maintenance

Do not provide direct production SQL access through the web UI.

Provide controlled maintenance operations:

```text
Data Integrity Check
Orphan Detection
Search Consistency Check
Media Consistency Check
```

---

## 56. Backup & Recovery

Display:

```text
Last Database Backup
Last Media Backup
Backup Status
Backup Size
Retention
```

Restore should follow an operational recovery procedure and additional authorization.

---

## 57. System Health

Route:

```text
/admin/system-health
```

Monitor:

```text
Application
Database
Redis
Object Storage
Queue
Email
WhatsApp
SMS
Search
```

Health states:

```text
Healthy
Warning
Critical
Unknown
```

---

## 58. Storage Monitoring

Display:

```text
Total Storage
Media Storage
Database Size
Backup Size
Growth Rate
```

Provide threshold alerts.

---

## 59. Platform Configuration

Global settings:

```text
Site Name
Company Name
Logo
Favicon
Default Currency
Timezone
Languages
Contact Details
Social Links
```

---

## 60. Redirect Management

Manage:

```text
301 Redirects
Old Property URLs
Changed Slugs
Deleted Property URLs
```

This is important for SEO.

---

## 61. Feature Flags

Optional feature flags:

```text
Property Comparison
Recommendations
Chat
New Search UI
```

Each flag should support:

```text
Feature
Enabled
Environment
Rollout
```

---

## 62. Maintenance Mode

Super Admin can enable:

```text
Maintenance Mode
```

Configuration:

```text
Message
Expected Return Time
Allowed Admin Access
```

---

## 63. Admin Activity

Display:

```text
Recent Admin Actions
Recent Property Changes
Recent User Changes
Recent Security Events
```

---

## 64. Data Export

Authorized exports:

```text
Properties
Leads
Customers
Viewings
Reports
```

Exports must be:

```text
Audited
Permission Controlled
Rate Limited
```

---

## 65. Data Import

Optional imports:

```text
Properties
Locations
Amenities
Customers
```

Use:

```text
CSV Validation
Preview
Error Report
Import Confirmation
```

Never blindly import production data.

---

## 66. Bulk Operations

Controlled bulk actions:

```text
Publish
Archive
Assign Agent
Change Status
Update Location
Update Category
```

Destructive actions require:

```text
Confirmation
Audit Log
```

---

## 67. Super Admin Notifications

System alerts:

```text
System Failure
Backup Failure
Notification Provider Failure
High Error Rate
Storage Threshold
Failed Jobs
Security Events
```

---

## 68. Super Admin Security

Require:

```text
Strong Password
MFA
Secure Session
Shorter Idle Timeout
Audit Logging
Security Monitoring
```

Recommended:

```text
MFA mandatory for Super Admin
```

---

## 69. Super Admin Data Access

Super Admin can access, subject to company policy:

```text
All Properties
All Projects
All Leads
All Customers
All Agents
All Viewings
All CMS Content
All Reports
All Settings
```

---

## 70. Safeguards

Even Super Admin actions should have safeguards.

Examples:

```text
Delete All Properties
Delete User
Change Role
Disable Website
Change Production Integration
Clear Cache
Bulk Publish
```

Require:

```text
Confirmation
Reason where appropriate
Audit Log
```

---

## 71. Super Admin vs Admin

| Function | Admin | Super Admin |
|---|---:|---:|
| Dashboard | Yes | Yes |
| Properties | Yes | Yes |
| Leads | Yes | Yes |
| Customers | Yes | Yes |
| Agents | Yes | Yes |
| CMS | Yes | Yes |
| Reports | Yes | Yes |
| User Management | Limited | Full |
| Role Management | No/Limited | Full |
| System Settings | Limited | Full |
| Integrations | No/Limited | Full |
| Security | Limited | Full |
| Audit Logs | Read | Full |
| Backups | View | Manage |
| Maintenance | Limited | Full |
| Feature Flags | No | Yes |
| Production Configuration | No | Yes |

---

## 72. Super Admin API

Recommended internal boundaries:

```text
/admin/dashboard
/admin/users
/admin/roles
/admin/agents
/admin/customers
/admin/properties
/admin/projects
/admin/locations
/admin/leads
/admin/viewings
/admin/notifications
/admin/reports
/admin/audit-logs
/admin/security
/admin/settings
/admin/jobs
/admin/health
/admin/backups
```

---

## 73. Super Admin Data Relationships

```text
Super Admin
    │
    ├── Users
    ├── Roles
    ├── Permissions
    ├── Properties
    ├── Projects
    ├── Locations
    ├── Leads
    ├── Customers
    ├── Viewings
    ├── Notifications
    ├── CMS Content
    ├── Audit Logs
    ├── Jobs
    └── System Configuration
```

---

## 74. Super Admin MVP

Implement first:

```text
1. Dashboard
2. User Management
3. Agent Management
4. Customer Management
5. Property Management
6. Property Approval
7. Project Management
8. Location Management
9. Lead Management
10. Lead Assignment
11. Viewing Management
12. CMS Management
13. Media Management
14. Notifications
15. Basic Reports
16. Audit Logs
17. Security
18. System Settings
```

---

## 75. Super Admin Phase 2

```text
Advanced Analytics
Advanced Search Management
Feature Flags
Data Import/Export
Advanced Integrations
Job Management
System Health
Backup Dashboard
Advanced Automation
Commission Management
```

---

## 76. Definition of Done

```text
[ ] Dashboard
[ ] User Management
[ ] Role Management
[ ] Agent Management
[ ] Customer Management
[ ] Property Management
[ ] Property Approval
[ ] Project Management
[ ] Location Management
[ ] Lead Management
[ ] Lead Assignment
[ ] Viewing Management
[ ] CMS
[ ] Media
[ ] Notifications
[ ] Reports
[ ] Audit Logs
[ ] Security
[ ] System Settings
[ ] RBAC
[ ] MFA
[ ] Session Management
[ ] Arabic/English
[ ] Responsive Admin UI
[ ] Automated Tests
[ ] E2E Tests
```

---

## 77. Architectural Principle

The Super Admin is the platform control layer, but it should not become one giant monolithic screen.

Separate the interface into:

```text
Operational Management
    ↓
Properties
Leads
Customers
Viewings

Content Management
    ↓
Payload CMS

Platform Management
    ↓
Users
Roles
Security
Settings
Integrations
System Health
```

The Super Admin has authority over all three areas.

Complex business logic should remain in application services:

```text
LeadService
ViewingService
NotificationService
SearchService
PropertyService
UserService
```

Payload should remain the CMS/data administration layer, while Next.js provides the custom operational dashboard.

---

## 78. Recommended Implementation Order

```text
1. Authentication
2. User & Role Management
3. Super Admin Dashboard
4. Agent Management
5. Customer Management
6. Property Management
7. Property Approval
8. Project Management
9. Location Management
10. Lead Management
11. Lead Assignment
12. Viewing Management
13. CMS Integration
14. Media Management
15. Notifications
16. Reports
17. Audit Logs
18. Security
19. System Settings
20. Health & Maintenance
21. Arabic/RTL
22. Accessibility
23. Automated Testing
24. E2E Testing
```


---

## 79. Dynamic Role Management & RBAC

The Super Admin must be able to **create, edit, activate, deactivate and manage custom roles**.

Roles must not be limited to hard-coded roles such as Admin, Manager and Agent.

Recommended architecture:

```text
Super Admin
    │
    ├── Creates Roles
    │      ├── Admin
    │      ├── Manager
    │      ├── Senior Agent
    │      ├── Agent
    │      ├── Marketing Manager
    │      ├── Content Manager
    │      └── Custom Roles
    │
    └── Assigns Roles → Users
```

### 79.1 Role Management Routes

```text
/admin/roles
/admin/roles/create
/admin/roles/[id]
```

Super Admin actions:

```text
Create Role
View Role
Edit Role
Duplicate Role
Activate Role
Deactivate Role
Delete Role
Assign Role
Remove Role
```

A role cannot be deleted while it is assigned to users unless the system first requires reassignment.

---

## 80. Role Builder

When creating a role, Super Admin can define:

```text
Role Name
Role Key
Description
Status
Permissions
Access Scope
```

Example:

```text
Role Name:
Property Manager

Role Key:
property_manager

Description:
Manages property inventory, approvals and assigned operational workflows.

Status:
Active
```

`Role Key` must be unique and stable. It should not change casually after the role is in use.

---

## 81. Permission-Based Access Control

Permissions must be granular.

Example:

```text
Properties
├── View
├── Create
├── Edit
├── Delete
├── Approve
├── Publish
├── Unpublish
├── Archive
└── Restore

Leads
├── View
├── Create
├── Edit
├── Delete
├── Assign
├── Reassign
├── Export
└── Convert

Customers
├── View
├── Create
├── Edit
├── Delete
└── Export

Viewings
├── View
├── Create
├── Edit
├── Cancel
├── Reschedule
└── Complete

Projects
├── View
├── Create
├── Edit
├── Delete
└── Publish

CMS
├── View
├── Create
├── Edit
├── Publish
└── Delete

Media
├── View
├── Upload
├── Edit
├── Delete
└── Download

Reports
├── View
└── Export

Users
├── View
├── Create
├── Edit
├── Suspend
├── Disable
└── Delete

Roles
├── View
├── Create
├── Edit
├── Assign
└── Delete

Settings
├── View
└── Manage
```

---

## 82. Role Scope

Permissions alone are not sufficient.

Each permission should optionally have a scope:

```text
All
Own
Assigned
Team
Department
```

Example:

```text
leads.view = true
scope = assigned
```

means the user can only view leads assigned to them.

### Scope Examples

| Role | Lead Access |
|---|---|
| Agent | Assigned leads |
| Senior Agent | Team leads |
| Manager | Department/team leads |
| Admin | All company leads |
| Super Admin | All leads + configuration |

---

## 83. User → Role → Permission → Scope

The authorization model should follow:

```text
User
  ↓
Role
  ↓
Permissions
  ↓
Scope
```

Example:

```text
Ahmed
  ↓
Property Manager
  ↓
properties.view
properties.edit
properties.approve
leads.view
leads.assign
viewings.manage
  ↓
Team Scope
```

The authorization service evaluates the complete chain before allowing an operation.

---

## 84. Multiple Roles Per User

The architecture should support multiple roles if the business requires it.

Example:

```text
User
 ├── Property Manager
 └── Sales Manager
```

The effective permissions are calculated from the assigned roles according to a deterministic rule.

Recommended initial rule:

```text
Effective Permissions =
Union of permissions from active assigned roles
```

Explicit deny rules should only be introduced if there is a clear business requirement because deny precedence increases RBAC complexity.

---

## 85. Protected Super Admin Role

The `super_admin` role must be a protected system role.

Recommended:

```text
super_admin
```

Rules:

```text
Cannot be deleted
Cannot be renamed
Cannot be deactivated through normal UI
Cannot be accidentally stripped of required permissions
```

A Super Admin should not be able to accidentally remove their own Super Admin access.

Highly sensitive changes should require additional confirmation.

---

## 86. Built-In Role Templates

The system should provide initial role templates:

```text
SUPER_ADMIN
ADMIN
MANAGER
SENIOR_AGENT
AGENT
CONTENT_MANAGER
MARKETING_MANAGER
```

These are starting templates, not permanent limitations.

Super Admin can create additional roles such as:

```text
Leasing Manager
Sales Manager
Property Coordinator
CRM Executive
SEO Manager
Media Manager
Finance Manager
Viewing Coordinator
```

---

## 87. Role Templates vs Custom Roles

Separate:

```text
System Role
Role Template
Custom Role
```

Example:

```text
System:
SUPER_ADMIN

Template:
AGENT

Custom:
Muscat Sales Manager
```

A custom role should store its own permission configuration so later changes to a template do not unexpectedly alter production permissions.

---

## 88. Role Assignment

Super Admin can assign roles from the user management screen.

Example:

```text
User:
Ahmed

Roles:
Sales Manager
Senior Agent
```

Actions:

```text
Assign Role
Remove Role
Change Role
View Effective Permissions
```

Display the resulting effective access before saving when practical.

---

## 89. Permission Matrix

Provide a matrix UI:

```text
                    View  Create  Edit  Delete  Publish
Properties           ✓      ✓      ✓      -       ✓
Projects             ✓      ✓      ✓      -       ✓
Leads                ✓      ✓      ✓      -       -
Customers            ✓      ✓      ✓      -       -
Viewings             ✓      ✓      ✓      -       -
CMS                  ✓      ✓      ✓      -       ✓
Media                ✓      ✓      ✓      ✓       -
Reports              ✓      -      -      -       -
Users                ✓      ✓      ✓      -       -
Roles                ✓      ✓      ✓      ✓       -
```

The exact permission matrix should be generated from the application's permission registry rather than hard-coded separately in the UI.

---

## 90. Permission Registry

Define permissions centrally in code.

Example:

```text
properties.view
properties.create
properties.update
properties.delete
properties.approve
properties.publish
properties.archive

leads.view
leads.create
leads.update
leads.delete
leads.assign
leads.reassign

customers.view
customers.create
customers.update
customers.delete

viewings.view
viewings.create
viewings.update
viewings.cancel
viewings.complete

users.view
users.create
users.update
users.suspend

roles.view
roles.create
roles.update
roles.assign
roles.delete
```

The UI should read from this registry to avoid inconsistent permission definitions.

---

## 91. Server-Side Authorization

RBAC must always be enforced server-side.

Never rely only on:

```text
Hidden buttons
Frontend routes
React state
Client-side permission checks
```

The server must validate:

```text
Authenticated User
Role
Permission
Scope
Resource Ownership
Resource State
```

Example:

```text
Can Ahmed edit Property #123?

Authenticated?
        ↓
Active account?
        ↓
Has properties.update?
        ↓
Does scope allow Property #123?
        ↓
Is property editable?
        ↓
ALLOW / DENY
```

---

## 92. Authorization Service

Create a centralized authorization service.

Example conceptual API:

```text
authorization.can(
    user,
    "properties.update",
    property
)
```

or:

```text
authorization.require(
    user,
    "leads.assign",
    lead
)
```

All sensitive application services should use the same authorization mechanism.

---

## 93. Role Change Audit

Every role/permission change must be audited.

Track:

```text
Changed By
Target User
Previous Role
New Role
Previous Permissions
New Permissions
Reason
Timestamp
IP
User Agent
```

Examples:

```text
Agent → Manager
Manager → Admin
Role permission added
Role permission removed
User removed from role
```

---

## 94. Permission Change Confirmation

High-risk permissions should require explicit confirmation.

Examples:

```text
users.delete
roles.delete
settings.manage
properties.delete
leads.delete
customers.delete
```

For extremely sensitive operations, require:

```text
Password Re-authentication
MFA Confirmation
Reason
```

where appropriate.

---

## 95. Role Deactivation

When a role is deactivated:

```text
Role Status = Inactive
```

New users cannot receive the role.

Existing users should be handled according to the selected business rule.

Recommended:

```text
Existing assignments remain recorded
Effective access is disabled
Super Admin is prompted to reassign affected users
```

Do not silently change users into another role.

---

## 96. Role Deletion

A role can only be deleted if:

```text
Role is not protected
AND
Role has no active assignments
```

If users are assigned to the role:

```text
Delete
 ↓
Show Assigned Users
 ↓
Require Reassignment
 ↓
Delete Role
```

---

## 97. Effective Permissions Preview

When editing a user, Super Admin should be able to see:

```text
User
 ↓
Assigned Roles
 ↓
Effective Permissions
 ↓
Scopes
```

Example:

```text
Ahmed

Roles:
Sales Manager
Senior Agent

Effective Permissions:
leads.view
leads.create
leads.update
leads.assign
viewings.view
viewings.create
properties.view
properties.update

Scope:
Team
```

This helps prevent accidental over-permissioning.

---

## 98. Role Search & Filtering

Role management should support:

```text
Search by Name
Search by Key
Filter Active/Inactive
Filter System/Custom
Filter by Permission
```

---

## 99. Role Usage

Display:

```text
Role Name
Status
System/Custom
Assigned Users
Created By
Updated By
Updated Date
```

This helps Super Admin understand whether a role is safe to modify or remove.

---

## 100. Recommended RBAC Database Model

Conceptually:

```text
users
  │
  └── user_roles
          │
          └── roles
                │
                └── role_permissions
                        │
                        └── permissions
```

Optional scope configuration:

```text
user_roles
    └── scope_type
```

or:

```text
role_permissions
    └── scope_type
```

The exact implementation should follow the final Payload/PostgreSQL schema.

---

## 101. RBAC Security Rules

```text
[ ] Super Admin role protected
[ ] Permissions centrally defined
[ ] Authorization enforced server-side
[ ] Scope enforced server-side
[ ] Role changes audited
[ ] Permission changes audited
[ ] Sensitive changes require confirmation
[ ] Role deletion checks assignments
[ ] Deactivated roles do not grant access
[ ] Users cannot self-elevate privileges
[ ] Client cannot submit arbitrary role IDs to bypass authorization
[ ] API endpoints enforce RBAC
[ ] Payload access controls enforce RBAC
[ ] Admin UI follows same authorization rules
```

---

## 102. Recommended RBAC Implementation Order

```text
1. Define permission registry
2. Define system roles
3. Define role database model
4. Define role-permission model
5. Define user-role assignments
6. Implement scope rules
7. Implement authorization service
8. Protect API routes
9. Protect Payload collections
10. Build role management UI
11. Build permission matrix
12. Build role assignment UI
13. Add effective permission preview
14. Add audit logging
15. Add security tests
16. Add E2E RBAC tests
```

---

## 103. Final RBAC Architecture

```text
                    Super Admin
                         │
                         ▼
                  Role Management
                         │
              ┌──────────┴──────────┐
              ▼                     ▼
          Roles                 Permissions
              │                     │
              └──────────┬──────────┘
                         ▼
                    User Assignment
                         │
                         ▼
                    Authorization
                         │
              ┌──────────┼──────────┐
              ▼          ▼          ▼
           Payload     API       Next.js
             CMS      Services      UI
                         │
                         ▼
                       Scope
                         │
              ┌──────────┼──────────┐
              ▼          ▼          ▼
             Own      Assigned     Team/All
```

The final system should therefore support **dynamic RBAC** rather than a simple hard-coded `if role === "admin"` architecture.
