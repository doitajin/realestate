# Property Listing Module — Modules & Fields

**Project:** Single-Company Real Estate Listing Portal  
**Market:** Oman  
**Scope:** Property listing modules and fields only

This document contains sections **13–43** from the master specification, covering the property listing domain from the core property structure through property agent assignment.

---

## 13. Property Listing — Core Structure

```text
Property
├── Basic Information
├── Classification
├── Purpose
├── Pricing
├── Location
├── Geographic Data
├── Property Details
├── Areas
├── Rooms
├── Amenities
├── Features
├── Utilities
├── Media
├── Documents
├── Project
├── Developer
├── Agent Assignment
├── Availability
├── SEO
├── Publishing
├── Leads
├── Enquiries
├── Viewings
└── History
```

## 14. Property Identity Fields

```text
id
property_reference
external_reference
slug
title
short_title
description
short_description
internal_title
```

`property_reference` must be unique.

Example:
```text
PROP-000123
```

## 15. Property Classification

```text
purpose
property_type
property_subtype
listing_category
listing_source
ownership_type
property_condition
```

Purpose:
```text
sale
rent
lease
```

Configurable property types:
```text
Apartment
Villa
Townhouse
Penthouse
Studio
Duplex
Office
Retail
Shop
Warehouse
Showroom
Building
Land
Farm
Commercial Property
Residential Property
```

## 16. Property Status

```text
status
publication_status
availability_status
verification_status
```

Possible operational states:
```text
draft
pending_review
approved
published
reserved
sold
rented
leased
withdrawn
archived
```

Keep separate workflow/status fields where required.

## 17. Pricing Fields

Property listings must **not store an independent currency configuration**.

Currency is a **global system setting** and applies consistently across the entire website/platform.

Property price fields:

```text
price
price_period
price_type
original_price
minimum_price
deposit_amount
service_charge
maintenance_fee
hoa_fee
commission_amount
commission_type
```

### Currency Architecture

Do **not** store:

```text
property.currency
```

as a separately configurable property field.

Instead:

```text
System Settings
    ↓
Default Currency
    ↓
All Property Listings
    ↓
All Prices / Pricing UI
```

Example:

```text
System Settings:
Currency = OMR

Property A:
250 / month

Property B:
120,000

Property C:
850,000
```

All property prices are interpreted and displayed using the system currency.

### System Currency Settings

Currency belongs in:

```text
/admin/settings
```

Recommended system fields:

```text
default_currency_code
default_currency_name
default_currency_symbol
currency_position
currency_decimal_places
currency_thousand_separator
currency_decimal_separator
```

Example:

```text
default_currency_code = OMR
default_currency_name = Omani Rial
default_currency_symbol = ر.ع.
currency_position = before
currency_decimal_places = 3
```

The currency configuration is global and should be used by:

```text
Property Listings
Property Search
Property Details
Property Cards
Customer Portal
Agent Portal
Admin Portal
Super Admin
Lead/CRM Pricing
Reports
Invoices if added later
Marketing Pages
SEO Structured Data
```

### Currency Changes

Changing the system currency is a **high-impact system configuration change**.

The system should:

```text
Require Super Admin permission
Audit the change
Display a confirmation
Warn that the setting affects all displayed prices
```

Do not silently change the interpretation of existing stored amounts.

### Important Monetary Rule

The database should store monetary values as numeric/decimal values without embedding the currency into each property record when the platform has one global currency.

Example:

```text
price = 125000.000
```

The application obtains the currency from:

```text
System Settings
```

and renders:

```text
OMR 125,000.000
```

or the configured currency format.

### Rent Periods

Rent period remains property-level:

```text
daily
weekly
monthly
quarterly
half_yearly
yearly
```

### Price Types

```text
fixed
negotiable
on_request
```

### Commission

Commission fields are restricted internal fields:

```text
commission_amount
commission_type
```

If multi-currency support is introduced in the future, it must be implemented as a separate financial architecture rather than by adding an arbitrary currency selector to individual property listings.

