# Real Estate Listing Portal — Notification Architecture

**Project:** Single-Company Real Estate Listing Portal  
**Primary Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL + Redis/Queue  
**Document:** 37 — Notification Architecture  
**Version:** 1.0

---

## 1. Purpose

This document defines the notification system for:

```text
Customers
Agents
Admins
Super Admins
```

Notification channels:

```text
Email
WhatsApp
SMS
In-app
```

The system must be asynchronous, retryable, auditable, and provider-independent.

---

# 2. Notification Architecture

```text
Application Event
       │
       ▼
Notification Service
       │
       ▼
Notification Queue
       │
       ├── Email Worker
       ├── WhatsApp Worker
       ├── SMS Worker
       └── In-App Worker
              │
              ▼
         Delivery Provider
              │
              ▼
       Delivery Status
```

---

# 3. Core Principles

Notifications must be:

```text
Asynchronous
Retryable
Idempotent
Auditable
Template-based
Permission-aware
User-preference-aware
Provider-independent
```

---

# 4. Notification Events

Property:

```text
property.published
property.price_changed
property.status_changed
```

Lead:

```text
lead.created
lead.assigned
lead.reassigned
lead.status_changed
lead.follow_up_due
lead.converted
lead.lost
```

Viewing:

```text
viewing.requested
viewing.confirmed
viewing.rescheduled
viewing.cancelled
viewing.reminder_due
viewing.completed
viewing.no_show
```

Account:

```text
user.created
user.email_verification_required
user.password_changed
user.password_reset
user.account_suspended
user.role_changed
```

---

# 5. Notification Types

Recommended:

```text
transactional
operational
marketing
```

---

# 6. Transactional Notifications

Examples:

```text
Email verification
Password reset
Viewing confirmation
Viewing cancellation
```

These are essential system communications.

---

# 7. Operational Notifications

Examples:

```text
New lead
Lead assignment
Follow-up reminder
New viewing request
Agent schedule change
```

---

# 8. Marketing Notifications

Examples:

```text
New property alerts
Saved search matches
Promotions
Newsletter
```

Marketing notifications must respect:

```text
Consent
Unsubscribe preferences
Applicable regulations
```

---

# 9. Notification Channels

## Email

Best for:

```text
Confirmation
Detailed information
Receipts
Account security
```

## WhatsApp

Useful for:

```text
Lead communication
Viewing reminders
Customer updates
```

Subject to the selected WhatsApp provider/API and applicable messaging policies.

## SMS

Useful for:

```text
Time-sensitive reminders
OTP
Fallback communication
```

## In-App

Useful for:

```text
Agent dashboard
Customer dashboard
Internal alerts
```

---

# 10. Provider Abstraction

Do not hard-code a single provider into business logic.

Recommended:

```text
NotificationProvider
```

Methods:

```text
send()
getStatus()
handleWebhook()
```

Implement provider adapters:

```text
EmailProvider
WhatsAppProvider
SmsProvider
```

---

# 11. Email Provider

Possible providers:

```text
Amazon SES
Postmark
Resend
SendGrid
Mailgun
```

Select one provider for production.

---

# 12. WhatsApp Provider

Possible architecture:

```text
Official WhatsApp Business Platform
```

or an approved business messaging provider.

Do not design the application around unofficial WhatsApp automation.

---

# 13. SMS Provider

Provider should support:

```text
Oman delivery
International delivery if required
Delivery reports
Sender identity
```

Provider selection should be based on:

```text
Coverage
Cost
API reliability
Delivery reports
```

---

# 14. In-App Notification

Stored in:

```text
notifications
```

Fields:

```text
recipient
type
title
body
link
readAt
createdAt
```

---

# 15. Notification Collection

Recommended:

```text
notifications
```

Fields:

```text
id
recipient
channel
type
template
subject
payload
status
provider
providerMessageId
scheduledAt
sentAt
deliveredAt
failedAt
readAt
errorCode
errorMessage
attempts
createdAt
updatedAt
```

