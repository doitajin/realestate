# Frontend Redesign — daisyUI

Scope: all pages under `src/app/(frontend)/` and the components that serve them.

## Frontend Pages

### Auth (`(auth)`) - completed
- `login`
- `register`
- `forgot-password`
- `reset-password`
- `verify-email`

### Public / Marketing - completed
- `/` (home) *
- `about`
- `contact`
- `privacy`
- `terms`
- `become-an-agent`
- `agents` *
- `developers` *
- `developers/[slug]` *
- `projects` *
- `projects/[slug]` *
- `locations` *
- `locations/[slug]` *
- `favorites`

### Property Search & Detail - completed
- `properties` *
- `properties/search` *
- `properties/[slug]`

### Shell
- `(frontend)/layout.tsx`

## Components Used by Frontend

### Shell (from layout) - completed
- `Header`
- `Footer`
- `MaintenanceGate`
- `ExtensionHydrationFix`
- `ThemeInitScript`
- `Toast` (ToastProvider)
- `LogoutButton` (used in Header)
- `ThemeToggle`

### Home - completed
- `PropertyCard`
- `LocationCard`
- `EmptyState`
- `SearchBar`
- `Reveal`

### Cards / Listings - completed
- `AgentCard`
- `DeveloperCard`
- `ProjectCard`
- `ProjectEnquiryCard`

### Property Detail - completed
- `PropertyGallery`
- `PropertyActionTabs` → (`ViewingRequestForm`)
- `FavoriteButton`
- `ShareButtons`
- `ListingAssistant`
- `MobileEnquiryBar`
- `EnquiryForm`

### Project Detail - completed
- `ProjectGallery`
- `ProjectTimeline`
- `ProjectMobileBar`
- `ShareButtons`

### Search / Results - completed
- `PropertySearchResults` → `FilterPanel`, `Pagination`, `SortSelect`, `Skeleton`, `PropertyCard`, `EmptyState`

### Forms
- `FormField`
- `FormGrid` (auth)
- `SaveSearchForm`
- `ProfileForm` (account)

### Misc - completed
- `Pagination`
- `SortSelect`
- `Skeleton`
- `Icon`
- `PageHeader`
- `StatCard`

## Summary
- **22 frontend pages** (excluding API routes)
- **~35 components** (some shared with the dashboard)

## Redesign Notes
- Apply daisyUI 5 theme + design tokens consistently.
- Convert cards to daisyUI `card`, forms to `fieldset`/`label` + `input`/`select`/`textarea`, feedback to `alert`/`toast`, navigation to `navbar`/`menu`, etc.
- Keep dashboard components untouched unless instructed.
