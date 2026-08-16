# Real Estate Listing Portal — Lead Management & CRM Architecture

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 34 — Lead Management & CRM Architecture  
**Version:** 1.0

---

## 1. Purpose

This document defines the CRM and lead-management system for the single real estate company.

The CRM must manage:

```text
Customers
Leads
Properties
Agents
Enquiries
Activities
Follow-ups
Viewings
Notes
Assignments
Conversions
Lost leads
Notifications
Audit history
```

The system is **not a multi-agency CRM**.

All agents belong to the same company.

---

# 2. CRM Architecture

```text
Website
Customer Portal
WhatsApp
Phone
Email
Other Sources
      │
      ▼
 Lead Capture
      │
      ▼
   Leads
      │
      ├──────────────► Agent Assignment
      │
      ├──────────────► Activities
      │
      ├──────────────► Follow-ups
      │
      ├──────────────► Viewings
      │
      └──────────────► Conversion
```

---

# 3. Core CRM Collections

Recommended:

```text
users
customers
leads
lead-activities
lead-follow-ups
lead-assignment-history
lead-status-history
lead-notes
lead-sources
lead-lost-reasons
```

Some entities can share the Payload `users` collection where appropriate.

---

# 4. Customer Model

A customer is the person interested in property.

Fields:

```text
name
email
phone
alternatePhone
preferredLanguage
preferredContactMethod
country
notes
status
```

Optional:

```text
dateOfBirth
nationality
```

Only collect personal information that is genuinely required.

---

# 5. Customer vs Lead

A customer is:

```text
Person
```

A lead is:

```text
A specific sales opportunity/interaction
```

Example:

```text
Customer: Ahmed
Lead 1 → Villa in Al Mouj
Lead 2 → Apartment in Qurum
```

One customer can have multiple leads.

---

# 6. Lead Collection

Recommended:

```text
leads
```

Fields:

```text
leadNumber
customer
property
project
source
status
priority
assignedAgent
score
budget
requirements
message
preferredContactMethod
nextFollowUpAt
lastContactedAt
convertedAt
lostAt
lostReason
createdAt
updatedAt
```

---

# 7. Lead Number

Generate a unique reference:

```text
LEAD-000001
LEAD-000002
```

Must never be reused.

Database constraint:

```text
UNIQUE(leadNumber)
```

---

# 8. Lead Sources

Collection:

```text
lead-sources
```

Examples:

```text
Website
Property Enquiry
Viewing Request
WhatsApp
Phone
Email
Walk-in
Referral
Social Media
Google Ads
Meta Ads
Campaign
Direct
```

---

# 9. Lead Source Tracking

Store:

```text
source
sourceDetail
campaign
utmSource
utmMedium
utmCampaign
utmContent
utmTerm
landingPage
referrer
```

Only capture UTM/referrer data when available and appropriate.

---

# 10. Lead Status

Recommended:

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

Optional:

```text
unresponsive
on_hold
```

---

# 11. Lead Lifecycle

```text
New
 ↓
Assigned
 ↓
Contacted
 ↓
Qualified
 ↓
Viewing Requested
 ↓
Viewing Scheduled
 ↓
Negotiating
 ↓
Converted
```

Alternative:

```text
Any active stage
 ↓
Lost
```

---

# 12. New

Lead has been created but not processed.

Target:

```text
Fast response
```

---

# 13. Assigned

Lead has an assigned agent.

---

# 14. Contacted

Agent has successfully contacted the customer.

---

# 15. Qualified

Customer has genuine interest and sufficient requirements are known.

---

# 16. Viewing Requested

Customer requested an in-person/property viewing.

---

# 17. Viewing Scheduled

Viewing appointment has been confirmed.

---

# 18. Negotiating

Customer is discussing:

```text
Price
Terms
Availability
Contract
```

---

# 19. Converted

Lead resulted in a successful business outcome.

Examples:

```text
Sale
Rental
```

---

# 20. Lost

Lead is no longer active.

A lost reason should be required.

---

# 21. Lost Reasons

Collection:

```text
lead-lost-reasons
```

Examples:

```text
Price too high
Bought another property
Rented elsewhere
Not responding
Changed requirements
Not interested
Property unavailable
Duplicate lead
Invalid enquiry
Other
```

---

# 22. Lead Priority

Recommended:

```text
low
normal
high
urgent
```

Priority should be adjustable by authorized staff.

---

# 23. Lead Score

Optional numeric:

```text
0–100
```

Example factors:

```text
Budget
Property match
Response
Viewing request
Engagement
Urgency
```

Do not make automated scoring a critical business decision without review.

---

# 24. Lead Requirements

Store structured requirements:

```text
purpose
propertyTypes
locations
minBudget
maxBudget
bedrooms
bathrooms
minArea
maxArea
furnishing
moveInDate
```

This supports:

```text
Customer-property matching
```

---

# 25. Lead Property Relationship

A lead may reference:

```text
property
```

when the enquiry originates from a specific property.

---

# 26. Lead Project Relationship

Optional:

```text
project
```

for project-level enquiries.

---

# 27. General Property Search Lead

A lead may not have a specific property.

Example:

```text
Customer wants:
3-bedroom villa
Muscat
Budget OMR 120K
```

In this case:

```text
property = null
```

but requirements are populated.

---

# 28. Lead Assignment

Field:

```text
assignedAgent
```

Relationship:

```text
users
```

Agent must have:

```text
role = agent
```

---

# 29. Assignment Strategy

MVP:

```text
Manual assignment
```

Admin assigns lead to an agent.

Future:

```text
Round robin
Location-based assignment
Property-based assignment
Workload-based assignment
```

---

# 30. Manual Assignment

Flow:

```text
New lead
 ↓
Admin
 ↓
Select agent
 ↓
Assign
 ↓
Notify agent
```

---

# 31. Assignment History

Collection:

```text
lead-assignment-history
```

Fields:

```text
lead
previousAgent
newAgent
changedBy
reason
createdAt
```

---

# 32. Lead Status History

Collection:

```text
lead-status-history
```

Fields:

```text
lead
fromStatus
toStatus
changedBy
reason
createdAt
```

---

# 33. Lead Activities

Collection:

```text
lead-activities
```

Types:

```text
call
email
whatsapp
sms
note
meeting
viewing
status_change
assignment
follow_up
```

---

# 34. Activity Fields

```text
lead
type
subject
description
outcome
createdBy
occurredAt
duration
metadata
```

---

# 35. Call Activity

Fields:

```text
direction
duration
outcome
notes
```

Direction:

```text
inbound
outbound
```

---

# 36. WhatsApp Activity

Possible:

```text
messageSent
messageReceived
```

Do not store full message histories unless required and legally/operationally justified.

---

# 37. Email Activity

Store metadata:

```text
subject
direction
status
messageId
sentAt
```

Avoid storing sensitive full email content unless needed.

---

# 38. Notes

Collection:

```text
lead-notes
```

Fields:

```text
lead
note
createdBy
createdAt
updatedAt
```

---

# 39. Internal Notes

Internal CRM notes must never appear in:

```text
Customer portal
Public API
Public property page
```

---

# 40. Follow-ups

Collection:

```text
lead-follow-ups
```

Fields:

```text
lead
assignedTo
dueAt
type
title
description
priority
status
completedAt
createdBy
```

---

# 41. Follow-up Types

Examples:

```text
Call
WhatsApp
Email
Send property options
Price discussion
Viewing confirmation
Contract follow-up
```

---

# 42. Follow-up Status

```text
pending
completed
cancelled
overdue
```

Overdue can be derived from:

```text
dueAt < now
AND
status = pending
```

---

# 43. Follow-up Dashboard

