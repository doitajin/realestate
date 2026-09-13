# Real Estate Listing Portal — Authentication & RBAC Specification

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 36 — Authentication & RBAC Specification  
**Version:** 1.0

---

## 1. Purpose

This document defines authentication, authorization, roles, permissions, account security, sessions, and access-control rules.

The system has one company and does not require multi-agency permissions.

Primary user types:

```text
Customer
Agent
Admin
Super Admin
```

Optional future role:

```text
Content Manager
```

Only add additional roles when there is a real operational requirement.

---

# 2. Authentication Architecture

```text
Next.js
   │
   ▼
Authentication Layer
   │
   ▼
Payload CMS Auth
   │
   ▼
User Account
   │
   ├── Role
   ├── Permissions
   └── Session
```

Payload CMS should remain the authoritative identity system unless a separate identity provider is introduced.

---

# 3. User Collection

Use Payload's authenticated:

```text
users
```

collection.

Core fields:

```text
name
email
password
phone
role
status
preferredLanguage
timezone
avatar
lastLoginAt
createdAt
updatedAt
```

---

# 4. User Roles

## Customer

Can:

```text
Manage own profile
View own enquiries
View own viewings
Manage favorites
Manage saved searches
```

Cannot:

```text
Access CRM
Manage properties
Manage agents
Access admin
```

---

# 5. Agent

Can:

```text
Manage assigned properties
Manage assigned leads
Manage assigned viewings
Manage own availability
Add CRM activities
Add internal notes where permitted
```

Cannot:

```text
Manage users
Change system configuration
Manage all company data
Change role permissions
```

---

# 6. Admin

Can:

```text
Manage properties
Manage leads
Manage customers
Manage agents
Manage viewings
Manage content
Approve properties
Publish properties
View reports
```

Cannot necessarily:

```text
Modify system-level security settings
```

unless explicitly granted.

---

# 7. Super Admin

Full system administration:

```text
Users
Roles
Permissions
System settings
Integrations
Audit logs
Data management
```

---

# 8. Optional Content Manager

Future role:

```text
Content Manager
```

Could manage:

```text
Pages
Blog
Locations
Projects
SEO
Media
```

without accessing sensitive CRM data.

---

# 9. Account Status

Recommended:

```text
active
pending
suspended
disabled
```

---

# 10. Pending

Used when:

```text
Email verification required
Admin approval required
```

---

# 11. Suspended

User cannot log in.

Existing sessions should be invalidated.

---

# 12. Disabled

Account is permanently/internally disabled.

Do not delete historical CRM references simply because the account is disabled.

---

# 13. Role Assignment

Every user should have one primary role for MVP:

```text
customer
agent
admin
super_admin
```

Future multi-role support can be introduced if required.

---

# 14. Role vs Permission

Role:

```text
Agent
```

Permission:

```text
properties.update.assigned
```

Use permissions to implement detailed authorization rather than hard-coding role names throughout the application.

---

# 15. Permission Naming

Recommended:

```text
resource.action.scope
```

Examples:

```text
properties.read.public
properties.read.assigned
properties.read.all
properties.create
properties.update.assigned
properties.update.all
properties.publish
```

---

# 16. Property Permissions

Examples:

```text
properties.create
properties.read.public
properties.read.assigned
properties.read.all
properties.update.assigned
properties.update.all
properties.delete
properties.archive
properties.approve
properties.publish
```

---

# 17. Lead Permissions

```text
leads.create
leads.read.assigned
leads.read.all
leads.update.assigned
leads.update.all
leads.assign
leads.convert
leads.export
```

---

# 18. Customer Permissions

```text
customers.read.own
customers.read.assigned
customers.read.all
customers.update.own
customers.update.all
customers.export
```

---

# 19. Viewing Permissions

```text
viewings.create.own
viewings.read.own
viewings.read.assigned
viewings.read.all
viewings.update.assigned
viewings.update.all
viewings.cancel
viewings.reschedule
viewings.complete
```

---

# 20. Agent Availability Permissions

```text
availability.read.own
availability.update.own
availability.read.all
availability.update.all
```

---

# 21. CMS Permissions

```text
content.read
content.create
content.update
content.publish
content.delete
```

---

# 22. Media Permissions

```text
media.upload
media.read
media.update
media.delete
```

---

# 23. User Permissions

```text
users.read
users.create
users.update
users.suspend
users.disable
users.reset_password
users.assign_role
```

Only Super Admin should normally have:

```text
users.assign_role
```

---