## 18. Location Fields

```text
country
governorate
wilayat
city
area
neighborhood
street
building_name
building_number
floor_number
unit_number
postal_code
landmark
address_line
```

## 19. Geographic Fields

PostGIS:
```text
latitude
longitude
location_point
```

Optional:
```text
map_zoom
location_accuracy
```

Use PostGIS `POINT`/geography for spatial queries.

Private property coordinates must not be publicly exposed where restricted.

## 20. Property Size Fields

```text
built_up_area
carpet_area
saleable_area
plot_area
land_area
balcony_area
terrace_area
```

Units:
```text
sqm
sqft
```

Recommended internal standard:
```text
sqm
```

## 21. Residential Fields

```text
bedrooms
master_bedrooms
bathrooms
guest_bathrooms
living_rooms
dining_rooms
kitchens
maid_rooms
maid_bathrooms
study_rooms
storage_rooms
laundry_rooms
parking_spaces
```

## 22. Commercial Fields

```text
office_rooms
retail_area
warehouse_area
showroom_area
parking_spaces
loading_bays
ceiling_height
power_capacity
```

Only display fields relevant to the selected property type.

## 23. Land Fields

```text
plot_area
plot_number
land_use
zoning
frontage
depth
road_width
number_of_roads
corner_plot
buildable_area
far
allowed_floors
```

Land use:
```text
residential
commercial
industrial
agricultural
mixed_use
```

## 24. Building Fields

```text
number_of_floors
number_of_units
number_of_parking_spaces
year_built
building_condition
elevator_count
```

## 25. Construction Fields

```text
year_built
year_renovated
construction_status
construction_quality
developer
architect
```

Construction status:
```text
ready
under_construction
off_plan
renovation
```

## 26. Furnishing

```text
furnishing_status
furnishing_description
```

Values:
```text
furnished
semi_furnished
unfurnished
```

## 27. Floor Information

```text
floor_number
total_floors
floor_plan_available
tower
building_block
```

## 28. Orientation & Views

```text
orientation
view_type
```

Orientation:
```text
north
south
east
west
north_east
north_west
south_east
south_west
```

Views:
```text
sea
mountain
garden
pool
city
street
community
park
```

Multiple views should be supported.

## 29. Features

Feature fields:
```text
id
name
slug
icon
category
arabic_name
english_name
status
sort_order
```

Examples:
```text
Balcony
Private Garden
Private Pool
Sea View
Mountain View
Walk-in Closet
Laundry Room
Storage
Maid's Room
Smart Home
Central AC
```

## 30. Amenities

Amenity fields:
```text
id
name
slug
icon
category
arabic_name
english_name
status
sort_order
```

Examples:
```text
Swimming Pool
Gym
Parking
Security
CCTV
Elevator
Children's Play Area
Clubhouse
Garden
BBQ Area
```

## 31. Utilities

```text
electricity
water
sewage
internet
gas
central_ac
```

Values:
```text
available
not_available
unknown
```

## 32. Legal / Ownership Fields

Restricted:
```text
ownership_type
title_deed_reference
municipality_reference
property_registration_number
owner_reference
legal_status
```

Sensitive legal identifiers must not be exposed publicly.

## 33. Availability

```text
available_from
available_to
occupancy_status
tenant_status
```

Values:
```text
vacant
occupied
available_soon
under_offer
reserved
```

## 34. Property Media

Relationship:
```text
property_media
```

Fields:
```text
id
property_id
media_id
media_type
is_primary
sort_order
caption
alt_text
```

Types:
```text
image
video
virtual_tour
floor_plan
document
brochure
```

## 35. Property Images

Support categories:
```text
Primary
Gallery
Exterior
Interior
Kitchen
Bedroom
Bathroom
Living Room
Garden
Pool
View
Amenities
```

Image fields:
```text
alt_text
caption
sort_order
width
height
thumbnail
optimized_url
```

## 36. Property Videos

```text
video_url
video_provider
thumbnail
duration
caption
```

