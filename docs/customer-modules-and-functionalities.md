# Customer Portal — Modules & Functionalities

**Project:** Single-Company Real Estate Listing Portal  
**Market:** Oman  
**Stack:** Next.js + Payload CMS + PostgreSQL/PostGIS + Redis

## 1. Customer Modules

1. Authentication
2. Customer Dashboard
3. Profile Management
4. Property Search
5. Map Search
6. Property Details
7. Favorites
8. Recently Viewed
9. Saved Searches
10. Property Alerts
11. Enquiries
12. Viewing Booking
13. Viewing Management
14. Notifications
15. Notification Preferences
16. Agent Communication
17. Property Sharing
18. Property Comparison
19. Property Recommendations
20. Customer Activity
21. Privacy & Account Management
22. Mobile Customer Experience

## 2. Authentication

### Registration
- Full name
- Email
- Oman mobile number
- Password
- Preferred language
- Preferred contact method

### Login
- Email/password
- Optional future phone OTP/social login

### Account Security
- Logout
- Email verification
- Forgot/reset password
- Change password
- Session management
- Account suspension
- Optional MFA

Account states:
```text
pending
active
suspended
disabled
```

## 3. Customer Dashboard

Route:
```text
/account/dashboard
```

Display:
- Favorites count
- Saved searches
- Active enquiries
- Upcoming viewings
- Unread notifications
- Recently viewed properties
- Recommended properties

Priority:
```text
Upcoming Viewing
Recent Enquiry
Saved Properties
Notifications
```

## 4. Profile Management

Route:
```text
/account/profile
```

Manage:
- Name
- Email
- Mobile
- Profile photo
- Language
- Contact preference
- Buy/rent preference
- Preferred locations
- Budget
- Property preferences

Actions:
- Edit
- Change password
- Verify email/phone
- Delete account

## 5. Property Search

Route:
```text
/properties
```

Filters:
- Sale/Rent
- Property type
- Location
- Project
- Price range
- Bedrooms
- Bathrooms
- Property area
- Plot area
- Furnishing
- Condition
- Amenities
- Features
- Featured/new

Sorting:
```text
Newest
Oldest
Price Low → High
Price High → Low
Area
Featured
```

Search state should be represented in URL parameters, for example:
```text
/properties?purpose=sale&propertyType=villa&location=muscat&minPrice=50000&maxPrice=150000&bedrooms=3
```

## 6. Map Search

Customers can:
- View properties on a map
- Search by location
- Search within radius
- Move map and refresh results
- Open property from marker
- Switch list/map
- Use clustering

Use:
```text
Viewport-based loading
Server-side spatial queries
Marker clustering
```

Map marker payload should be lightweight:
```text
id
latitude
longitude
price
type
slug
thumbnail
```

Always provide a list alternative to the map.

## 7. Property Details

Route:
```text
/properties/[slug]
```

Display:
- Gallery
- Title
- Reference
- Price
- Sale/Rent
- Property type
- Bedrooms
- Bathrooms
- Area
- Location
- Description
- Amenities
- Features
- Floor plans
- Project information
- Map
- Agent/contact
- Similar properties

Actions:
```text
Favorite
Enquire Now
Schedule Viewing
Share
```

## 8. Favorites

Route:
```text
/account/favorites
```

Actions:
- Add
- Remove
- View
- Enquire
- Book viewing

Database constraint:
```text
user_id + property_id = UNIQUE
```

## 9. Recently Viewed

Route:
```text
/account/recently-viewed
```

Recommended limit:
```text
20–50 properties
```

Logged-in users:
```text
Database
```

Anonymous users can optionally use cookies/local storage.

## 10. Saved Searches

Route:
```text
/account/saved-searches
```

Example:
```text
Sale
Villa
Muscat
OMR 80,000–150,000
3+ Bedrooms
```

Actions:
- Create
- Rename
- Edit filters
- Run search
- Enable/disable alerts
- Delete

## 11. Property Alerts

Flow:
```text
New Property
    ↓
Saved Search Matching
    ↓
Customer Notification
```