# 24. System Permissions

```text
settings.read
settings.update
integrations.manage
audit.read
```

Recommended:

```text
Super Admin only
```

for sensitive system configuration.

---

# 25. Permission Matrix

| Capability | Customer | Agent | Admin | Super Admin |
|---|---:|---:|---:|---:|
| Public properties | Yes | Yes | Yes | Yes |
| Own profile | Yes | Yes | Yes | Yes |
| Own favorites | Yes | No/Optional | No | No |
| Own saved searches | Yes | No/Optional | No | No |
| Assigned properties | No | Yes | Yes | Yes |
| All properties | No | No | Yes | Yes |
| Create property | No | Yes | Yes | Yes |
| Approve property | No | No | Yes | Yes |
| Publish property | No | Optional | Yes | Yes |
| Own leads | No | Yes | Yes | Yes |
| All leads | No | No | Yes | Yes |
| Assign leads | No | No | Yes | Yes |
| Own viewings | Yes | Yes | Yes | Yes |
| All viewings | No | No | Yes | Yes |
| Manage availability | No | Own | All | All |
| Manage users | No | No | Limited | Yes |
| Assign roles | No | No | No | Yes |
| System settings | No | No | Limited | Yes |
| Audit logs | No | Limited | Yes | Yes |

The exact matrix must be implemented as explicit authorization rules.

---

# 26. Customer Registration

Recommended:

```text
Email
Password
Name
Phone
```

Optional:

```text
Preferred language
```

---

# 27. Customer Registration Flow

```text
Register
 ↓
Validate
 ↓
Create user
 ↓
Email verification
 ↓
Activate
 ↓
Login
```

---

# 28. Agent Creation

Agents should normally be created by:

```text
Admin
Super Admin
```

Do not allow public registration as an agent.

---

# 29. Agent Onboarding

Flow:

```text
Admin creates account
 ↓
Agent receives invitation
 ↓
Set password
 ↓
Verify account
 ↓
Active
```

---

# 30. Admin Creation

Only:

```text
Super Admin
```

should create/assign high-level administrative accounts.

---

# 31. Password Policy

Minimum requirements should be defined centrally.

Recommended:

```text
At least 12 characters
```

Encourage:

```text
Long passphrases
```

Do not impose unnecessarily complex composition rules if they encourage password reuse.

---

# 32. Password Storage

Never store plaintext passwords.

Payload/authentication system should use secure password hashing.

Do not implement custom password hashing unless there is a specific requirement.

---

# 33. Password Reset

Flow:

```text
Forgot password
 ↓
Enter email
 ↓
Send reset link
 ↓
Token validation
 ↓
Set new password
 ↓
Invalidate old sessions where appropriate
```

---

# 34. Password Reset Token

Requirements:

```text
Single-use
Short-lived
Cryptographically secure
```

Never place passwords in URLs.

---

# 35. Email Verification

Recommended for customers.

Flow:

```text
Register
 ↓
Verification email
 ↓
Click link
 ↓
Verify
 ↓
Activate
```

---

# 36. Agent Email Verification

Required before:

```text
Agent becomes active
```

unless the company uses an internal provisioning process with verified corporate accounts.

---

# 37. Login

Login should support:

```text
Email + password
```

Future:

```text
Phone OTP
Social login
SSO
```

Only add when required.

---

# 38. Login Protection

Protect against:

```text
Brute force
Credential stuffing
Automated login attempts
```

Use:

```text
Rate limiting
Progressive delays
Account protection
```

Avoid revealing whether an email exists during password reset/login error messages.

---

# 39. Login Error

Use generic:

```text
Invalid email or password.
```

Do not reveal:

```text
User does not exist.
```

---

# 40. Session Management

Use secure authentication sessions/cookies.

Cookie requirements:

```text
HttpOnly
Secure
SameSite
```

as appropriate to deployment architecture.

---

# 41. Session Expiry

Define:

```text
Session lifetime
Idle timeout
Remember-me behavior
```

Recommended values should be configured based on risk.

---

# 42. Session Revocation

Sessions should be revocable when:

```text
Password reset
Account suspension
Account disablement
Security event
Logout all devices
```

---

# 43. Logout

Logout should:

```text
Invalidate session
Clear client authentication state
```

---

# 44. Logout All Devices

Useful for:

```text
Password change
Security incident
Lost device
```

---

# 45. MFA

Recommended for:

```text
Super Admin
Admin
```

Strongly consider for:

```text
Agents
```

---

# 46. MFA Methods