---

# 16. Notification Status

Recommended:

```text
queued
processing
sent
delivered
read
failed
cancelled
```

---

# 17. Email Status

Provider-specific statuses may include:

```text
accepted
sent
delivered
bounced
complained
failed
```

Normalize provider states into internal statuses.

---

# 18. WhatsApp Status

Possible normalized states:

```text
queued
sent
delivered
read
failed
```

---

# 19. SMS Status

Possible:

```text
queued
sent
delivered
failed
```

---

# 20. In-App Status

Use:

```text
unread
read
```

or:

```text
readAt = null
```

---

# 21. Notification Templates

Collection:

```text
notification-templates
```

Fields:

```text
name
event
channel
language
subject
body
variables
enabled
version
```

---

# 22. Template Examples

```text
lead-new-agent
viewing-confirmed-customer
viewing-confirmed-agent
viewing-reminder-customer
password-reset
email-verification
```

---

# 23. Template Localization

Support:

```text
English
Arabic
```

Use user:

```text
preferredLanguage
```

to determine template language.

---

# 24. Language Fallback

If Arabic template is missing:

```text
Fallback to English
```

Do not fail the notification entirely because a localized template is missing.

---

# 25. Template Variables

Example:

```text
{{customerName}}
{{propertyTitle}}
{{propertyReference}}
{{viewingDate}}
{{viewingTime}}
{{agentName}}
{{viewingReference}}
```

---

# 26. Template Safety

Do not allow arbitrary template execution.

Only approved variables should be available.

---

# 27. HTML Email

HTML emails should:

```text
Be responsive
Have plain-text fallback
Use accessible markup
Avoid excessive images
```

---

# 28. Email Subject

Keep concise.

Example:

```text
Viewing confirmed — PROP-00125
```

---

# 29. WhatsApp Templates

Where WhatsApp template messaging is required, use provider/platform-approved templates and variable placeholders.

Do not assume arbitrary free-form messages are available for every outbound scenario.

---

# 30. SMS Templates

Keep concise:

```text
Your viewing for [Property] is confirmed for [Date] at [Time].
```

Avoid exposing unnecessary personal information.

---

# 31. Notification Preferences

Customer settings:

```text
email
whatsapp
sms
inApp
```

and categories:

```text
viewings
propertyAlerts
marketing
```

---

# 32. Mandatory Notifications

Security/transactional notifications should generally not be disabled.

Examples:

```text
Password reset
Email verification
Security alert
Booking confirmation
```

---

# 33. Optional Notifications

Customer may control:

```text
New property alerts
Marketing
Promotions
```

---

# 34. Agent Preferences

Agent can configure:

```text
New lead
Lead reassignment
Viewing request
Viewing reminder
Follow-up reminder
```

---

# 35. Admin Preferences

Admin can configure:

```text
Unassigned lead
High-priority lead
System alert
Failed notification
```

---

# 36. Notification Event Flow

Example:

```text
Customer books viewing
 ↓
Viewing created
 ↓
Database transaction committed
 ↓
viewing.confirmed event
 ↓
Notification jobs created
 ↓
Queue
 ↓
Email/WhatsApp/SMS/In-App workers
```

---

# 37. Queue

Use a background queue such as:

```text
Redis + BullMQ
```

or another reliable job system.

---

# 38. Why Queue Notifications

Avoid making API response depend on:

```text
Email provider latency
WhatsApp provider latency
SMS provider latency
```

---

# 39. Queue Job

Example:

```text
notification.send
```

Payload:

```text
notificationId
channel
recipient
template
payload
```

---

# 40. Idempotency

Every notification job should have a unique:

```text
idempotencyKey
```

Example:

```text
viewing:VIEW-000123:reminder:24h:customer
```

This prevents duplicate notifications.

---

# 41. Retry Strategy

Retry temporary failures.

Example:

```text
Attempt 1
 ↓
30 seconds
 ↓
Attempt 2
 ↓
2 minutes
 ↓
Attempt 3
 ↓
10 minutes
```

Use exponential backoff with a maximum retry count.

---

# 42. Permanent Failure

Do not repeatedly retry:

```text
Invalid email
Invalid phone
Invalid template
Unauthorized provider request
```

Mark:

```text
failed
```

and log the reason.

---

# 43. Dead Letter Queue

Failed jobs after maximum retries should move to:

```text
dead-letter queue
```

for investigation/reprocessing.

---

# 44. Notification Logs

Store:

```text
event
channel
recipient
provider
providerMessageId
status
attempts
timestamps
error
```

---

# 45. Provider Webhooks

Providers may send:

```text
delivered
opened
clicked
bounced
failed
read
```

Webhook endpoint:

```text
POST /api/v1/webhooks/notifications/:provider
```

---

# 46. Webhook Security

Verify:

```text
Signature
Timestamp
Provider identity
```

Do not trust arbitrary webhook requests.

---

# 47. Webhook Idempotency

Provider webhook events may be delivered multiple times.

Store:

```text
providerEventId
```

and ignore duplicates.

---

# 48. Email Bounce

If email bounces repeatedly:

```text
Mark address as problematic
```

Do not continue sending unlimited messages.

---

# 49. Email Complaint

If provider reports complaint:

```text
Suppress marketing email
```

and review transactional requirements separately.

---

# 50. WhatsApp Opt-In

Store:

```text
whatsappOptIn
whatsappOptInAt
```

where required.

---

# 51. WhatsApp Opt-Out

Support:

```text
STOP
```

or the provider's supported opt-out mechanism where applicable.

Update:

```text
whatsappMarketingOptIn = false
```

---

# 52. SMS Opt-Out

Respect applicable:

```text
unsubscribe
```

requirements.

---

# 53. Marketing Consent

Store:

```text
marketingConsent
marketingConsentAt
marketingConsentSource
```

Do not assume that account creation equals marketing consent.

---

# 54. Consent Audit

Record:

```text
Granted
Withdrawn
Timestamp
Source
```

---

# 55. Notification Preferences Data

Possible structure:

```text
notification-preferences
```

Fields:

```text
user
emailEnabled
whatsappEnabled
smsEnabled
inAppEnabled
propertyAlerts
viewingUpdates
marketing
```

---

# 56. Channel Fallback

Optional:

```text
Primary channel fails
 ↓
Fallback channel
```

Example:

```text
SMS → Email
```

Only use fallback where business rules permit.

Do not create duplicate messages across multiple channels without intent.

---

# 57. Critical Viewing Reminder

For high-value reminders:

```text
WhatsApp
+
Email
```

may be used if consent/business rules permit.

---

# 58. New Lead Notification

Agent receives:

```text
New lead
Customer
Property
Source
Message
```

Action:

```text
Open lead
```

---

# 59. Lead Assignment Notification

When assigned:

```text
Lead assigned to you
```

Include:

```text
Lead reference
Customer
Property
Priority
```

---

# 60. Lead Reassignment

Notify:

```text
New agent
```

Optionally:

```text
Previous agent
```

according to company policy.

---

# 61. Viewing Request Notification

Agent receives:

```text
New viewing request
```

with:

```text
Property
Customer
Requested time
```

---

# 62. Viewing Confirmation

Customer:

```text
Viewing confirmed
```

Agent:

```text
Viewing confirmed
```

---

# 63. Viewing Rescheduled

Notify both:

```text
Customer
Agent
```

Include:

```text
Old time
New time
```

---

# 64. Viewing Cancellation

Notify relevant parties.

Include:

```text
Property
Original time
Cancellation reason
```

Avoid exposing internal reasons to customers if inappropriate.

---

# 65. Viewing Reminder

Customer:

```text
Your viewing is tomorrow at 10:00 AM.
```

Agent:

```text
Viewing tomorrow
```

---

