# Agent Portal — Modules & Functionalities

**Project:** Single-Company Real Estate Listing Portal  
**Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL/PostGIS + Redis

## 1. Purpose

The Agent Portal is an internal CRM/workspace for the company's real estate agents.

Agents are company employees/users, not external agencies.

The portal focuses on:
- Assigned properties
- Leads
- Customers
- Follow-ups
- Viewings
- Availability
- Notifications
- Performance

## 2. Agent Modules

```text
1. Authentication & Profile
2. Agent Dashboard
3. My Properties
4. Property Management
5. My Leads
6. Lead Details
7. Customer Management
8. Lead Activities
9. Follow-ups & Tasks
10. Viewing Calendar
11. Availability
12. Notifications
13. Communication
14. Documents
15. Performance & Reports
16. Agent Settings
```

## 3. Authentication & Profile

### Authentication
- Login
- Logout
- Password reset
- Change password
- Email verification
- Session management
- Account suspension
- Optional MFA

Account states:
```text
active
suspended
disabled
```

### Profile
- Name
- Profile photo
- Phone
- Email
- Preferred language
- Bio
- Job title
- Working hours
- Contact preferences

Admin-controlled fields:
```text
Role
Employee ID
Agent status
Permissions
Commission configuration
```

## 4. Agent Dashboard

Route:
```text
/agent
```

Display:
```text
New Leads
Uncontacted Leads
Open Leads
Today's Follow-ups
Today's Viewings
Upcoming Viewings
Overdue Follow-ups
Assigned Properties
```

The dashboard should act as a daily work queue, not only an analytics page.

## 5. My Properties

Route:
```text
/agent/properties
```

Agent sees assigned properties.

Display:
- Reference
- Title
- Type
- Sale/Rent
- Price
- Location
- Status
- Updated date
- Leads
- Upcoming viewings

Filters:
```text
Status
Purpose
Property Type
Location
Price
Project
```

## 6. Property Management

Depending on company permissions, agents can:
- View assigned properties
- Edit property information
- Edit descriptions
- Upload images
- Manage amenities
- Update property details
- Update availability
- Submit changes for approval

Recommended publishing workflow:

```text
Agent Edits
    ↓
Submit for Review
    ↓
Admin Approval
    ↓
Published
```

Agents should not automatically publish properties unless explicitly authorized.

## 7. Property Media

Agents may:
- Upload property images
- Reorder images
- Set primary image
- Delete images
- Add floor plans
- Add brochures

Admin controls:
```text
Maximum file size
Allowed file types
Maximum images
Approval requirements
```

## 8. My Leads

Route:
```text
/agent/leads
```

Agent sees assigned leads.

Lead table:
```text
Lead
Property
Source
Status
Priority
Created Date
Follow-up
```

Filters:
```text
Status
Priority
Property
Purpose
Source
Created Date
Follow-up Date
```

Sorting:
```text
Newest
Oldest
Priority
Follow-up
Last Activity
```

## 9. Lead Details

Route:
```text
/agent/leads/[id]
```

Display:
```text
Customer
Contact Details
Interested Property
Budget
Requirements
Lead Source
Status
Priority
Activities
Notes
Follow-ups
Viewings
```

## 10. Lead Status

Recommended workflow:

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

Alternative outcome:
```text
Lost
```

The backend must validate status transitions.

## 11. Lead Priority

```text
Low
Medium
High
Urgent
```

Admin can override priority.

## 12. Customer Management

Route:
```text
/agent/customers
```

Agent should normally see customers connected to assigned leads.

Display:
```text
Name
Phone
Email
Requirements
Budget
Preferred Locations
Interested Properties
Enquiries
Viewings
Activities
```

Agents should not automatically access every company customer.

## 13. Lead Activities

Supported activities:
```text
Call
WhatsApp
Email
Meeting
Note
Viewing
Follow-up
Status Change
```

Example timeline:
```text
10:30 AM — Called customer
12:00 PM — Customer requested 3BR villas
3:00 PM — Viewing scheduled
Tomorrow — Follow-up required
```

## 14. Call Logging

Agent can record:
```text
Call Outcome
Duration
Notes
Next Action
```