Providers:
```text
YouTube
Vimeo
Self Hosted
```

## 37. Virtual Tour

```text
tour_url
tour_provider
thumbnail
```

## 38. Floor Plans

```text
title
file
floor
area
bedrooms
bathrooms
sort_order
```

## 39. Property Documents

Types:
```text
Brochure
Floor Plan
Title Document
Ownership Document
Inspection Report
Other
```

Access levels:
```text
public
customer
agent
manager
admin
super_admin
```

## 40. Project Module

Relationship:
```text
property.project_id
```

Project fields:
```text
id
reference
name
slug
short_description
description
developer_id
status
project_type
start_date
completion_date
handover_date
location_id
latitude
longitude
total_units
available_units
amenities
features
media
seo
publication_status
created_at
updated_at
```

Project statuses:
```text
planned
under_construction
completed
sold_out
```

## 41. Developer Module

Optional:
```text
id
name
slug
logo
description
website
phone
email
status
```

## 42. Property Agent Assignment

```text
property_id
agent_id
assignment_type
assigned_by
assigned_at
is_primary
```

Assignment:
```text
primary
secondary
```

## 43. Property Ownership

Optional:
```text
owner_id
owner_type
```

Owner types:
```text
individual
company
developer
```

Owner information is private.

---

# Global Currency Rule

Currency is a **system-level configuration**, not a property-level dynamic field.

```text
System Settings
      ↓
Global Currency
      ↓
All Property Modules
      ↓
All Property Prices
```

Therefore:

```text
Property.currency
```

must not be created as an independent property configuration field.

The Property Listing module consumes the global currency configuration from System Settings.

Only pricing-related values such as `price`, `deposit_amount`, `service_charge`, and `commission_amount` belong to the property/pricing domain.

# Dynamic Configuration Matrix

Not every property field should be hard-coded. The platform should distinguish between **fixed system fields** and **dynamically configurable fields**.

## Dynamic vs Fixed

| Module / Field Group | Dynamic? | Super Admin Controls |
|---|---:|---|
| Property Reference | No | Format/prefix settings |
| Title | No | Required/optional |
| Description | No | Required/optional |
| Slug | No | Slug rules |
| Purpose | Yes | Add/edit/deactivate values |
| Property Type | Yes | Add/edit/deactivate/reorder |
| Property Subtype | Yes | Add/edit/deactivate/reorder |
| Listing Category | Yes | Manage values |
| Listing Source | Yes | Manage values |
| Property Status | Controlled | Manage allowed workflow states |
| Publication Status | Controlled | Workflow configuration |
| Availability Status | Controlled | Manage allowed states |
| Verification Status | Controlled | Manage verification workflow |
| Currency | No — Global System Setting | Manage global currency in System Settings |
| Price Period | Yes | Manage periods |
| Price Type | Yes | Manage values |
| Country | Yes | Manage supported countries |
| Governorate | Yes | Manage locations |
| Wilayat | Yes | Manage locations |
| City | Yes | Manage locations |
| Area | Yes | Manage locations |
| Neighborhood | Yes | Manage locations |
| Property Size Units | Yes | Manage display units |
| Bedrooms | No | Validation/range |
| Bathrooms | No | Validation/range |
| Rooms | No | Validation/range |
| Amenities | Yes | Full CRUD |
| Features | Yes | Full CRUD |
| Feature Categories | Yes | Full CRUD |
| Amenity Categories | Yes | Full CRUD |
| Orientation | Yes | Manage values |
| View Type | Yes | Manage values |
| Furnishing Status | Yes | Manage values |
| Construction Status | Yes | Manage values |
| Land Use | Yes | Manage values |
| Zoning | Yes | Manage values |
| Ownership Type | Yes | Manage values |
| Property Condition | Yes | Manage values |
| Utilities | Controlled | Manage utility types |
| Media Types | Controlled | Manage allowed types |
| Document Types | Yes | Add/edit/deactivate |
| Document Access Levels | Controlled | Permission based |
| Project | Yes | Projects are managed entities |
| Developer | Yes | Developers are managed entities |
| Agent Assignment | No | Assignment rules configurable |
| SEO Fields | Controlled | Field defaults/configuration |
| Property Custom Fields | Yes | Full custom-field builder |