# 66. Follow-up Reminder

Agent:

```text
Follow-up due for LEAD-000125
```

---

# 67. Unassigned Lead Alert

Admin:

```text
New lead requires assignment.
```

---

# 68. High-Priority Lead Alert

Admin/agent:

```text
High-priority lead received.
```

---

# 69. Security Notification

Customer:

```text
Your password was changed.
```

Admin:

```text
Admin role changed.
```

---

# 70. In-App Notification UI

Components:

```text
Notification bell
Unread badge
Notification list
Mark as read
Mark all as read
```

---

# 71. Notification Pagination

Use:

```text
cursor
```

or:

```text
page
```

with a sensible limit.

---

# 72. Notification Read State

API:

```text
POST /api/v1/notifications/:id/read
POST /api/v1/notifications/read-all
```

---

# 73. Notification API

Recommended:

```text
GET /api/v1/notifications
POST /api/v1/notifications/:id/read
POST /api/v1/notifications/read-all
GET /api/v1/notification-preferences
PATCH /api/v1/notification-preferences
```

Internal/admin:

```text
GET /api/v1/notifications/logs
```

---

# 74. Notification Service

Recommended:

```text
services/notifications/
├── notification.service.ts
├── notification-template.service.ts
├── notification-preference.service.ts
├── notification-queue.service.ts
├── notification-delivery.service.ts
├── notification-retry.service.ts
├── notification-webhook.service.ts
└── providers/
    ├── email.provider.ts
    ├── whatsapp.provider.ts
    └── sms.provider.ts
```

---

# 75. Notification Dispatcher

Central function:

```text
dispatchNotification(event)
```

Responsibilities:

```text
Resolve recipients
Resolve templates
Check preferences
Create notification records
Queue delivery
```

---

# 76. Recipient Resolution

Example:

```text
lead.created
 ↓
Resolve assignedAgent
 ↓
Create agent notification
```

Another:

```text
viewing.confirmed
 ↓
Resolve customer
 ↓
Resolve agent
 ↓
Create notifications
```

---

# 77. Notification Authorization

Do not allow users to manually send arbitrary system notifications to other users.

Only authorized workflows should generate notifications.

---

# 78. Notification Content Security

Sanitize dynamic content before inserting into:

```text
HTML
WhatsApp
SMS
```

---

# 79. Link Security

Notification links should point to:

```text
HTTPS
```

and require authorization when the destination is private.

---

# 80. Deep Links

Example:

```text
/dashboard/leads/LEAD-000125
/dashboard/viewings/VIEW-000125
/properties/3-bedroom-villa-al-mouj
```

---

# 81. Notification Analytics

Track:

```text
Queued
Sent
Delivered
Read
Clicked
Failed
```

where supported by the provider/channel.

---

# 82. Notification Metrics

Admin dashboard can show:

```text
Delivery rate
Failure rate
Email bounce rate
WhatsApp delivery rate
SMS delivery rate
```

---

# 83. Notification Cost Tracking

Optional.

Store:

```text
provider
channel
estimatedCost
currency
```

if provider pricing is available.

Useful for:

```text
SMS
WhatsApp
```

---

# 84. Notification Suppression

Suppress when:

```text
User opted out
Invalid destination
Duplicate event
Notification no longer relevant
Viewing cancelled
```

---

# 85. Reminder Cancellation

When appointment is:

```text
cancelled
rescheduled
```

old reminder jobs should be invalidated.

New reminders should be created for the new schedule.

---

# 86. Notification Scheduling

Support:

```text
sendNow
scheduledAt
```

---

# 87. Scheduled Notification

Example:

```text
Viewing at 10:00 tomorrow
 ↓
Schedule reminder at 10:00 today
```

---

# 88. Timezone-Aware Scheduling

Schedule according to:

```text
Viewing timezone
```

not server timezone.

---

# 89. Notification Worker

Worker flow:

```text
Fetch job
 ↓
Validate notification
 ↓
Check suppression
 ↓
Resolve provider
 ↓
Send
 ↓
Update status
 ↓
Handle retry/failure
```

---

# 90. Provider Timeout

Set provider request timeout.

Do not allow a worker to hang indefinitely.

---

# 91. Provider Circuit Breaker

Future enhancement:

```text
Provider repeatedly failing
 ↓
Temporarily stop requests
 ↓
Retry after cooldown
```

Useful at larger scale.

---

# 92. Multi-Provider Failover

Future:

```text
Primary email provider
 ↓
Failure
 ↓
Secondary provider
```

Only implement if reliability requirements justify the complexity.

---

# 93. Notification Template Versioning

Templates should have:

```text
version
```

When updated:

```text
New notifications use new version
```

Historical notification records retain enough information for auditing.

---

# 94. Template Preview

Admin should be able to preview:

```text
English
Arabic
Email
WhatsApp
SMS
```

with sample variables.

---

# 95. Template Testing

Test:

```text
Missing variable
Long customer name
Arabic content
Long property title
Special characters
```

---

# 96. Arabic Notification

Arabic messages should use:

```text
RTL-compatible formatting
```

and be tested on:

```text
Email
WhatsApp
SMS
```

---

# 97. SMS Character Limits

Arabic Unicode SMS may use different encoding/segment behavior.

Provider implementation should account for:

```text
Message length
Unicode segmentation
Cost per segment
```

---

# 98. Email Accessibility

Use:

```text
Readable font sizes
Alt text
Good contrast
Semantic headings
Accessible buttons
```

---

# 99. Notification Privacy

Do not include sensitive data in:

```text
Push previews
SMS
Email subjects
```

Examples to avoid:

```text
Full owner information
Internal CRM notes
Private property coordinates
```

---

# 100. Notification Data Retention

Define retention for:

```text
Notification logs
Provider payloads
Webhook events
Delivery metadata
```

Avoid storing provider payloads indefinitely.

---

# 101. Webhook Storage

Store minimal:

```text
providerEventId
notificationId
eventType
timestamp
processedAt
```

where possible.

---

# 102. Failure Monitoring

Alert administrators when:

```text
Provider failure rate exceeds threshold
Queue backlog grows
Dead-letter queue grows
```

---

# 103. Queue Monitoring

Track:

```text
Queue depth
Processing rate
Failed jobs
Retry count
Oldest queued job
```

---

# 104. Notification Definition of Done

```text
[ ] Notification collection
[ ] Templates
[ ] English
[ ] Arabic
[ ] Email
[ ] WhatsApp
[ ] SMS
[ ] In-app
[ ] Provider abstraction
[ ] Event dispatcher
[ ] Queue
[ ] Worker
[ ] Retry
[ ] Dead-letter handling
[ ] Idempotency
[ ] Webhooks
[ ] Delivery tracking
[ ] Preferences
[ ] Consent
[ ] Unsubscribe
[ ] Reminder scheduling
[ ] Notification logs
[ ] Analytics
[ ] Security
[ ] Privacy
[ ] Tests
```

---

# 105. Recommended Implementation Order

```text
1. Notification event definitions
2. Notification collection
3. Template model
4. English templates
5. Arabic templates
6. In-app notifications
7. Email provider
8. Queue
9. Email worker
10. Delivery status
11. Webhooks
12. Preferences
13. Viewing reminders
14. Lead notifications
15. WhatsApp integration
16. SMS integration
17. Retry/dead-letter handling
18. Analytics
19. Monitoring
20. Tests
```

---

# 106. Next Document

```text
38-api-specification.md
```

It should define:

```text
Public API
Authentication API
Property API
Search API
Location API
Lead/CRM API
Viewing API
Notification API
Customer API
Agent API
Admin API
Request schemas
Response schemas
Pagination
Filtering
Sorting
Errors
HTTP status codes
Authorization
Rate limits
Idempotency
Webhooks
API versioning
```
