# Real Estate Listing Portal — Viewing & Appointment Architecture

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + PostGIS  
**Document:** 35 — Viewing & Appointment Architecture  
**Version:** 1.0

---

## 1. Purpose

This document defines the property viewing and appointment system.

The system must allow customers and company staff to:

```text
Request a viewing
Select available dates
Select available time slots
Confirm appointments
Reschedule
Cancel
Complete viewings
Record no-shows
Manage agent availability
Manage blocked time
Send reminders
Track appointment history
```

The system is for one real estate company.

---

# 2. Appointment Architecture

```text
Customer
   │
   ▼
Property
   │
   ▼
Viewing Request
   │
   ▼
Availability Engine
   │
   ▼
Available Slots
   │
   ▼
Booking
   │
   ├── Customer
   ├── Property
   ├── Agent
   └── Time Slot
        │
        ▼
Notifications
```

---

# 3. Core Collections

Recommended:

```text
viewings
agent-availability
agent-blocked-times
viewing-status-history
viewing-notes
```

Optional:

```text
calendar-connections
```

if external calendar synchronization is introduced.

---

# 4. Viewing Collection

Recommended fields:

```text
reference
lead
customer
property
agent
startAt
endAt
timezone
status
type
customerNotes
agentNotes
internalNotes
cancellationReason
rescheduleReason
confirmedAt
cancelledAt
completedAt
createdAt
updatedAt
```

---

# 5. Viewing Reference

Generate:

```text
VIEW-000001
VIEW-000002
```

Must be unique.

Database constraint:

```text
UNIQUE(reference)
```

---

# 6. Viewing Types

Recommended:

```text
property_viewing
```

Future:

```text
virtual_viewing
office_meeting
```

Only add types when the business requires them.

---

# 7. Viewing Status

Recommended:

```text
requested
pending_confirmation
confirmed
rescheduled
cancelled
completed
no_show
declined
```

---

# 8. Viewing Lifecycle

```text
Requested
 ↓
Pending Confirmation
 ↓
Confirmed
 ↓
Completed
```

Alternative:

```text
Confirmed → Cancelled
Confirmed → Rescheduled
Confirmed → No Show
```

---

# 9. Requested

Customer has submitted a viewing request.

Depending on company policy, the appointment may not yet be confirmed.

---

# 10. Pending Confirmation

Agent/admin must confirm:

```text
Date
Time
Property
Availability
```

---

# 11. Confirmed

Viewing is officially scheduled.

Customer and agent receive confirmation.

---

# 12. Rescheduled

Original appointment was changed.

Maintain the history of previous times.

---

# 13. Cancelled

Viewing will not occur.

Cancellation reason should be stored.

---

# 14. Completed

Agent records that the viewing happened.

Optional:

```text
Outcome
Customer feedback
Next action
```

---

# 15. No Show

Customer or agent did not attend.

Record:

```text
whoNoShowed
notes
```

---

# 16. Declined

Agent/company could not accept the requested viewing.

Reason required.

---

# 17. Agent Availability

Collection:

```text
agent-availability
```

Fields:

```text
agent
dayOfWeek
startTime
endTime
timezone
enabled
```

---

# 18. Weekly Availability

Example:

```text
Monday
09:00–18:00

Tuesday
09:00–18:00

Wednesday
09:00–18:00
```

---

# 19. Multiple Availability Windows

An agent may have:

```text
09:00–13:00
15:00–18:00
```

on the same day.

Store separate availability records.

---

# 20. Day of Week

Use:

```text
0–6
```

or a clear enum:

```text
monday
tuesday
...
sunday
```

The enum approach is easier to read.

---

# 21. Agent Time Zone

Store:

```text
timezone
```

Recommended Oman default:

```text
Asia/Muscat
```

But keep timezone configurable for future expansion.

---

# 22. Company Time Zone

Default:

```text
Asia/Muscat
```

All scheduling logic must be timezone-aware.

---

# 23. Database Date Storage

Store appointment timestamps in:

```text
UTC
```

Display them in:

```text
Asia/Muscat
```

or the user's relevant timezone.

---

# 24. Availability Exceptions

Weekly availability is not enough.

Support:

```text
Holiday
Leave
Meeting
Training
Personal block
Company event
```