---

# Dynamic Configuration

## 1. Property Types

Super Admin must be able to manage property types without code changes.

Example:

```text
Apartment
Villa
Townhouse
Penthouse
Studio
Duplex
Office
Retail
Shop
Warehouse
Showroom
Building
Land
Farm
```

Actions:

```text
Create
Edit
Deactivate
Reactivate
Reorder
Translate
Assign Icon
Assign Category
```

Do not physically delete a property type that is already used by properties. Deactivate it instead.

---

## 2. Property Subtypes

Subtypes must depend on the selected property type.

Example:

```text
Apartment
├── Studio
├── 1 Bedroom
├── 2 Bedroom
├── 3 Bedroom
└── Penthouse
```

or:

```text
Commercial
├── Office
├── Retail
├── Warehouse
├── Showroom
└── Shop
```

Super Admin can create and manage these relationships.

---

## 3. Property Purpose

Manage:

```text
Sale
Rent
Lease
```

Each value can have:

```text
name
slug
arabic_name
english_name
status
sort_order
```

---

## 4. Property Status

Status is more sensitive than ordinary dynamic values.

Recommended configurable workflow states:

```text
Draft
Pending Review
Approved
Published
Reserved
Sold
Rented
Leased
Withdrawn
Archived
```

Super Admin can:

```text
Create State
Rename State
Deactivate State
Reorder State
Configure Allowed Transitions
```

System-critical states should be protected.

---

## 5. Status Transition Rules

Super Admin can configure allowed transitions.

Example:

```text
Draft
 ↓
Pending Review
 ↓
Approved
 ↓
Published
 ↓
Reserved
 ↓
Sold
```

Invalid transitions must be rejected server-side.

Example:

```text
Sold → Draft
```

should not be allowed unless a specific administrative workflow permits it.

---

## 6. Amenities

Amenities should be fully dynamic.

Fields:

```text
id
name
slug
arabic_name
english_name
icon
category_id
status
sort_order
```

Examples:

```text
Swimming Pool
Gym
Security
CCTV
Elevator
Children's Play Area
Clubhouse
Garden
BBQ Area
Parking
```

Super Admin can:

```text
Create
Edit
Deactivate
Reactivate
Delete when unused
Reorder
Change Icon
Translate
Assign Category
```

---

## 7. Amenity Categories

Dynamic categories:

```text
Building
Recreation
Security
Parking
Outdoor
Interior
Community
Utilities
```

Super Admin can create additional categories.

---

## 8. Property Features

Features should be fully dynamic.

Examples:

```text
Balcony
Private Garden
Private Pool
Sea View
Mountain View
Walk-in Closet
Laundry Room
Storage
Maid's Room
Smart Home
Central AC
```

Fields:

```text
id
name
slug
arabic_name
english_name
icon
category_id
status
sort_order
```

---

## 9. Feature Categories

Dynamic:

```text
Interior
Exterior
View
Technology
Lifestyle
Construction
Accessibility
```

Super Admin can add new categories.

---

## 10. Orientation

Recommended initial values:

```text
North
South
East
West
North East
North West
South East
South West
```

Super Admin can manage:

```text
Name
Arabic Name
English Name
Slug
Status
Sort Order
```

---

## 11. View Types

Dynamic values:

```text
Sea View
Mountain View
Garden View
Pool View
City View
Street View
Community View
Park View
```

Super Admin can add values.

---

## 12. Furnishing Status

Initial values:

```text
Furnished
Semi Furnished
Unfurnished
```

Manage dynamically:

```text
Label
Arabic Label
English Label
Status
Sort Order
```

---

## 13. Construction Status

Initial:

```text
Ready
Under Construction
Off Plan
Renovation
```

Can be expanded later.

---

## 14. Land Use

Initial:

```text
Residential
Commercial
Industrial
Agricultural
Mixed Use
```

Super Admin can add additional land-use classifications.

---

## 15. Zoning

Zoning should be dynamic because requirements may vary by municipality/project.

Fields:

```text
id
name
code
description
arabic_name
english_name
status
```

---

## 16. Ownership Type

Initial:

```text
Individual
Company
Developer
```

Additional values can be configured.

---

## 17. Property Condition

Recommended:

```text
New
Excellent
Good
Needs Renovation
Under Renovation
```

Super Admin can configure the list.

---

## 18. Utilities

Instead of hard-coding only:

```text
Electricity
Water
Sewage
Internet
Gas
Central AC
```

use a configurable utility registry.

Fields:

```text
id
name
slug
icon
status
sort_order
```

Each property can then store:

```text
property_id
utility_id
availability
details
```

---

## 19. Media Types

The core system should support:

```text
Image
Video
Virtual Tour
Floor Plan
Brochure
Document
```

Super Admin can control which media types are enabled.

Media processing rules should remain system-controlled.

---

## 20. Document Types

Document types should be dynamic.

Initial:

```text
Brochure
Floor Plan
Title Document
Ownership Document
Inspection Report
Other
```

Fields:

```text
id
name
slug
description
access_level
required
status
sort_order
```

---

## 21. Document Access

Access level can be configured:

```text
Public
Customer
Agent
Manager
Admin
Super Admin
```

However, actual access must still be validated by RBAC.

---

## 22. Location Hierarchy

Locations should be dynamic entities.

```text
Country
 ↓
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

Super Admin can:

```text
Create
Edit
Deactivate
Reorder
Merge where supported
Add Arabic name
Add English name
Add Coordinates
Add Description
Add Image
```

Existing property relationships must be protected when locations are changed.

---

## 23. Dynamic Property Custom Fields

This is an important requirement.

Super Admin should be able to create custom property fields without modifying the database schema every time.

Example:

```text
Field Name:
Ceiling Height

Field Key:
ceiling_height

Type:
Number

Unit:
Meters

Property Types:
Warehouse
Showroom
```

Another example:

```text
Field Name:
Beach Access

Field Key:
beach_access

Type:
Boolean

Property Types:
Villa
Apartment
```

---

## 24. Custom Field Types

Support:

```text
Text
Textarea
Number
Decimal
Boolean
Select
Multi Select
Radio
Checkbox
Date
Date/Time
Time
URL
Email
Phone
Currency
Measurement
Image
File
```

Do not allow arbitrary executable/code fields.

---

## 25. Custom Field Configuration

Each custom field can contain:

```text
id
name
key
description
field_type
status
required
default_value
placeholder
help_text
sort_order
unit
options
validation_rules
property_types
visibility
```

---

## 26. Custom Select Options

For a dynamic select:

```text
Field:
Parking Type
```

Options:

```text
Covered
Open
Basement
Street
Private Garage
```

Each option:

```text
label
value
arabic_label
english_label
status
sort_order
```

---

## 27. Conditional Fields

Custom fields should support conditional visibility.

Example:

```text
Property Type = Land
        ↓
Show:
Plot Number
Zoning
Frontage
Road Width
Land Use
```

Another:

```text
Property Type = Apartment
        ↓
Show:
Bedrooms
Bathrooms
Floor Number
Building
Elevator
```

Another:

```text
Property Type = Warehouse
        ↓