Agent should see:

```text
Due today
Overdue
Upcoming
Completed
```

---

# 44. Lead Timeline

Display chronological activity:

```text
Lead created
 ↓
Assigned to Ajin
 ↓
Called customer
 ↓
Customer requested viewing
 ↓
Viewing scheduled
 ↓
Follow-up completed
```

---

# 45. Customer Timeline

Customer profile can show:

```text
Leads
Enquiries
Viewings
Favorites
Saved searches
```

Only authorized staff can see internal CRM information.

---

# 46. Duplicate Detection

Potential duplicate criteria:

```text
Email
Phone
```

Strongest matching fields:

```text
Normalized phone
Normalized email
```

---

# 47. Duplicate Lead Detection

A new enquiry should check:

```text
Existing customer
Active lead
Same property
Recent activity
```

---

# 48. Duplicate Strategy

Do not automatically merge records.

Instead:

```text
Potential duplicate
```

with admin review.

---

# 49. Customer Matching

When a new lead arrives:

```text
Normalize email
Normalize phone
 ↓
Find customer
 ↓
Existing customer?
 ├─ Yes → attach lead
 └─ No → create customer
```

---

# 50. Lead Creation

Website enquiry:

```text
Property page
 ↓
Enquiry form
 ↓
API validation
 ↓
Find/create customer
 ↓
Create lead
 ↓
Create activity
 ↓
Queue notification
```

---

# 51. Viewing Lead

When customer requests a viewing:

```text
Viewing request
 ↓
Find/create customer
 ↓
Find/create lead
 ↓
Create viewing
 ↓
Notify agent
```

---

# 52. WhatsApp Lead

If WhatsApp integration is enabled:

```text
WhatsApp conversation
 ↓
Webhook
 ↓
Lead matching
 ↓
Activity
 ↓
Agent notification
```

Exact implementation depends on the selected WhatsApp provider/API.

---

# 53. Phone Lead

Phone enquiries can be manually entered:

```text
Agent
 ↓
Create lead
 ↓
Customer
 ↓
Property
```

Future telephony integration can automate call metadata.

---

# 54. Email Lead

Inbound email can optionally create leads through:

```text
Email provider webhook
```

Example:

```text
website@company.com
```

---

# 55. Lead Notifications

Notify assigned agent for:

```text
New lead
New message
Viewing request
Follow-up due
Lead reassignment
Customer response
```

---

# 56. Admin Notifications

Admin can receive:

```text
Unassigned lead
High-priority lead
Overdue follow-up
Failed assignment
```

---

# 57. Lead Response Time

Store:

```text
createdAt
firstContactedAt
```

Then calculate:

```text
First response time
```

Useful KPI.

---

# 58. SLA

Optional:

```text
New lead should be contacted within X minutes
```

The exact SLA must be defined by the company.

---

# 59. SLA Monitoring

Dashboard:

```text
Within SLA
At risk
Overdue
```

---

# 60. Lead Conversion

When converted:

```text
status = converted
convertedAt
convertedBy
```

Optional:

```text
transactionType
transactionValue
```

---

# 61. Conversion Types

```text
sale
rent
other
```

---

# 62. Conversion Value

Optional:

```text
transactionValue
currency
```

Do not expose commission/revenue information to unauthorized agents.

---

# 63. Lost Lead

Required:

```text
lostReason
lostAt
lostBy
```

Optional:

```text
lostNotes
```

---

# 64. Reopening Lost Lead

Authorized staff can:

```text
lost → contacted
```

if the customer returns.

Record the action in status history.

---

# 65. Lead Ownership

Only the assigned agent should normally manage the lead.

Admin can:

```text
View
Edit
Assign
Reassign
```

---

# 66. Agent Access

Agent can see:

```text
Assigned leads
Assigned properties
Assigned viewings
Relevant customer information
```

Agent should not automatically see all company CRM data.

---

# 67. Admin Access