through:

```text
agent-blocked-times
```

---

# 25. Blocked Time Collection

Fields:

```text
agent
startAt
endAt
reason
type
createdBy
```

---

# 26. Block Types

Examples:

```text
leave
meeting
holiday
personal
property_related
other
```

---

# 27. Blocking a Full Day

Example:

```text
2026-08-20 00:00
→
2026-08-21 00:00
```

for the selected timezone.

---

# 28. Slot Duration

Configurable:

```text
30 minutes
45 minutes
60 minutes
```

Recommended default:

```text
30 minutes
```

---

# 29. Buffer Time

Optional buffer:

```text
15 minutes
```

between viewings.

Example:

```text
10:00–10:30 viewing
10:30–10:45 buffer
10:45–11:15 viewing
```

---

# 30. Travel Buffer

Future enhancement:

```text
Travel time between properties
```

can be calculated using:

```text
Property coordinates
```

and route/travel provider APIs.

MVP:

```text
Fixed buffer
```

---

# 31. Minimum Notice

Configurable:

```text
Minimum booking notice
```

Example:

```text
2 hours
```

Meaning:

```text
Current time + 2 hours
```

must be before the appointment start.

---

# 32. Maximum Booking Window

Configurable:

```text
30 days
```

Example:

```text
Customer cannot book more than 30 days ahead.
```

---

# 33. Booking Date Availability

Availability engine checks:

```text
Agent weekly availability
+
Blocked time
+
Existing confirmed viewings
+
Minimum notice
+
Maximum booking window
+
Company holidays
```

---

# 34. Slot Generation

Concept:

```text
Working hours
 ↓
Generate slots
 ↓
Remove blocked periods
 ↓
Remove booked periods
 ↓
Apply buffer
 ↓
Apply notice
 ↓
Return available slots
```

---

# 35. Slot Duration Configuration

Company setting:

```text
viewingDurationMinutes
```

Agent-specific override can be added later.

---

# 36. Slot Generation Example

Working:

```text
09:00–12:00
```

Duration:

```text
30 min
```

Slots:

```text
09:00
09:30
10:00
10:30
11:00
11:30
```

---

# 37. Existing Appointment

If:

```text
10:00–10:30
```

is booked:

```text
10:00
```

must not be returned.

---

# 38. Buffer Example

With 15-minute buffer:

```text
09:00–09:30
09:45–10:15
```

The availability engine must ensure appointments do not overlap the buffer.

---

# 39. Conflict Detection

Never rely only on:

```text
Frontend availability
```

The backend must re-check availability during booking.

---

# 40. Concurrency Problem

Example:

```text
Customer A sees 10:00
Customer B sees 10:00
A books
B books simultaneously
```

Only one booking must succeed.

---

# 41. Slot Locking

Use database transaction/locking strategy.

Possible:

```text
Transaction
+
Conflict query
+
Database constraint/locking
```

The exact implementation should be selected after testing PostgreSQL behavior.

---

# 42. Booking Transaction

Concept:

```text
BEGIN
 ↓
Check availability
 ↓
Lock/check conflicting appointments
 ↓
Create viewing
 ↓
COMMIT
```

If conflict:

```text
ROLLBACK
```

and return:

```text
SLOT_UNAVAILABLE
```

---

# 43. Booking API

Customer:

```text
GET /api/v1/properties/:id/availability
POST /api/v1/viewings
```

---

# 44. Availability API

Example:

```text
GET /api/v1/properties/:id/availability
  ?date=2026-08-20
```

Response:

```json
{
  "date": "2026-08-20",
  "timezone": "Asia/Muscat",
  "slots": [
    {
      "start": "09:00",
      "end": "09:30",
      "available": true
    }
  ]
}
```

---

# 45. Booking Request

Example:

```json
{
  "propertyId": "property-id",
  "agentId": "agent-id",
  "startAt": "2026-08-20T09:00:00",
  "endAt": "2026-08-20T09:30:00",
  "timezone": "Asia/Muscat",
  "notes": "Prefer morning"
}
```

The backend should determine/validate the assigned agent rather than trusting arbitrary client input.

---

# 46. Booking Response

Return:

```text
Viewing reference
Property
Date
Time
Agent
Status
```

