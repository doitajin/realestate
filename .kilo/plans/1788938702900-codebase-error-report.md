# Codebase Error Report

Date: 2026-09-09

## Scope

Report-only, read-only audit of the Next.js / Payload CMS application, including authentication, access control, property workflows, dashboard behavior, media storage, deployment configuration, and test setup.

Findings below are supported by source inspection. They are not executed exploits, live-data observations, or compiler output. Existing data and deployment configuration determine which scenarios currently occur.

No source files were changed during the audit. Implementation, migration, and rollout are outside the requested scope. This document records findings only and does not authorize fixes.

## High-Priority Findings

### 1. MFA Can Be Bypassed

Locations:

- `src/proxy.ts:132-133`
- `src/app/(dashboard)/[locale]/dashboard/mfa/page.tsx:25-48`
- `src/app/(dashboard)/[locale]/dashboard/admin/mfa/reset/route.ts:10-19`

The proxy trusts the `mfa_verified` cookie when its value equals the user ID, without a signature or session binding. A holder of a valid first-factor session can supply that value without completing MFA.

The MFA page also passes the existing TOTP secret to the client before verifying the second factor. Separately, the reset handler allows a password-authenticated administrator to disable MFA without second-factor verification.

Remediation direction: use server-validated, session-bound MFA proof; do not disclose an enrolled secret; require verified authorization for reset and re-enrollment.

### 2. Rejecting an Agent Application Activates the Applicant

Location: `src/collections/AgentApplications.ts:19-58`

The hook processes both approved and rejected applications, then sets the matching account to `role: 'agent', status: 'active'` before branching on approval. A rejected applicant can therefore receive active agent access. An existing account matching the application email can also have its role overwritten.

Remediation direction: activate accounts only in the approval branch and bind moderation to the intended applicant account.

### 3. Private Property Data Reaches the Browser

Locations:

- `src/components/property/PropertyDetail.tsx:326`
- `src/components/ListingAssistant.tsx:1,87-125`
- `src/app/(frontend)/[locale]/properties/[slug]/page.tsx:19-25`

The property detail component passes the full property record to the client-side `ListingAssistant`. The underlying Local API query bypasses field access controls. Staff-only fields such as internal notes, owner details, commissions, and restricted document URLs can consequently be serialized to the browser.

Filtering the assistant context inside the client component does not prevent disclosure: the original prop has already crossed the server/client boundary.

Remediation direction: construct an explicit public-safe object on the server and enforce appropriate field access before serialization.

### 4. Unpublished and Private Listings Are Accessible by Slug

Location: `src/app/(frontend)/[locale]/properties/[slug]/page.tsx:19-25`

The query filters only by slug. It neither enforces Payload access control nor requires `status: 'published'` and `visibility: 'public'`. An anonymous visitor who knows a slug can reach a nonpublic listing. The same unrestricted lookup supplies page metadata.

Remediation direction: enforce public visibility for both page rendering and metadata; keep any authorized preview behavior separate.

### 5. Custom APIs Bypass Record Ownership

Primary location: `src/app/api/reviews/[id]/route.ts:34-39,56-60`

PATCH and DELETE pass `user` but omit `overrideAccess: false`, and do not independently validate ownership. An authenticated customer can target another customer's review, including an approved review.

The same access-default problem occurs at:

- `src/app/api/agent/leads/[id]/route.ts:44-52,69-74`
- `src/app/api/agent/follow-ups/route.ts:75-80`
- `src/app/api/agent/availability/route.ts:63-68`

Passing `user` alone does not enforce Payload Local API permissions. The installed implementation defaults `overrideAccess` to `true`.

Remediation direction: enforce collection access and ownership on user-authorized operations. Reconcile availability owner-deletion behavior with the collection's existing deletion policy.

### 6. Public Review Responses Expose Protected Information

Location: `src/app/api/reviews/route.ts:26-40`

The public endpoint returns complete, populated review documents with access control bypassed. Responses can expose reviewer profiles, moderation notes, and related enquiry/viewing records rather than only public review content.

The privacy export has a related boundary problem at `src/app/api/privacy/export/route.ts:42-46,101-102`: owning an enquiry does not authorize export of the assigned agent's full populated user record.

Remediation direction: return explicit public/export objects with narrowly selected relationship fields instead of raw populated documents.

### 7. Partial Property Updates Can Unpublish Listings

Location: `src/hooks/property.hooks.ts:18-24`

`applyPropertyDefaults` runs on updates as well as creation. If an update omits these fields, it injects draft publication state, unverified status, OMR currency, and `featured: false`.

An update containing only a price or rating summary can therefore unpublish a listing and overwrite unrelated fields. The existing review-rating flow updates properties using only `ratingSummary` at `src/lib/reviewShared.ts:148-156`.

Remediation direction: apply creation defaults only on creation; preserve omitted fields during updates.

### 8. Staff Updates Can Replace the Actual Customer

Locations:

- `src/collections/Enquiries.ts:77-81`
- `src/collections/ViewingRequests.ts:121-125`

The hooks assign `customer = req.user.id` whenever the submitted data omits `customer`. A partial update by an agent, such as changing status or notes, can replace the actual customer with the acting agent.

This can remove the record from the real customer's scoped dashboard and send subsequent notifications to the wrong account.

Remediation direction: default ownership only on creation and explicitly authorize intentional reassignment.

### 9. Suspended Accounts Retain Existing Authenticated Access

Locations:

- `src/collections/Users.ts:337-350`
- `src/lib/auth.ts:15-35`
- `src/app/api/privacy/delete/route.ts:49-57`

Account status is checked during login, but existing authenticated requests are not rejected by the common authentication helper. The installed Payload JWT strategy validates the token/session without checking the application's account status.

The privacy-deletion handler disables the account without revoking sessions. Suspension or disabling therefore does not reliably terminate an already authenticated user's access.

Remediation direction: reject inactive accounts across custom and generated API boundaries and revoke sessions on suspension or disabling.

### 10. Session JWT Is Included in Response Headers

Location: `src/proxy.ts:161-162`

The proxy sets `Authorization` on the outgoing response, rather than only on the forwarded request. This exposes the HttpOnly cookie's token through same-origin response-header access and potentially response logging.

Remediation direction: keep authentication forwarding request-only and verify that responses never contain the session token.

## Functional and Deployment Findings

| Issue | Location | Trigger and effect |
| --- | --- | --- |
| Incomplete dashboard counts and charts | `src/app/(dashboard)/[locale]/dashboard/agent/page.tsx:58-120` | Aggregation uses at most 200 fetched records. Larger datasets produce incomplete results; database failures are converted into misleading empty results. |
| Historical records can hide current work | `src/app/(dashboard)/[locale]/dashboard/agent/calendar/page.tsx:24-42`; `src/app/(dashboard)/[locale]/dashboard/agent/follow-ups/page.tsx:29-48` | Ascending date order plus a 200-record cap can exclude current and future work after enough historical records accumulate. |
| Follow-ups disappear or appear in conflicting sections | `src/app/(dashboard)/[locale]/dashboard/agent/follow-ups/page.tsx:42-48` | Past-due `in_progress` and `overdue` tasks fit no section. Completed/cancelled tasks dated today or later can also appear in active sections. |
| Approval queue breaks the approve-to-publish flow | `src/app/(dashboard)/[locale]/dashboard/agent/page.tsx:78-86`; `src/components/ReviewProperty.tsx:53-57` | Approved properties disappear before publication. Two differently behaving buttons share the Approve label. Rejected records display actions that the endpoint rejects. |
| Follow-up action failures are not surfaced | `src/components/agent/FollowUpItem.tsx:26-37` | HTTP failures refresh the page without an error message; network failures are uncaught. The requested status change may not be saved. |
| Search filters disappear on tablets | `src/components/FilterPanel.tsx:95,114-120` | At default widths from 768px to 1023px, both the filter toggle and panel are hidden. |
| Private S3 URLs are unsigned | `src/storage/multiProviderS3Adapter.ts:81-87,241-245` | Generated URLs bypass the signed-download handler, causing access failures for private objects without an independently public delivery path. |
| CMS-configured image hosts are not allowed | `next.config.ts:71-94`; `src/storage/multiProviderS3Adapter.ts:70-87` | The image allowlist uses build environment variables, while media URLs use CMS storage settings. CMS-only storage configuration or a custom CDN can cause `next/image` host rejection. |
| Docker freezes the public server URL to localhost | `Dockerfile:36` | `NEXT_PUBLIC_SERVER_URL` is inlined during build. Runtime environment changes do not reliably correct generated links, redirects, or metadata. |
| Arabic project pages fetch English listings | `src/components/project/ProjectDetail.tsx:67-70` | Related properties are explicitly queried with locale `en`, even on an Arabic page. |

## Syntax Defect

Location: `src/payload-generated-schema.ts:103-104`

Font-name enum values contain unescaped single quotes, producing invalid TypeScript string literals.

This generated file is explicitly excluded from TypeScript in `tsconfig.json:33-39` and ESLint in `eslint.config.mjs:34`. No source import was found during the audit. Its invalid syntax alone does not establish that the application build fails.

## Validation Performed and Limitations

- Source and relevant installed-framework code were inspected to confirm access defaults, relationship population, authentication behavior, environment inlining, and client-prop serialization.
- Git status showed a clean working tree during the audit. No source changes were made.
- TypeScript and ESLint execution attempts were blocked by plan-mode permissions. No compiler or lint pass/fail result is claimed.
- No browser checks, production build, live exploit requests, or database-backed tests were executed.
- No secret environment values or database records were read.
- The review is not an exhaustive audit of every endpoint, plugin, migration, or collection field.

## Test Constraints

`vitest.setup.ts:4` loads the default `.env` without an isolated test-database guard. Several integration tests create, update, and delete records. They should not be treated as harmless read-only checks against an uncontrolled database.

The following test files have pure or mocked test bodies and are candidates for a separately authorized validation run:

- `tests/int/schemas.int.spec.ts`
- `tests/int/storageProviders.int.spec.ts`
- `tests/int/themeValidation.int.spec.ts`
- `tests/int/notification-templates.int.spec.ts`

These suites were not run. Their existing runner can still write cache or temporary files and loads the shared setup. They do not establish regression coverage for the security, dashboard, or workflow findings above.

Database-backed suites include `api.int.spec.ts`, `auth-verification.int.spec.ts`, `customer-viewings.int.spec.ts`, and `properties-rbac.int.spec.ts`. Playwright also starts or reuses an application server and writes reports or traces.

## Priority Summary

The most urgent findings are MFA bypasses, unintended agent activation, private-data exposure, ownership bypasses, and update hooks that silently alter ownership or publication state.

Any future implementation should validate these scenarios using isolated fixtures and negative authorization tests. Fixes, detailed implementation planning, migrations, and rollout remain outside this report-only request.