Show:
Warehouse Area
Ceiling Height
Loading Bays
Power Capacity
```

---

## 28. Required Field Rules

Required fields can depend on property type and purpose.

Example:

```text
Villa + Sale
```

requires:

```text
Price
Plot Area
Built-up Area
Bedrooms
Bathrooms
Location
Primary Image
```

Example:

```text
Land + Sale
```

requires:

```text
Price
Plot Area
Land Use
Location
```

---

## 29. Dynamic Validation Rules

Custom fields can define:

```text
min
max
min_length
max_length
regex
allowed_values
decimal_places
```

Example:

```text
Ceiling Height
Type: Decimal
Min: 1
Max: 30
Unit: Meter
```

Validation must run server-side.

---

## 30. Dynamic Field Visibility

Visibility can be configured for:

```text
Public
Customer
Agent
Manager
Admin
Super Admin
```

Example:

```text
Owner Reference
Visibility:
Admin + Super Admin
```

Example:

```text
Sea View
Visibility:
Public + Customer + Agent + Manager + Admin
```

---

## 31. Dynamic Property Forms

The property create/edit form should be generated from:

```text
Core Fields
+
Property Type
+
Purpose
+
Dynamic Fields
+
Conditional Rules
```

Example:

```text
Create Property
       ↓
Select Purpose
       ↓
Select Property Type
       ↓
Load Applicable Fields
       ↓
Apply Conditional Rules
       ↓
Render Form
```

---

## 32. Property Type Field Templates

Super Admin should be able to configure which fields belong to each property type.

Example:

```text
Villa
├── Bedrooms
├── Bathrooms
├── Plot Area
├── Built-up Area
├── Maid Room
├── Garden
├── Pool
└── Parking

Apartment
├── Bedrooms
├── Bathrooms
├── Floor
├── Built-up Area
├── Balcony
├── Elevator
└── Parking

Land
├── Plot Area
├── Land Use
├── Zoning
├── Frontage
├── Road Width
└── Allowed Floors

Warehouse
├── Warehouse Area
├── Ceiling Height
├── Loading Bays
├── Power Capacity
└── Parking
```

---

## 33. Dynamic Field Ordering

Super Admin can configure:

```text
Section
Field
Sort Order
Column Width
Visibility
Required
```

Example:

```text
Property Details
1. Bedrooms
2. Bathrooms
3. Built-up Area
4. Plot Area
5. Parking
```

---

## 34. Property Form Sections

Sections can also be configurable.

Initial sections:

```text
Basic Information
Classification
Pricing
Location
Property Details
Rooms
Areas
Amenities
Features
Utilities
Media
Documents
Project
Agent
Availability
SEO
Publishing
```

Super Admin can add custom sections if required.

---

## 35. Dynamic Labels & Localization

Every dynamic value should support:

```text
English
Arabic
```

For example:

```text
English:
Swimming Pool

Arabic:
مسبح
```

The internal key remains stable:

```text
swimming_pool
```

---

## 36. Dynamic Icons

For configurable:

```text
Amenities
Features
Property Types
Navigation
```

support:

```text
Icon
Icon Library Key
SVG reference where permitted
```

Do not allow arbitrary unsafe HTML/SVG uploads.

---

## 37. Dynamic Property Badges

Optional configurable badges:

```text
Featured
New
Hot
Premium
Exclusive
Price Reduced
Verified
Off Plan
Ready to Move
```

Fields:

```text
id
name
slug
icon
label
arabic_label
english_label
status
sort_order
```

Badge assignment:

```text
property_id
badge_id
```

---

## 38. Dynamic Property Categories

Optional categories:

```text
Luxury
Family
Investment
Commercial
Beachfront
Off Plan
Affordable
Premium
```

Super Admin can manage these categories.

---

## 39. Dynamic Search Filters

Search filters should be generated from active property fields.

Core filters:

```text
Purpose
Property Type
Location
Price
Bedrooms
Bathrooms
Area
```

Dynamic filters can include:

```text
Pool
Sea View
Furnished
Parking
Developer
Project
Custom Fields
```

Only fields marked:

```text
searchable = true
```

should appear in search.

---

## 40. Dynamic Sort Options

Core sort options:

```text
Newest
Price Low → High
Price High → Low
Area Small → Large
Area Large → Small
```

Optional:

```text
Featured
Most Viewed
Recently Updated
```

Sort options should be controlled by the application configuration.

---

## 41. Dynamic Property Alerts

Saved-search alerts can use dynamic fields.

Example:

```text
Customer wants:
Apartment
Muscat
2+ Bedrooms
≤ 500 OMR/month
Sea View
```

When a matching property is published:

```text
Property
 ↓