Never return internal fields.

---

# 47. Customer Booking Flow

```text
Property page
 ↓
Book a Viewing
 ↓
Select date
 ↓
Load availability
 ↓
Select time
 ↓
Customer details/login
 ↓
Confirm
 ↓
Backend availability check
 ↓
Create viewing
 ↓
Success
```

---

# 48. Guest Booking

MVP decision:

```text
Allow guest enquiry/viewing request
```

if desired.

Guest fields:

```text
Name
Phone
Email
```

Then:

```text
Create/find customer
```

---

# 49. Authenticated Booking

If customer is logged in:

```text
Use customer profile
```

Allow editing:

```text
Phone
Preferred contact method
```

where appropriate.

---

# 50. Booking Confirmation

After successful booking:

```text
Viewing confirmed
```

Show:

```text
Reference
Property
Agent
Date
Time
Location
```

---

# 51. Confirmation Notifications

Send:

```text
Customer notification
Agent notification
```

Potential channels:

```text
Email
WhatsApp
SMS
In-app
```

depending on configured providers.

---

# 52. Reminder Notifications

Recommended:

```text
24 hours before
2 hours before
```

Exact timing should be configurable.

Do not send duplicate reminders.

---

# 53. Reminder Jobs

Use background queue:

```text
Viewing reminder job
```

Do not make the user-facing request wait for notification delivery.

---

# 54. Reminder Idempotency

Each reminder should have an identifier/state so retries do not create duplicate notifications.

---

# 55. Cancellation

Customer can cancel according to company policy.

Fields:

```text
cancelledBy
cancelledAt
cancellationReason
```

---

# 56. Cancellation Policy

Configurable:

```text
Customer can cancel up to X hours before
```

Example:

```text
2 hours before
```

---

# 57. Agent Cancellation

Agent/admin can cancel if:

```text
Property unavailable
Agent unavailable
Emergency
Company decision
```

Reason required.

---

# 58. Rescheduling

Flow:

```text
Existing viewing
 ↓
Reschedule
 ↓
Available slots
 ↓
Select new slot
 ↓
Conflict check
 ↓
Update appointment
 ↓
Record history
 ↓
Notify customer/agent
```

---

# 59. Reschedule History

Do not overwrite history without recording it.

Collection:

```text
viewing-status-history
```

can record status changes.

For full time-change history, use:

```text
viewing-change-history
```

if required.

---

# 60. Viewing History

Recommended fields:

```text
fromStartAt
fromEndAt
toStartAt
toEndAt
changedBy
reason
createdAt
```

---

# 61. Viewing Status History

Collection:

```text
viewing-status-history
```

Fields:

```text
viewing
fromStatus
toStatus
changedBy
reason
createdAt
```

---

# 62. Viewing Notes

Collection:

```text
viewing-notes
```

Types:

```text
customer_feedback
agent_note
follow_up
internal
```

Visibility must be controlled.

---

# 63. Customer Feedback

After completed viewing:

```text
Interested
Not interested
Needs follow-up
Considering
```

Optional free-text feedback.

---

# 64. Viewing Outcome

Recommended:

```text
interested
not_interested
follow_up_required
negotiating
no_show
unknown
```

---

# 65. Agent Outcome

Agent can record:

```text
Customer interest
Next action
Follow-up date
```

---

# 66. No-Show

If customer does not attend:

```text
status = no_show
```

Store:

```text
noShowBy = customer
```

If agent is absent:

```text
noShowBy = agent
```

---

# 67. No-Show Follow-up

Optional automatic task:

```text
Contact customer
```

or:

```text
Reschedule
```

---

# 68. Viewing Completion

Agent/admin action:

```text
Mark as completed
```

Optional:

```text
Outcome
Notes
Next follow-up
```

---

# 69. Agent Calendar

Agent portal should provide:

```text
Day
Week
Month
```

views.

MVP:

```text
Day + Week
```

may be sufficient.

---

# 70. Calendar Colors

Use semantic status:

```text
Confirmed
Pending
Completed
Cancelled
No-show
```

Do not rely only on color.

---

# 71. Calendar Event Detail

Show:

```text
Property
Customer
Time
Status
Contact
Notes
```

