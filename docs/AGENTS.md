# AGENTS.md — Real Estate Listing Portal

## Project

Build a **single-company real estate listing portal for Oman** using a modular-monolith architecture.
There are **no external real-estate agencies** in the product model. The company owns the property inventory and manages its own agents, leads, customers and viewings.

## Stack

- Next.js (App Router) + React + TypeScript
- Payload CMS
- PostgreSQL + PostGIS
- Redis for queues/cache where required
- S3-compatible object storage for media
- Docker for local/staging/production consistency
- Playwright for E2E testing
- Vitest/Jest-style unit/integration testing; use one test runner consistently
- Zod for application validation where appropriate

## Source of truth

Read the relevant numbered specification before implementing a feature. These documents are authoritative for the current project:

1. `01-project-overview.md`
2. `02-requirements.md`
3. `03-architecture.md`
4. `04-database-schema.md`
5. `05-payload-cms.md`
6. `06-api-specification.md`
7. `07-auth-rbac.md`
8. `08-property-module.md`
9. `09-search-module.md`
10. `10-lead-crm-module.md`
11. `11-viewing-booking-module.md`
12. `12-notification-module.md`
13. `13-frontend-ui-system.md`
14. `14-testing.md`
15. `15-development-roadmap.md`

If two specifications conflict, prefer the more implementation-specific document and flag the conflict before making a destructive architectural change.

## Core architecture rules

- Keep the application as a modular monolith unless there is a demonstrated need to split a service.
- Payload is the CMS/content and operational administration layer; it is not the entire business-logic layer.
- Put complex business rules in services, not giant Payload hooks.
- PostgreSQL is the source of truth for business data.
- PostGIS is used for geographic queries.
- Redis is not a source of truth.
- Store uploaded media in object storage, not on the application filesystem in production.
- Keep public DTOs separate from internal database/Payload documents.
- Never expose internal CRM notes, audit data, provider IDs, secrets or private fields to public clients.

## Product boundary

The system includes:

- Public property discovery
- Property details
- Projects and locations
- Customer accounts
- Favorites and saved searches
- Enquiries/leads
- Agent CRM
- Viewing availability and booking
- Notifications
- Admin/CMS operations
- English and Arabic/RTL

The system does not model:

- Independent agencies
- Multi-agency tenancy
- Agency subscriptions
- Agency billing

## Security rules

- Server/API authorization is authoritative; frontend hiding is not security.
- Prevent IDOR and mass-assignment vulnerabilities.
- Use secure HTTP-only sessions/cookies where appropriate.
- Never put secrets in client-side code or `NEXT_PUBLIC_*` variables.
- Validate all external input server-side.
- Enforce ownership/assignment rules at the API/database layer.
- Do not expose raw stack traces or sensitive data in production responses.
- Protect admin and super-admin access with strong authentication and MFA where supported.

## Database rules

- Use UUIDs for primary identifiers where specified by the database contract.
- Use foreign keys and database constraints for integrity.
- Add indexes based on actual query patterns.
- Use PostGIS spatial indexes for geographic searches.
- Use transactions for multi-record business operations.
- Viewing booking must be concurrency-safe: never rely on a client-side availability check alone.
- Do not manually alter production schema outside the migration process.

## Coding rules

- TypeScript strict mode.
- Avoid `any` unless explicitly justified.
- Prefer small, composable modules.
- Keep business logic out of UI components.
- Keep components accessible and responsive.
- Use semantic HTML.
- Use logical CSS properties for RTL support.
- Reuse shared validation and domain types.
- Do not introduce a new library when existing project capabilities solve the problem.
- Do not refactor unrelated modules while implementing a feature.

## Next.js rules

- Prefer Server Components for public, SEO-sensitive pages and server-side data fetching.
- Use Client Components only for interaction/state that requires them.
- Use URL search parameters as the source of truth for public property filters.
- Do not fetch large datasets to the browser merely to calculate dashboard aggregates.
- Use proper loading, empty, error and not-found states.
- Protect authenticated routes server-side.

## Payload rules

- Keep collection configuration modular under `src/collections/`.
- Centralize reusable access functions under `src/access/`.
- Keep reusable fields under `src/fields/` and blocks under `src/blocks/`.
- Use hooks for focused lifecycle behavior only.
- Use services for complex workflows.
- Do not make slow external API calls directly inside database lifecycle hooks; queue background work instead.
- Use draft/publish and localization where specified.

## Property rules

A property belongs to the company inventory. It can be assigned to an internal agent. Public visibility depends on publication status.

Typical lifecycle:

`draft → pending_review → approved → published → reserved/sold/rented → archived`

Do not publish incomplete inventory.

## Search rules

Support combinations of:

- Purpose
- Property type
- Location
- Price
- Bedrooms/bathrooms
- Area
- Amenities/features
- Project
- Map radius/bounds
- Keyword

Search results must be paginated and use indexed queries. Do not load the entire inventory into the browser.

## Viewing rules

Booking is a transactional operation:

1. Validate property and agent availability.
2. Re-check conflicts inside a transaction/appropriate lock.
3. Create the booking atomically.
4. Record history/audit information.
5. Queue notifications after persistence succeeds.

The system must prevent double booking under concurrent requests.

## Testing rules

Critical business logic requires automated coverage, especially:

- Authorization
- Property publication
- Lead status transitions
- Viewing availability
- Concurrent viewing booking
- Notification idempotency
- Search filtering

Every new feature should include appropriate unit/integration/E2E tests.

## Development workflow

For each feature:

1. Read the relevant specs.
2. Inspect existing implementation before creating new abstractions.
3. Plan the smallest coherent change.
4. Implement backend/data model first when required.
5. Implement UI against typed APIs/services.
6. Add tests.
7. Run lint/typecheck/tests/build as applicable.
8. Review security and authorization.
9. Update documentation only when the architecture or contract actually changed.

## Do not

- Do not invent fields or workflows that contradict the specifications.
- Do not add agencies or multi-agency functionality.
- Do not introduce microservices prematurely.
- Do not store production uploads locally.
- Do not bypass migrations.
- Do not trust client-side permissions.
- Do not implement booking as a simple non-transactional CRUD create.
- Do not expose Payload's privileged Local API directly to untrusted browsers.
- Do not silently change an established API/database contract.

## Definition of done

A feature is complete when it has:

- Correct implementation
- Server-side validation
- Authorization
- Appropriate tests
- Loading/empty/error UI states
- Responsive behavior
- Arabic/RTL consideration where applicable
- No obvious security regression
- Passing lint/typecheck/tests/build as applicable