Search Matching
 ↓
Customer Alert
 ↓
Notification
```

---

## 42. Dynamic Property Type Configuration Example

```text
Property Type:
Villa

Enabled Fields:
✓ Bedrooms
✓ Bathrooms
✓ Plot Area
✓ Built-up Area
✓ Maid Room
✓ Garden
✓ Pool
✓ Parking
✓ Furnishing
✓ Orientation
✓ View Type

Disabled Fields:
✗ Warehouse Area
✗ Loading Bays
✗ Power Capacity
```

---

## 43. Dynamic Configuration Database Concept

Recommended conceptual structure:

```text
property_types
property_subtypes
property_purposes
property_statuses
property_amenities
amenity_categories
property_features
feature_categories
property_orientations
property_view_types
furnishing_types
construction_statuses
land_use_types
zoning_types
ownership_types
property_conditions
utility_types
document_types
property_badges
property_categories
custom_property_fields
custom_field_options
property_type_fields
property_field_conditions
property_field_validations
```

Property data then references these configuration records rather than hard-coded labels.

---

# Dynamic Configuration Rules

## Must Be Dynamic

```text
Property Types
Property Subtypes
Purposes
Amenities
Amenity Categories
Features
Feature Categories
Orientations
View Types
Furnishing Status
Construction Status
Land Use
Zoning
Ownership Type
Property Condition
Utilities
Document Types
Property Badges
Property Categories
Locations
Custom Property Fields
Custom Field Options
Property Type Field Mapping
Conditional Fields
Field Ordering
Field Visibility
Field Required Rules
Searchable Fields
```

## Should Be Controlled / System Defined

```text
Property ID
Property Reference
Created At
Updated At
Deleted At
Audit Fields
Workflow Engine
Authorization
Database Relationships
Booking Concurrency
Media Processing
Security Rules
```

## Can Be Configurable but Must Be Protected

```text
Property Statuses
Publication Workflow
Availability Statuses
Document Access Levels
SEO Configuration
Search Configuration
Required Field Rules
```

---

# Super Admin Dynamic Property Configuration UI

Recommended routes:

```text
/admin/property-settings

/admin/property-settings/types
/admin/property-settings/subtypes
/admin/property-settings/purposes
/admin/property-settings/statuses
/admin/property-settings/amenities
/admin/property-settings/features
/admin/property-settings/categories
/admin/property-settings/locations
/admin/property-settings/custom-fields
/admin/property-settings/badges
/admin/property-settings/documents
/admin/property-settings/units
```

## Custom Field Builder

```text
/admin/property-settings/custom-fields/create
```

Workflow:

```text
Create Field
 ↓
Choose Type
 ↓
Set Label
 ↓
Set Translation
 ↓
Set Validation
 ↓
Set Required
 ↓
Set Visibility
 ↓
Assign Property Types
 ↓
Set Searchable
 ↓
Set Sort Order
 ↓
Publish Configuration
```

---

# Important Architectural Rule

Dynamic configuration should **not** mean that everything is stored as unrestricted JSON.

Use structured tables/collections for:

```text
Property Types
Amenities
Features
Locations
Custom Fields
Options
Statuses
Categories
```

Use JSON only where it provides a clear advantage, such as:

```text
Custom Field Values
SEO configuration
Search filter snapshots
Flexible content blocks
```

The application must still validate dynamic values server-side.

---

# Recommended Property Module Architecture

```text
Property Core
    │
    ├── Property Type
    │      └── Dynamic Field Mapping
    │
    ├── Purpose
    ├── Status
    ├── Location
    ├── Pricing
    ├── Property Details
    │      └── Custom Field Values
    │
    ├── Amenities
    ├── Features
    ├── Media
    ├── Documents
    ├── Project
    ├── Developer
    ├── Agent
    ├── Availability
    ├── SEO
    └── History
```

This allows the Super Admin to expand the property system later without repeatedly modifying the core application code.