Channels:
```text
In-App
Email
WhatsApp
SMS
```

## 12. Enquiries

Customer submits:
```text
Property
Name
Phone
Email
Message
Preferred contact method
```

Flow:
```text
Customer
 ↓
Enquiry
 ↓
Lead
 ↓
Assigned Agent
```

## 13. My Enquiries

Route:
```text
/account/enquiries
/account/enquiries/[id]
```

Customer sees:
- Enquiry reference
- Property
- Date
- Customer-facing status
- Assigned contact
- Last update
- Related viewing

Recommended customer statuses:
```text
Submitted
Being Contacted
Viewing Scheduled
In Progress
Completed
Closed
```

Do not expose internal CRM notes, lead scoring, or private assignment history.

## 14. Viewing Booking

Primary flow:
```text
Property
 ↓
Schedule Viewing
 ↓
Select Date
 ↓
Load Availability
 ↓
Select Time
 ↓
Confirm
 ↓
Booking Confirmation
```

Customer can:
- Select date
- View available slots
- Select time
- Add notes
- Confirm booking
- Reschedule
- Cancel

## 15. Viewing Management

Route:
```text
/account/viewings
/account/viewings/[id]
```

Categories:
```text
Upcoming
Past
Cancelled
```

Display:
- Property
- Date
- Time
- Location
- Agent
- Status
- Instructions

Actions:
```text
Reschedule
Cancel
Add to Calendar
Contact Agent
```

Backend must enforce booking conflicts and concurrency. The browser must never be responsible for preventing double booking.

## 16. Viewing Status

```text
Requested
Pending Confirmation
Confirmed
Rescheduled
Cancelled
Completed
No Show
```

## 17. Viewing Notifications

Notify customer for:
- Booking requested
- Booking confirmed
- Rescheduled
- Cancelled
- Reminder
- Completed

Example reminders:
```text
24 hours before
1–2 hours before
```

Timing should be configurable.

## 18. Notification Center

Route:
```text
/account/notifications
```

Categories:
```text
Property
Enquiry
Viewing
Saved Search
Account
System
```

Actions:
- Mark read
- Mark all read
- Open related record
- Delete where appropriate

## 19. Notification Preferences

Customer controls:
```text
Email
WhatsApp
SMS
In-App
```

Categories:
```text
Viewing Updates
Enquiry Updates
Property Alerts
Saved Search Alerts
Marketing
```

Transactional notifications should remain enabled when required for service delivery.

## 20. Agent Communication

MVP:
```text
Call
WhatsApp
Email
Enquiry
```

Do not build a complete internal chat system unless required.

Future:
```text
In-App Messaging
```

## 21. Property Sharing

Support:
```text
WhatsApp
Facebook
X
Email
Copy Link
```

Always share the canonical property URL.

## 22. Property Comparison — Phase 2

Compare:
```text
Price
Property Type
Bedrooms
Bathrooms
Area
Location
Amenities
Furnishing
```

## 23. Recommendations — Phase 2

Use:
- Recently viewed
- Favorites
- Saved searches
- Preferred locations
- Budget
- Property type
- Bedrooms

Start with rule-based recommendations. Do not introduce ML infrastructure for MVP.

## 24. Customer Activity

Track:
```text
property_view
property_search
favorite_added
favorite_removed
saved_search_created
enquiry_submitted
viewing_started
viewing_booked
viewing_cancelled
```

Potential future uses:
- CRM
- Analytics
- Recommendations
- Lead scoring

## 25. Privacy & Data Isolation

Customer can:
- View personal data
- Update personal data
- Change password
- Manage preferences
- Request account deletion
- Manage sessions

Customer must never access:
```text
Other Customers
Other Customers' Enquiries
Other Customers' Viewings
Internal CRM Notes
Agent Notes
Internal Lead Scores
Admin Records
Audit Logs
Private Coordinates
Provider Credentials
```

## 26. API Architecture

Recommended customer API boundaries:
```text
/auth
/customer/profile
/customer/favorites
/customer/recently-viewed
/customer/saved-searches
/customer/enquiries
/customer/viewings
/customer/notifications
/customer/preferences
```