Prefer:

```text
Authenticator app / TOTP
```

Future:

```text
WebAuthn/passkeys
```

SMS should not be the primary high-security MFA method where stronger methods are available.

---

# 47. MFA Recovery

Provide:

```text
Recovery codes
```

Store them securely.

Never display recovery codes after initial generation unless a secure regeneration flow is used.

---

# 48. Admin MFA

MFA should be mandatory for:

```text
Super Admin
```

and preferably:

```text
Admin
```

---

# 49. Passkeys

Future enhancement:

```text
WebAuthn
```

for customers and staff.

Not required for MVP.

---

# 50. Email Change

Changing email should require:

```text
Authentication
+
Verification of new email
```

Do not immediately replace the verified email without confirmation.

---

# 51. Phone Change

Changing phone should require:

```text
Authentication
```

and optionally:

```text
OTP verification
```

if phone is used for communication/authentication.

---

# 52. Profile Access

Customer:

```text
Own profile
```

Agent:

```text
Own profile
```

Admin:

```text
Authorized user profiles
```

---

# 53. Customer Privacy

Customers must not see:

```text
Other customers
Agent internal notes
Lead score
Internal assignment details
```

---

# 54. Agent Privacy

Agents should not see:

```text
Unrelated agents' private information
Other agents' internal CRM data
System secrets
```

---

# 55. Agent Lead Scope

Recommended:

```text
Agent can access leads assigned to them.
```

If a lead is reassigned:

```text
Previous agent loses operational access
```

unless historical access is explicitly permitted.

---

# 56. Admin Lead Scope

Admin:

```text
All company leads
```

---

# 57. Customer Lead Scope

Customer:

```text
Only their customer-facing enquiry information
```

Internal CRM data must be filtered.

---

# 58. Property Scope

Agent can edit:

```text
Assigned properties
```

Admin:

```text
All properties
```

---

# 59. Property Approval

Recommended:

```text
Agent creates/edits
 ↓
Submit
 ↓
Admin review
 ↓
Approve
 ↓
Publish
```

Agent should not bypass approval unless the business explicitly enables it.

---

# 60. Payload Access Control

Use collection-level and field-level access controls where appropriate.

Examples:

```text
Public read
Authenticated read
Role-based read
Role-based create/update
```

---

# 61. Field-Level Security

Sensitive fields:

```text
ownerPhone
ownerEmail
internalNotes
commission
privateCoordinates
leadScore
```

must have restricted access.

---

# 62. Public Property API

Public response must exclude:

```text
Internal fields
Private coordinates
Owner information
Internal notes
Audit information
```

---

# 63. API Authorization

Every protected endpoint must verify:

```text
Authentication
+
Role
+
Permission
+
Resource ownership/scope
```

---

# 64. Authentication Is Not Authorization

Do not assume:

```text
Logged in = allowed
```

Example:

```text
Agent is authenticated
BUT
Agent does not own the lead
```

Therefore:

```text
Access denied
```

---

# 65. Resource-Level Authorization

For each resource:

```text
Can user access this specific record?
```

Example:

```text
lead.assignedAgent === currentUser.id
```

---

# 66. Route Protection

Next.js protected routes:

```text
/dashboard
/dashboard/leads
/dashboard/properties
/dashboard/viewings
/admin
```

must verify authentication.

---

# 67. Role-Based Routes

Example:

```text
/customer/*
/agent/*
/admin/*
```

Do not rely only on URL hiding.

Backend authorization remains mandatory.

---

# 68. API Route Protection

Every API mutation must verify:

```text
Current user
Role
Permission
Resource scope
```

---

# 69. Server-Side Authorization

Prefer authorization on the server.

Do not depend on:

```text
Frontend conditional rendering
```

for security.

---

# 70. Frontend Permission Checks

Frontend checks are useful for:

```text
UI visibility
Navigation
Button visibility
```

but are not a security boundary.

---

# 71. Permission Hook

Frontend may use:

```text
usePermission()
```

or equivalent.

Example:

```text
can("properties.publish")
```

---

# 72. Server Permission Helper

Recommended:

```text
authorize(user, permission)
```

and:

```text
authorizeResource(user, resource, action)
```

---

# 73. Authorization Service

Recommended structure:

```text
src/services/auth/
├── auth.service.ts
├── permission.service.ts
├── authorization.service.ts
├── session.service.ts
├── user.service.ts
└── account-security.service.ts
```

---

# 74. Middleware

Next.js middleware can handle:

```text
Route-level authentication
```

but detailed resource authorization must happen in:

```text
Server/API layer
```

---

# 75. CSRF

For cookie-based authenticated mutations, implement appropriate CSRF protection based on the authentication architecture.

SameSite cookies help but should not be treated as the only security layer in every architecture.

---

# 76. XSS Protection

Never render user-generated content as trusted HTML without sanitization.

Potential sources:

```text
Property descriptions
Customer notes
Lead messages
CMS content
```

---

# 77. Rich Text

If Payload rich-text fields allow HTML/custom embeds:

```text
Sanitize
Validate
Restrict components
```

---

# 78. File Upload Authorization

Only authorized users can upload:

```text
Property images
Documents
Avatars
```

and uploads must follow media security rules.

---

# 79. Account Suspension

When suspended:

```text
Login denied
Existing sessions revoked
API access denied
```

Historical records remain intact.

---

# 80. Account Deactivation

Do not cascade-delete:

```text
Properties
Leads
Viewings
Audit logs
```

Instead:

```text
User disabled
```

and preserve references.

---

# 81. Agent Deactivation

Before disabling an agent:

```text
Check assigned leads
Check assigned properties
Check future viewings
```

Then:

```text
Reassign
or
Leave according to company policy
```

---

# 82. Agent Offboarding

Recommended flow:

```text
Disable account
 ↓
Revoke sessions
 ↓
Reassign active leads
 ↓
Reassign future viewings
 ↓
Review assigned properties
 ↓
Preserve historical records
```

---

# 83. Admin Offboarding

Higher-risk:

```text
Disable account
Revoke sessions
Revoke MFA/session tokens
Review system access
Audit recent actions
```

---

# 84. Role Change

When role changes:

```text
Invalidate sessions
Refresh permissions
Record audit event
```

Example:

```text
Agent → Admin
```

---

# 85. Role Assignment Audit

Every role change must record:

```text
previousRole
newRole
changedBy
reason
createdAt
```

---

# 86. Security Audit Log

Recommended events:

```text
login_success
login_failed
logout
password_changed
password_reset
email_changed
phone_changed
mfa_enabled
mfa_disabled
session_revoked
role_changed
account_suspended
account_disabled
```

---

# 87. Login History

Optional:

```text
lastLoginAt
lastLoginIp
lastLoginUserAgent
```

Be careful with retention and privacy requirements.

---

# 88. Failed Login Tracking

Track enough to detect abuse:

```text
timestamp
account identifier
IP/risk signal
```

Do not expose this information to ordinary users.

---

# 89. IP Data

If IP addresses are logged:

```text
Define retention
Restrict access
Document purpose
```

---

# 90. Security Notifications

Potential alerts:

```text
New admin login
MFA disabled
Password reset
Role changed
Suspicious login
```

---

# 91. Password Change Notification

Notify user after successful password change:

```text
Your password was changed.
```

Do not include the password.

---

# 92. Email Change Notification

Notify:

```text
Old verified address
New address
```

where appropriate.

---

# 93. Session Security

Do not store session identifiers in:

```text
localStorage
```

when secure HTTP-only cookie sessions are available.

---

# 94. Token Security

If tokens are used:

```text
Short expiry
Rotation
Revocation
Secure storage
```

Never expose long-lived privileged tokens to browser JavaScript unnecessarily.

---

# 95. API Keys

Third-party integration keys must be:

```text
Server-side
Environment/secret store
Encrypted where persisted
```

Never commit them to Git.

---

# 96. Environment Variables

Sensitive:

```text
DATABASE_URL
PAYLOAD_SECRET
EMAIL_API_KEY
WHATSAPP_API_KEY
MAP_PROVIDER_KEY
STORAGE_SECRET
```

must be server-side secrets.

---

# 97. Secret Rotation

Support rotating:

```text
Payload secret
API keys
OAuth credentials
Database credentials
```

without unnecessary downtime.

---

# 98. Security Headers

Recommended:

```text
Content-Security-Policy
Strict-Transport-Security
X-Content-Type-Options
Referrer-Policy
Permissions-Policy
```

Configure carefully so required integrations continue working.

---

# 99. HTTPS

Production authentication must use:

```text
HTTPS
```

Do not transmit credentials over HTTP.

---

# 100. Session Cookie Domain

Use the narrowest appropriate cookie domain.

Avoid unnecessarily broad:

```text
.example.com
```

scope if not needed.

---

# 101. Customer Account Deletion

Provide a controlled account deletion/deactivation process where required.