Admin can:

```text
View all leads
Assign
Reassign
Edit
Close
Convert
View reports
```

---

# 68. Super Admin

Super Admin can:

```text
Manage CRM configuration
Manage roles
Manage users
Access audit logs
```

---

# 69. Customer Access

Customer can see:

```text
Own enquiries
Own viewings
Own profile
Own favorites
```

Customer cannot see:

```text
Internal notes
Agent notes
Lead score
Internal status
```

unless explicitly designed for customer visibility.

---

# 70. CRM Dashboard

Admin dashboard:

```text
New leads
Unassigned
Open leads
Qualified
Today's follow-ups
Overdue
Viewings
Conversions
Lost
```

---

# 71. Agent Dashboard

Agent dashboard:

```text
My new leads
My follow-ups
Today's viewings
Overdue tasks
Open leads
Conversions
```

---

# 72. Lead Filters

Admin/agent can filter by:

```text
Status
Priority
Agent
Source
Property
Project
Location
Created date
Follow-up date
```

---

# 73. Lead Search

Search:

```text
Lead number
Customer name
Phone
Email
Property reference
```

Phone/email search must respect authorization.

---

# 74. Lead Sorting

Recommended:

```text
Newest
Oldest
Priority
Follow-up due
Last contacted
```

---

# 75. Lead Detail Page

Structure:

```text
Customer
 ↓
Lead summary
 ↓
Property
 ↓
Requirements
 ↓
Status
 ↓
Agent
 ↓
Timeline
 ↓
Activities
 ↓
Follow-ups
 ↓
Viewings
```

---

# 76. Quick Actions

Agent:

```text
Call
WhatsApp
Email
Add note
Schedule follow-up
Book viewing
Change status
```

---

# 77. Customer Contact Links

Use:

```text
tel:
mailto:
WhatsApp
```

only when the corresponding information exists and the user has permission.

---

# 78. Lead Status Transitions

Recommended:

```text
new → assigned
assigned → contacted
contacted → qualified
qualified → viewing_requested
viewing_requested → viewing_scheduled
viewing_scheduled → negotiating
negotiating → converted
```

At any active stage:

```text
→ lost
```

---

# 79. Status Validation

Do not permit arbitrary transitions from UI.

Use:

```text
lead-workflow.service.ts
```

---

# 80. Lead Workflow Service

Recommended:

```text
services/leads/
├── lead.service.ts
├── lead-workflow.service.ts
├── lead-assignment.service.ts
├── lead-scoring.service.ts
├── lead-duplicate.service.ts
├── lead-activity.service.ts
├── lead-follow-up.service.ts
└── lead-conversion.service.ts
```

---

# 81. Lead Events

Recommended:

```text
lead.created
lead.assigned
lead.reassigned
lead.contacted
lead.qualified
lead.viewing_requested
lead.viewing_scheduled
lead.negotiating
lead.converted
lead.lost
lead.reopened
lead.follow_up_due
```

---

# 82. Event Consumers

Events may trigger:

```text
Agent notification
Admin notification
Email
WhatsApp
Analytics
Audit
SLA tracking
```

---

# 83. CRM Queue

Background jobs should handle:

```text
Notifications
Follow-up reminders
SLA alerts
Saved-search matching
External integrations
```

---

# 84. Lead Number Search

Index:

```text
leadNumber
```

---

# 85. Lead Database Indexes

Recommended:

```text
leadNumber
customer
assignedAgent
status
priority
source
property
project
createdAt
nextFollowUpAt
```

---

# 86. Composite Indexes

Potential:

```text
assignedAgent + status
status + createdAt
assignedAgent + nextFollowUpAt
source + createdAt
property + status
```

Verify using actual workload.

---

# 87. CRM Audit Trail

Record:

```text
Created
Updated
Assigned
Reassigned
Status changed
Converted
Lost
Note added
Follow-up completed
```

---