Outcomes:
```text
Answered
No Answer
Busy
Interested
Not Interested
Call Back
```

## 15. WhatsApp

MVP:
```text
Open WhatsApp
```

with a prefilled message.

Future:
```text
WhatsApp Business API
```

## 16. Email

Agent can:
- Email customer
- Use predefined templates
- Record communication
- View communication history

## 17. Follow-ups

Route:
```text
/agent/follow-ups
```

Create:
```text
Call Customer
Send Property Details
Follow Up After Viewing
Send Documents
Check Negotiation
```

Task fields:
```text
Title
Lead
Priority
Due Date
Time
Notes
Status
```

## 18. Follow-up Status

```text
Pending
In Progress
Completed
Cancelled
Overdue
```

## 19. Today's Tasks

Dashboard should provide:
```text
Today's Follow-ups
```

Quick actions:
```text
Call
WhatsApp
Complete
Reschedule
```

## 20. Overdue Follow-ups

Display:
```text
Customer
Lead
Property
Due Date
```

Actions:
```text
Complete
Reschedule
```

## 21. Viewing Calendar

Route:
```text
/agent/calendar
```

Views:
```text
Day
Week
Month
```

Display:
```text
Confirmed Viewings
Pending Viewings
Cancelled
Completed
```

## 22. Viewing Details

Agent sees:
```text
Customer
Property
Date
Time
Location
Customer Notes
Internal Notes
Status
```

## 23. Viewing Actions

Agent can:
```text
Confirm
Reschedule
Cancel
Complete
Mark No-Show
Add Notes
```

## 24. Viewing Completion

After a viewing, agent can record:
```text
Customer Attended
Customer Feedback
Interest Level
Next Action
Notes
```

Interest:
```text
Very Interested
Interested
Maybe
Not Interested
```

## 25. Agent Availability

Route:
```text
/agent/availability
```

Agent can configure:
```text
Day of Week
Start Time
End Time
Timezone
Enabled
```

## 26. Blocked Times

Agent can block:
```text
Leave
Meeting
Personal
Training
Other
```

Fields:
```text
Start
End
Reason
```

## 27. Booking Availability

The viewing service calculates:

```text
Agent Working Hours
-
Blocked Times
-
Existing Bookings
-
Company Holidays
-
Booking Buffer
```

The frontend must not calculate authoritative availability.

## 28. Agent Notifications

Notify agents about:
```text
New Lead
Lead Assigned
New Enquiry
Viewing Requested
Viewing Confirmed
Viewing Rescheduled
Viewing Cancelled
Follow-up Due
Follow-up Overdue
Property Approved
Property Changes Required
```

## 29. Notification Center

Route:
```text
/agent/notifications
```

Actions:
```text
Mark Read
Mark All Read
Open Lead
Open Property
Open Viewing
```

## 30. Communication Center

Optional route:
```text
/agent/communications
```

Can show:
```text
Recent Calls
WhatsApp
Emails
Customer Messages
```

For MVP, communication can remain inside the lead activity timeline.

## 31. Documents

Optional module.

Agent can access authorized:
```text
Property Brochures
Floor Plans
Property Photos
Marketing Documents
Customer Documents
Viewing Documents
```

Agents must not have unrestricted access to company documents.

## 32. Performance Dashboard

Route:
```text
/agent/performance
```

Metrics:
```text
Leads Received
Leads Contacted
Qualified Leads
Viewings
Completed Viewings
Conversions
Lost Leads
Response Time
```

## 33. Agent Conversion Funnel

```text
Leads
 ↓
Contacted
 ↓
Qualified
 ↓
Viewing
 ↓
Negotiation
 ↓
Converted
```

## 34. Response Time

Track:
```text
Lead Created
 ↓
First Agent Contact
```

Calculate:
```text
First Response Time
```

This is a useful KPI.

## 35. Agent Reports

Support:
```text
Daily
Weekly
Monthly
```

Admin should have broader company-level reporting.

## 36. Commission

Commission management should normally be Phase 2 unless specifically required for MVP.

Possible future flow:
```text
Deal
 ↓
Commission Rule
 ↓
Agent Commission
 ↓
Approval
 ↓
Payment Status
```