Before deletion:

```text
Handle active bookings
Preserve legally required records
Anonymize where appropriate
```

---

# 102. Personal Data Export

Customers may need access to:

```text
Profile
Enquiries
Viewings
```

according to applicable policy.

---

# 103. Authorization Tests

Test:

```text
Customer accessing another customer
Agent accessing another agent's lead
Agent publishing property
Admin managing users
Customer calling admin API
Suspended user accessing API
```

Every unauthorized case must return an appropriate denial.

---

# 104. API Error

Use generic authorization error:

```text
403 FORBIDDEN
```

Do not reveal sensitive resource information.

For resources that should not be discoverable, consider:

```text
404 NOT FOUND
```

depending on security requirements.

---

# 105. Rate Limiting

Apply stricter limits to:

```text
Login
Password reset
Registration
OTP
Public enquiries
Viewing booking
```

---

# 106. Brute Force Protection

Use:

```text
Rate limiting
Progressive delay
Temporary lock/risk controls
```

Avoid permanent account lockouts that can be abused to deny service.

---

# 107. Authentication Monitoring

Monitor:

```text
Failed logins
Admin logins
MFA changes
Role changes
Password resets
Suspensions
```

---

# 108. Customer Social Login

Optional future:

```text
Google
Apple
```

If implemented:

```text
Account linking
Email verification
Provider identity validation
```

must be handled securely.

---

# 109. Phone OTP

Optional future.

If implemented:

```text
Rate limit
Expiry
Attempt limit
Replay protection
```

---

# 110. Authentication API

Recommended conceptual endpoints:

```text
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
POST /api/v1/auth/verify-email
GET  /api/v1/auth/me
POST /api/v1/auth/change-password
POST /api/v1/auth/revoke-sessions
```

Exact routes may be provided by Payload and should not be duplicated unnecessarily.

---

# 111. Payload Integration

Prefer Payload's built-in authentication capabilities for:

```text
Users
Password hashing
Sessions/auth
Access control
```

Add custom logic only where business requirements need it.

---

# 112. Custom Authorization

Business authorization should be implemented around:

```text
role
permission
ownership
assignment
resource status
```

---

# 113. Example Property Authorization

Concept:

```text
if user.role === "super_admin":
    allow

if user.role === "admin":
    allow

if user.role === "agent"
AND property.assignedAgent === user.id:
    allow

otherwise:
    deny
```

---

# 114. Example Lead Authorization

Concept:

```text
if admin:
    all leads

if agent:
    assigned leads

if customer:
    own customer-facing lead

otherwise:
    deny
```

---

# 115. Example Viewing Authorization

Concept:

```text
customer → own viewings
agent → assigned/relevant viewings
admin → all
super_admin → all
```

---

# 116. Customer-Facing Data Filtering

Never return the complete CRM lead object to customers.

Create separate DTOs:

```text
PublicPropertyDTO
CustomerLeadDTO
AgentLeadDTO
AdminLeadDTO
```

---

# 117. Agent-Facing Data Filtering

Agent response can include:

```text
Customer contact
Lead requirements
Property
Activities
Follow-ups
```

but not:

```text
System secrets
Other agents' private notes
Unrelated company financial information
```

---

# 118. Admin-Facing Data

Admin can access broader CRM data but should still follow:

```text
Least privilege
```

---

# 119. Audit Logging Architecture

Recommended:

```text
Application action
 ↓
Audit service
 ↓
audit_logs
```

Events should include:

```text
actor
action
resource
resourceId
timestamp
metadata
```

---

# 120. Audit Log Integrity

Normal users should not be able to:

```text
Edit
Delete
```

audit records.

---

# 121. Authentication Definition of Done

```text
[ ] User collection
[ ] Customer registration
[ ] Agent provisioning
[ ] Admin provisioning
[ ] Roles
[ ] Permissions
[ ] Permission matrix
[ ] Resource authorization
[ ] Sessions
[ ] Login
[ ] Logout
[ ] Password reset
[ ] Email verification
[ ] Password change
[ ] MFA
[ ] Recovery codes
[ ] Account suspension
[ ] Account disabling
[ ] Role changes
[ ] Session revocation
[ ] API protection
[ ] Route protection
[ ] CSRF strategy
[ ] XSS protection
[ ] Rate limiting
[ ] Security audit
[ ] Security notifications
[ ] Authorization tests
```

---

# 122. Recommended Implementation Order