# 88. Audit Security

Audit logs should not be editable by normal agents.

Recommended:

```text
Admin read
Super Admin management
```

---

# 89. CRM Data Retention

Define retention periods for:

```text
Leads
Activities
Notes
Contact information
Audit logs
```

based on company/legal requirements.

Do not keep personal data indefinitely without a documented reason.

---

# 90. Personal Data

CRM contains personal information:

```text
Name
Phone
Email
Messages
```

Apply:

```text
Least privilege
Access control
Encryption in transit
Secure storage
Retention rules
```

---

# 91. Data Export

Authorized admin may export:

```text
Lead list
Activities
Conversion data
```

Exports should be:

```text
Logged
Permission-protected
Rate-limited
```

---

# 92. Bulk Operations

Admin may need:

```text
Bulk assignment
Bulk status update
Bulk export
```

Every bulk operation should:

```text
Validate permissions
Create audit record
Process safely
```

---

# 93. Bulk Assignment

Example:

```text
Select 20 leads
 ↓
Assign to Agent A
 ↓
Confirm
 ↓
Assignment history
 ↓
Notifications
```

---

# 94. Lead Import

Future:

```text
CSV import
```

Requirements:

```text
Validation
Duplicate detection
Preview
Error report
Rollback strategy
```

---

# 95. CRM Reports

Recommended:

```text
Leads by source
Leads by agent
Leads by property
Conversion rate
Average response time
Viewing conversion
Lost reasons
```

---

# 96. Lead Funnel

Dashboard:

```text
New
 ↓
Contacted
 ↓
Qualified
 ↓
Viewing
 ↓
Negotiating
 ↓
Converted
```

Show:

```text
Count
Conversion %
```

---

# 97. Agent Performance

Metrics:

```text
Leads received
Response time
Contact rate
Qualified rate
Viewing rate
Conversion rate
```

Do not use performance metrics without defining their calculation rules.

---

# 98. Source Performance

Measure:

```text
Website
Google
Meta
WhatsApp
Referral
```

against:

```text
Lead count
Qualified leads
Viewings
Conversions
```

---

# 99. Property Performance

Measure:

```text
Views
Enquiries
Viewings
Conversions
```

This can connect CRM data with property analytics.

---

# 100. Customer-Property Matching

Future service:

```text
Customer requirements
+
Property inventory
 ↓
Matching properties
```

Potential ranking:

```text
Location
Budget
Property type
Bedrooms
Area
Features
```

---

# 101. Matching Notifications

Optional:

```text
Agent receives suggested properties
```

when a suitable new property is published.

---

# 102. CRM API

Recommended:

```text
GET /api/v1/leads
GET /api/v1/leads/:id

POST /api/v1/leads
PATCH /api/v1/leads/:id

POST /api/v1/leads/:id/assign
POST /api/v1/leads/:id/status
POST /api/v1/leads/:id/activity
POST /api/v1/leads/:id/follow-up
POST /api/v1/leads/:id/convert
POST /api/v1/leads/:id/lost
POST /api/v1/leads/:id/reopen
```

---

# 103. Public Lead API

Public endpoint:

```text
POST /api/v1/enquiries
```

It should accept only fields required for lead creation.

Never expose internal CRM fields.

---

# 104. Public Enquiry Flow

```text
Customer
 ↓
Enquiry form
 ↓
Rate limit
 ↓
Validation
 ↓
Spam protection
 ↓
Find/create customer
 ↓
Create lead
 ↓
Notify agent
 ↓
Return success
```

---

# 105. Spam Protection

Protect public lead forms with:

```text
Rate limiting
Bot detection
Honeypot
Provider CAPTCHA when necessary
```

Do not make the UX unnecessarily difficult for genuine users.

---

# 106. Idempotency

Public enquiry submissions should support an idempotency mechanism where appropriate to prevent duplicate submissions caused by retries.

---