based on agent permissions.

---

# 72. Admin Calendar

Admin can filter by:

```text
Agent
Property
Location
Status
Date
```

---

# 73. Availability Management

Agent can manage:

```text
Working hours
Blocked periods
Leave
```

Admin can override agent availability.

---

# 74. Agent Availability Permissions

Recommended:

```text
Agent:
Manage own availability

Admin:
Manage all availability

Super Admin:
Manage all + settings
```

---

# 75. Company Holidays

Collection:

```text
company-holidays
```

Fields:

```text
name
date
startAt
endAt
enabled
```

A holiday should block availability according to company policy.

---

# 76. Property-Specific Availability

Some properties may require:

```text
Owner approval
Security access
Building access
```

Optional collection:

```text
property-viewing-rules
```

---

# 77. Property Viewing Rules

Possible fields:

```text
requiresConfirmation
minimumNoticeMinutes
allowedDays
allowedStartTime
allowedEndTime
```

---

# 78. Confirmation Mode

Property can use:

```text
instant
manual
```

MVP recommendation:

```text
manual confirmation
```

for properties where availability may be uncertain.

---

# 79. Instant Booking

Can be enabled when:

```text
Agent availability is reliable
Property access is guaranteed
```

---

# 80. Manual Confirmation Flow

```text
Customer requests
 ↓
requested
 ↓
Agent/admin reviews
 ↓
confirmed
```

---

# 81. Instant Booking Flow

```text
Customer selects slot
 ↓
Backend conflict check
 ↓
confirmed
```

---

# 82. Appointment Time Zone

Every viewing should store:

```text
timezone
```

even if currently all appointments are in:

```text
Asia/Muscat
```

---

# 83. UTC Storage

Database timestamps:

```text
UTC
```

Frontend:

```text
Localized
```

This prevents future timezone problems.

---

# 84. Daylight Saving

Oman does not currently use seasonal daylight-saving changes, but timezone-aware storage should still be used rather than manually adding offsets.

---

# 85. Booking Window

Settings:

```text
minimumNoticeMinutes
maximumBookingDays
```

Example:

```text
minimumNotice = 120
maximumBookingDays = 30
```

---

# 86. Slot Duration Settings

Company settings:

```text
defaultViewingDuration
defaultBufferDuration
```

---

# 87. Agent Overrides

Future:

```text
agentViewingDuration
agentBufferDuration
```

Only add if operationally necessary.

---

# 88. Appointment Conflict Rules

Two viewings conflict when:

```text
same agent
AND
time ranges overlap
```

Also consider:

```text
same property
```

if the property cannot accommodate simultaneous viewings.

---

# 89. Property Conflict

Optional rule:

```text
Property cannot have two viewings at same time.
```

This is useful when:

```text
Owner occupied
Access controlled
Physical key required
```

---

# 90. Agent Conflict

Mandatory rule:

```text
Agent cannot have overlapping confirmed viewings.
```

---

# 91. Buffer Conflict

If buffer is configured:

```text
Viewing A
+
Buffer
```

must not overlap:

```text
Viewing B
```

---

# 92. Booking Race Condition

Backend must re-check:

```text
Agent conflict
Property conflict
Blocked time
```

inside the final booking transaction.

---

# 93. API Idempotency

Booking endpoint should support:

```text
Idempotency-Key
```

to prevent duplicate appointments caused by:

```text
Double click
Network retry
Mobile retry
```

---

# 94. Booking Rate Limit

Public booking API should have:

```text
Rate limiting
```

to prevent abuse.

---

# 95. Spam Protection

Viewing request should support:

```text
Bot protection
Honeypot
Rate limiting
CAPTCHA when required
```

---

# 96. Viewing API

Recommended:

```text
GET /api/v1/viewings
GET /api/v1/viewings/:id

POST /api/v1/viewings
PATCH /api/v1/viewings/:id

POST /api/v1/viewings/:id/confirm
POST /api/v1/viewings/:id/cancel
POST /api/v1/viewings/:id/reschedule
POST /api/v1/viewings/:id/complete
POST /api/v1/viewings/:id/no-show
```

---

# 97. Agent Availability API