```text
1. Payload users collection
2. Roles
3. Permission definitions
4. Access-control matrix
5. Customer registration
6. Agent invitation
7. Login/logout
8. Session handling
9. Email verification
10. Password reset
11. Resource authorization
12. Next.js route protection
13. API authorization
14. MFA for admin
15. Account suspension
16. Session revocation
17. Audit logging
18. Rate limiting
19. Security headers
20. Authorization tests
```

---

# 123. Next Document

```text
37-notification-architecture.md
```

It should define:

```text
Email
WhatsApp
SMS
In-app notifications
Notification templates
Events
Queues
Retries
Delivery status
User preferences
Agent notifications
Customer notifications
Admin alerts
Reminder notifications
Provider abstraction
Webhook handling
Notification logs
```

---

# 124. Payload Access-Control Implementation Rules

The authorization model in §60–§65 is enforced through Payload collection
`access` functions and `beforeChange` hooks. The rules below are the
authoritative reference for anyone editing `src/access/` or
`src/collections/`.

## 124.1 — `create` access must be a boolean

`executeAccess` only rejects a falsy result. A `where` fragment returned from
a `create` access function is treated as truthy and **never scopes the new
row**. Therefore:

- `create` access may only grant or deny a role (e.g. `isAuthenticated`,
  `isAdminOrAgent`).
- Row ownership for new records must be enforced in a `beforeChange` hook
  or in the API handler, never in `create` access.

## 124.2 — `update`/`delete` access may return a `where` fragment

For update and delete, a `where` fragment is applied to the query and is the
preferred way to scope an agent to their own records, e.g.
`{ agent: { equals: user.id } }`.

## 124.3 — `dataScope` is advisory, not enforced

The `dataScope` field on `Users` (`'all' | 'assigned_only'`) is stored but is
**not** consulted by any collection's access function. Every agent-scoped
collection must encode its own row filter inline. The helper
`getScopeFilter()` exists for future use but is currently dead code; do not
rely on it.

## 124.4 — Agent-owned CRM records

`lead-activities` and `follow-ups`:

- `read`/`update`/`delete` are scoped to `{ agent: { equals: user.id } }`
  for agents; `true` for admin+.
- `create` is a boolean (`agent` role or above). Ownership of the parent lead
  is enforced by `enforceAgentLeadScope` (`src/hooks/crm.hooks.ts`) on every
  creation path, including the Payload Admin UI. Admins/super admins may
  attach to any lead.

## 124.5 — Agent availability

`agent-availability`:

- `read` is scoped to `{ agent: { equals: user.id } }` for agents.
- `create` is a boolean that additionally rejects a caller-supplied
  `agent` value pointing at another agent (admins may create for anyone).
- `update`/`delete` are scoped like read; delete is `super_admin` only.

## 124.6 — Enquiries / leads

- `create` requires authentication (`isAuthenticated`). The public
  enquiry form route (`src/app/api/enquiries/route.ts`) uses
  `overrideAccess: true` because the `customer` field has
  `create: fieldWriteAdminOrAgent`; that route performs its own consent and
  validation checks and is the only sanctioned guest path.
- `update` uses `crmWrite('customer')`: agents see rows assigned to them or
  where they are the customer; customers see only their own.
- `delete` is `super_admin` only.

## 124.7 — Agent applications

`agent-applications` `create` is `isPublic` by design (public registration
form). `read`/`update` use the `permRead`/`permUpdate` matrices.

## 124.8 — Public catalog read

Collections such as `properties`, `locations`, `amenities`, `features`,
`property-types`, `property-subtypes`, `document-types`,
`property-custom-fields`, `agents`, `developers` use `isPublic` for `read`
so the public frontend can list them without authentication; write access is
gated by `permCreate`/`permUpdate`.

## 124.9 — Admin-only collections

`audit-logs`, `consent-logs`, `ai-usage` have `read: readAdminOnly` and
`create/update: false` (except `breach-logs`, which reuses `readAdminOnly`
for all four operations as a transitional state).

## 124.10 — Media

`media.read` is an async function (`mediaRead`) that consults the
`properties` collection to determine which files are restricted by legal
document access levels. It always returns a `where` clause so Payload
requires a matching record before invoking the storage handler.

## 124.11 — `overrideAccess: true` is not a security boundary

It is legitimate for system scripts, seed jobs, and internal hooks. In
user-facing API routes it must be paired with an explicit ownership or role
check performed in the handler before the write (verify-then-write pattern).
Routes that follow this pattern are annotated with a comment such as
"Ownership is verified above".