# 107. CRM Error Handling

Example:

```json
{
  "success": false,
  "error": {
    "code": "LEAD_CREATE_FAILED",
    "message": "We couldn't submit your enquiry. Please try again."
  }
}
```

Do not expose database errors.

---

# 108. Notification Failure

If agent notification fails:

```text
Lead creation should still succeed
```

Notification should be retried asynchronously.

---

# 109. Transaction Safety

Lead creation may require:

```text
Customer
+
Lead
+
Activity
```

Use a database transaction when these records must be created atomically.

---

# 110. Viewing Relationship

A viewing should reference:

```text
lead
customer
property
agent
```

where applicable.

CRM should not duplicate the complete viewing model.

---

# 111. Property Relationship

A lead can have:

```text
Primary property
```

and potentially:

```text
Interested properties
```

Future option:

```text
lead-property-interest
```

if customers regularly enquire about multiple properties.

---

# 112. Multiple Property Interest

Do not add a complex many-to-many relationship for MVP unless required.

Start with:

```text
lead.property
```

and add multi-property interest later.

---

# 113. Lead Lifecycle Automation

Potential automation:

```text
New lead
 ↓
Auto-assignment
 ↓
Agent notification
 ↓
Follow-up task
```

This should be configurable.

---

# 114. Auto Assignment

Future rules:

```text
Agent availability
Location
Property
Workload
Round robin
```

MVP:

```text
Manual
```

---

# 115. Follow-up Automation

When lead enters:

```text
contacted
```

system may create:

```text
Follow-up in X hours/days
```

Only if company workflow requires it.

---

# 116. Overdue Automation

Scheduled job:

```text
Find pending follow-ups
 ↓
dueAt < now
 ↓
Mark overdue / derive overdue
 ↓
Notify agent
```

---

# 117. Lead Conversion Workflow

```text
Negotiating
 ↓
Confirm business outcome
 ↓
Enter conversion details
 ↓
Converted
 ↓
Create audit event
```

---

# 118. Conversion Validation

Require:

```text
Conversion type
Conversion date
```

Optional:

```text
Transaction value
```

---

# 119. Lost Validation

Require:

```text
Lost reason
```

Optional:

```text
Notes
```

---

# 120. CRM Definition of Done

```text
[ ] Customer model
[ ] Lead model
[ ] Lead number
[ ] Lead sources
[ ] Lead statuses
[ ] Lead priorities
[ ] Lead scoring
[ ] Requirements
[ ] Agent assignment
[ ] Assignment history
[ ] Status history
[ ] Activities
[ ] Notes
[ ] Follow-ups
[ ] Duplicate detection
[ ] Enquiry capture
[ ] Viewing relationship
[ ] Conversion
[ ] Lost reasons
[ ] Notifications
[ ] Dashboard
[ ] Reports
[ ] Search
[ ] Filters
[ ] Audit
[ ] Data retention
[ ] Export
[ ] API
[ ] Spam protection
[ ] Rate limiting
[ ] Tests
```

---

# 121. Recommended Implementation Order

```text
1. Customer model
2. Lead sources
3. Lead collection
4. Lead status model
5. Lead creation API
6. Customer matching
7. Assignment
8. Assignment history
9. Status workflow
10. Activities
11. Notes
12. Follow-ups
13. Duplicate detection
14. Notifications
15. Agent dashboard
16. Admin CRM dashboard
17. Conversion
18. Lost reasons
19. Reports
20. Audit
21. Security
22. Testing
```

---

# 122. Next Document

```text
35-viewing-and-appointment-architecture.md
```

It should define:

```text
Agent working hours
Availability
Blocked time
Viewing slots
Booking
Slot locking
Concurrency
Confirmation
Cancellation
Rescheduling
Customer reminders
Agent reminders
Calendar
Time zones
Buffer time
Minimum notice
Maximum booking window
Viewing status
Viewing history
No-show handling
```