```text
GET /api/v1/agents/:id/availability
POST /api/v1/agents/:id/availability
PATCH /api/v1/agents/:id/availability/:availabilityId
DELETE /api/v1/agents/:id/availability/:availabilityId
```

---

# 98. Blocked Time API

```text
GET /api/v1/agents/:id/blocked-times
POST /api/v1/agents/:id/blocked-times
PATCH /api/v1/agents/:id/blocked-times/:id
DELETE /api/v1/agents/:id/blocked-times/:id
```

---

# 99. Availability Service

Recommended:

```text
services/viewings/
├── viewing.service.ts
├── availability.service.ts
├── slot-generation.service.ts
├── booking.service.ts
├── conflict.service.ts
├── reminder.service.ts
├── cancellation.service.ts
├── rescheduling.service.ts
└── viewing-notification.service.ts
```

---

# 100. Availability Algorithm

Conceptual:

```text
Input:
property
agent
date

1. Load company settings
2. Load agent weekly availability
3. Load company holidays
4. Load agent blocked times
5. Load existing appointments
6. Load property-specific restrictions
7. Generate candidate slots
8. Remove invalid slots
9. Apply minimum notice
10. Apply maximum booking window
11. Apply duration
12. Apply buffer
13. Return available slots
```

---

# 101. Slot Generation Rules

A slot is valid only if:

```text
slotStart >= availabilityStart
slotEnd <= availabilityEnd
```

and:

```text
slot does not overlap blocked time
slot does not overlap appointment
slot satisfies notice
slot satisfies booking window
```

---

# 102. Booking Transaction

Recommended:

```text
BEGIN

Validate request
Validate property
Validate customer
Resolve agent
Validate slot
Check conflicts
Create viewing
Create status history
Create CRM activity

COMMIT
```

Notifications should normally be queued after the successful transaction.

---

# 103. Failed Booking

If conflict occurs:

```text
HTTP 409
```

Example code:

```text
VIEWING_SLOT_UNAVAILABLE
```

Frontend:

```text
Refresh available slots
```

---

# 104. Cancellation Conflict

A cancelled appointment no longer blocks the slot.

Status:

```text
cancelled
```

must be excluded from active conflict queries.

---

# 105. Reschedule Transaction

Concept:

```text
BEGIN
 ↓
Lock/check current viewing
 ↓
Validate new slot
 ↓
Check conflict
 ↓
Update time
 ↓
Create history
 ↓
COMMIT
```

---

# 106. Notification Queue

Notifications should not block:

```text
Booking response
```

Use:

```text
Redis/BullMQ
```

or another reliable job queue.

---

# 107. Notification Events

```text
viewing.requested
viewing.confirmed
viewing.rescheduled
viewing.cancelled
viewing.reminder_due
viewing.completed
viewing.no_show
```

---

# 108. Reminder Scheduling

On confirmation:

```text
Create reminder jobs
```

For example:

```text
24h reminder
2h reminder
```

If viewing is cancelled:

```text
Cancel reminder jobs
```

---

# 109. Reminder Failure

Retry notification delivery.

Do not retry indefinitely.

Use:

```text
Maximum retry count
Backoff
Dead-letter handling
```

---

# 110. Calendar Integration

Future:

```text
Google Calendar
Microsoft Outlook
Apple Calendar
```

MVP can provide:

```text
ICS calendar file
```

without requiring account synchronization.

---

# 111. ICS

After confirmation:

```text
Add to calendar
```

can generate:

```text
.ics
```

with:

```text
Title
Start
End
Location
Description
```

---

# 112. External Calendar Sync

If implemented later:

```text
Company/agent connects calendar
 ↓
External busy periods
 ↓
Availability engine
```

Only synchronize necessary free/busy information where possible.

---

# 113. External Calendar Security

Use:

```text
OAuth
Encrypted tokens
Least privilege scopes
Token refresh
Disconnect
```

Never store raw passwords.

---

# 114. Customer Calendar

Customer can:

```text
Add to Google Calendar
Download ICS
```

---

# 115. Viewing Location

Depending on property privacy:

```text
Exact address
Approximate location
Office meeting point
```

The booking confirmation must respect property location visibility rules.

---

# 116. Customer Reminder Content

Should include:

```text
Viewing reference
Property
Date
Time
Location
Agent
Contact method
Cancel/reschedule option
```

