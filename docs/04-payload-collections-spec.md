# Payload Collections Specification

This document defines the Payload CMS collection schemas for the Real Estate Listing Portal.

## 1. Core Collections

### Users
- **Purpose:** Manages authentication and user roles (Customer, Agent, Admin, Super Admin).
- **Fields:** name, email, password, role, profilePicture (relationship to Media).
- **Access:** RBAC based on user role.

### Properties
- **Purpose:** Core listing data.
- **Fields:** title, slug, referenceNumber, propertyType (relationship), status (workflow status), price, currency, bedrooms, bathrooms, area, location (relationship), assignedAgent (relationship), media (array of Media), amenities (array), seoFields.
- **Access:** Agents can edit assigned; Admins have full access; Public can read published.

### Media
- **Purpose:** Property assets, profile pictures.
- **Fields:** altText, caption, file storage configuration.

## 2. Master Data (Reference Collections)

### PropertyTypes
- **Fields:** name, slug (e.g., "apartment", "villa").

### Amenities
- **Fields:** name, icon.

### Locations (Hierarchy)
- **Fields:** name, parentLocation (recursive relationship), type (governorate/city/area).

## 3. Customer / CRM Collections

### Enquiries
- **Fields:** customer (relationship to User), property (relationship to Property), message, status (new, contacted, etc.), assignedAgent (relationship).

### ViewingRequests
- **Fields:** customer (relationship to User), property (relationship to Property), requestedDate, status, assignedAgent.

---
*Note: This is an initial draft. We will flesh out field types, validation, and hooks during implementation.*