Public:
```text
/properties
/search
/projects
/locations
```

Do not expose raw Payload documents directly to the browser.

Use:
```text
Payload
 ↓
Application Service
 ↓
Sanitized Customer DTO
 ↓
Next.js
```

## 27. Customer Property DTO

Example:
```text
id
slug
title
price
currency
purpose
propertyType
bedrooms
bathrooms
area
location
images
amenities
features
```

Never include internal fields such as:
```text
internalNotes
leadScore
assignmentHistory
privateFields
```

## 28. Mobile Customer Experience

Mobile-first actions:
```text
Search
Filter
Map
Favorite
Enquire
WhatsApp
Call
Schedule Viewing
View Appointment
Notifications
```

Recommended navigation:
```text
Dashboard
Search
Favorites
Enquiries
Viewings
Notifications
Profile
```

## 29. Arabic / English

Support:
```text
English
Arabic
```

Arabic requirements:
- RTL
- Arabic UI
- Arabic property content
- Arabic locations
- Proper mixed Arabic/English handling

Use CSS logical properties:
```text
margin-inline
padding-inline
inset-inline
text-align: start
```

## 30. Oman-Specific Requirements

Primary currency:
```text
OMR
```

Phone format:
```text
+968 XXXXXXXX
```

Timezone:
```text
Asia/Muscat
```

## 31. Accessibility

Target:
```text
WCAG 2.2 AA
```

Requirements:
- Keyboard navigation
- Visible focus
- Accessible labels
- Correct headings
- Color contrast
- Accessible forms
- Accessible modals
- Screen-reader support

## 32. Customer Analytics

Track meaningful events:
```text
property_view
property_search
favorite_added
saved_search_created
enquiry_submitted
viewing_booked
viewing_cancelled
```

Do not send sensitive customer information unnecessarily to analytics services.

## 33. Conversion Funnel

```text
Property Impression
 ↓
Property View
 ↓
Favorite / Enquiry
 ↓
Lead
 ↓
Viewing
 ↓
Conversion
```

## 34. MVP Scope

Launch with:
```text
1. Registration/Login
2. Customer Profile
3. Customer Dashboard
4. Property Search
5. Property Filters
6. Map Search
7. Property Details
8. Favorites
9. Saved Searches
10. Recently Viewed
11. Enquiries
12. Viewing Booking
13. Viewing Management
14. Notifications
15. Notification Preferences
16. Arabic / English
```

## 35. Phase 2

```text
Property Comparison
Property Recommendations
Advanced In-App Messaging
Personalized Property Feed
Advanced Customer Preferences
Advanced Notification Automation
```

## 36. Definition of Done

```text
[ ] Authentication
[ ] Customer dashboard
[ ] Profile
[ ] Search
[ ] Filters
[ ] Map
[ ] Property details
[ ] Favorites
[ ] Recently viewed
[ ] Saved searches
[ ] Property alerts
[ ] Enquiries
[ ] Viewing booking
[ ] Viewing management
[ ] Notifications
[ ] Preferences
[ ] Arabic
[ ] English
[ ] Responsive
[ ] Accessibility
[ ] API authorization
[ ] Customer data isolation
[ ] Automated tests
[ ] E2E tests
```

## 37. Implementation Order

```text
1. Authentication
2. Customer Profile
3. Dashboard
4. Property Search
5. Property Listing
6. Property Details
7. Favorites
8. Recently Viewed
9. Saved Searches
10. Enquiries
11. Viewing Availability
12. Viewing Booking
13. Viewing Management
14. Notifications
15. Preferences
16. Arabic/RTL
17. Analytics
18. Accessibility
19. E2E Testing
```

## 38. Architectural Principle

The customer portal uses the shared:
```text
Next.js
Payload CMS
PostgreSQL
PostGIS
Redis
Object Storage
```

architecture.

However, customer-facing APIs must expose only customer-safe data.

The browser must never be trusted for:
```text
Authorization
Booking conflict prevention
Lead ownership
Property access
Role management
```

These rules must be enforced server-side.