---

# 117. Agent Reminder Content

Include:

```text
Viewing reference
Customer
Property
Date
Time
Contact
Notes
```

---

# 118. Reminder Privacy

Do not include unnecessary sensitive information in:

```text
Push notification
Email subject
SMS preview
```

---

# 119. Customer Portal

Customer should see:

```text
Upcoming viewings
Past viewings
Cancelled viewings
```

---

# 120. Customer Actions

Depending on policy:

```text
View details
Reschedule
Cancel
Add to calendar
Contact agent
```

---

# 121. Agent Portal

Agent should see:

```text
Today's viewings
Upcoming
Completed
Cancelled
No-shows
```

---

# 122. Admin Portal

Admin should see:

```text
All viewings
Calendar
Agent filter
Property filter
Status filter
Date filter
```

---

# 123. Viewing Filters

Recommended:

```text
Date
Agent
Property
Location
Status
Type
```

---

# 124. Viewing Search

Search by:

```text
Viewing reference
Customer name
Phone
Property reference
```

---

# 125. Viewing Analytics

Track:

```text
Requested
Confirmed
Cancelled
Completed
No-show
```

---

# 126. Conversion Analytics

Track:

```text
Viewing
 ↓
Follow-up
 ↓
Negotiation
 ↓
Conversion
```

This connects viewing data with CRM.

---

# 127. Viewing-to-Lead Relationship

Every viewing should normally reference:

```text
lead
```

where the appointment originated from a lead.

---

# 128. Customer-Only Viewing

If guest booking is allowed:

```text
Viewing
```

should still create or associate:

```text
customer
lead
```

for CRM continuity.

---

# 129. Viewing Data Retention

Define retention for:

```text
Appointments
Customer details
Notes
Calendar records
Notification logs
```

according to business/legal requirements.

---

# 130. Audit Trail

Record:

```text
Created
Confirmed
Rescheduled
Cancelled
Completed
No-show
Declined
```

with:

```text
actor
timestamp
reason
```

---

# 131. Viewing Permissions

## Customer

```text
Own viewings only
```

## Agent

```text
Assigned/relevant viewings
Own availability
```

## Admin

```text
All company viewings
All agent availability
```

## Super Admin

```text
All + configuration
```

---

# 132. Security

Protect:

```text
Customer contact information
Private property addresses
Agent schedules
Internal notes
Calendar integrations
```

Use:

```text
RBAC
Authorization checks
Rate limiting
Audit logs
```

---

# 133. Definition of Done

```text
[ ] Viewing collection
[ ] Viewing reference
[ ] Viewing statuses
[ ] Agent availability
[ ] Blocked time
[ ] Company holidays
[ ] Slot generation
[ ] Minimum notice
[ ] Maximum booking window
[ ] Viewing duration
[ ] Buffer time
[ ] Conflict detection
[ ] Transaction-safe booking
[ ] Idempotency
[ ] Confirmation
[ ] Cancellation
[ ] Rescheduling
[ ] Completion
[ ] No-show
[ ] Viewing history
[ ] Notifications
[ ] Reminders
[ ] Customer portal
[ ] Agent calendar
[ ] Admin calendar
[ ] ICS
[ ] API
[ ] Security
[ ] Audit
[ ] Tests
```

---

# 134. Recommended Implementation Order

```text
1. Viewing model
2. Status model
3. Agent availability
4. Blocked times
5. Company holidays
6. Slot generation
7. Conflict service
8. Availability API
9. Booking API
10. Transaction/locking
11. Confirmation
12. Cancellation
13. Rescheduling
14. Completion/no-show
15. CRM activity integration
16. Notifications
17. Reminder queue
18. Customer portal
19. Agent calendar
20. Admin calendar
21. ICS
22. Analytics
23. Security
24. Tests
```

---

# 135. Next Document

```text
36-authentication-and-rbac-specification.md
```

It should define:

```text
Authentication
Customer accounts
Agent accounts
Admin accounts
Super Admin
Roles
Permissions
Permission matrix
Session management
Password security
Email verification
Password reset
MFA
Login protection
Authorization
Payload access control
Next.js route protection
API authorization
Audit logging
Account suspension
```