## 37. Agent Settings

Route:
```text
/agent/settings
```

Manage:
```text
Language
Notification Preferences
Email Notifications
WhatsApp Notifications
SMS Notifications
Timezone
Calendar Preferences
```

## 38. Agent Permissions

Typical permissions:
```text
Read assigned properties
Update assigned properties
Read assigned leads
Update assigned leads
Create activities
Create follow-ups
Manage own availability
Manage assigned viewings
```

Normally prohibited:
```text
Manage Users
Change Roles
View All Company Leads
View All Customers
Delete Audit Logs
Change System Settings
Publish without permission
```

## 39. Agent vs Admin

| Function | Agent | Admin |
|---|---:|---:|
| View assigned properties | Yes | Yes |
| Edit assigned properties | Yes | Yes |
| Publish property | Configurable | Yes |
| View assigned leads | Yes | Yes |
| View all leads | No | Yes |
| Assign leads | Limited | Yes |
| View assigned customers | Yes | Yes |
| View all customers | No | Yes |
| Manage viewing | Yes | Yes |
| Manage availability | Yes | Yes |
| Manage agents | No | Yes |
| Manage users | No | Yes |
| Manage CMS | Limited | Yes |
| System settings | No | Yes |
| Audit logs | No | Yes |

## 40. Agent Database Relationships

```text
User
 │
 ├── Assigned Properties
 │
 ├── Assigned Leads
 │       └── Customer
 │
 ├── Activities
 ├── Follow-ups
 ├── Viewings
 ├── Availability
 ├── Blocked Times
 └── Notifications
```

## 41. Agent API Modules

Recommended:
```text
/agent/dashboard
/agent/profile
/agent/properties
/agent/leads
/agent/customers
/agent/activities
/agent/follow-ups
/agent/viewings
/agent/availability
/agent/notifications
/agent/performance
```

## 42. Agent Dashboard Priority

```text
1. New Leads
2. Overdue Follow-ups
3. Today's Viewings
4. New Enquiries
5. Upcoming Viewings
6. Assigned Properties
7. Performance
```

## 43. MVP Agent Modules

```text
1. Authentication
2. Agent Profile
3. Dashboard
4. My Properties
5. My Leads
6. Lead Details
7. Lead Activities
8. Follow-ups
9. Customer Information
10. Viewing Calendar
11. Viewing Management
12. Availability
13. Notifications
14. Basic Performance
```

## 44. Phase 2

```text
Advanced Communication
Document Management
Advanced Analytics
Commission Management
Automated Lead Scoring
Advanced Customer Recommendations
```

## 45. Agent Definition of Done

```text
[ ] Authentication
[ ] Profile
[ ] Dashboard
[ ] Assigned Properties
[ ] Property Editing
[ ] Lead Management
[ ] Customer Information
[ ] Activities
[ ] Follow-ups
[ ] Viewing Calendar
[ ] Availability
[ ] Notifications
[ ] Basic Performance
[ ] RBAC
[ ] Data Isolation
[ ] Arabic/English
[ ] Responsive UI
[ ] Accessibility
[ ] API Tests
[ ] E2E Tests
```

## 46. Architectural Rule

The Agent Portal is **not another CMS**.

Use Payload CMS for:
```text
Content
Controlled CRUD
Property/content administration
Reference data
Publishing
```

Use the Next.js Agent Portal for:
```text
CRM workflows
Lead management
Daily operations
Viewing calendar
Follow-ups
Agent performance
```

Complex operations such as:
```text
Lead assignment
Viewing availability
Booking conflicts
Follow-ups
Notifications
```

should be implemented in application services rather than buried inside Payload hooks.

## 47. Recommended Implementation Order

```text
1. Authentication
2. Agent Profile
3. Dashboard
4. My Properties
5. My Leads
6. Lead Details
7. Activities
8. Follow-ups
9. Customer Information
10. Viewing Calendar
11. Viewing Management
12. Availability
13. Notifications
14. Performance
15. Arabic/RTL
16. Accessibility
17. Automated Testing
18. E2E Testing
```
