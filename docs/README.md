# Documentation

Two kinds of document live here, and it matters which one you are reading.

## Implementation reference — `docs/reference/`

Describes **what the code does today**, derived by reading `src/`. Start here. Where these disagree
with the numbered specifications, these are correct.

| Document | Covers |
|---|---|
| [01-architecture.md](reference/01-architecture.md) | Stack, repository map, runtime topology, rendering and routing model, request lifecycle, layering rules, env-gated capabilities, search architecture, deployment |
| [02-data-model.md](reference/02-data-model.md) | All 32 collections and 2 globals — purpose, key fields, non-obvious rules — plus reference formats and localization mechanics |
| [03-features.md](reference/03-features.md) | The feature catalogue by actor: public site, accounts, discovery, publication, agent onboarding, the three dashboards, reviews, notifications, AI, compliance, SEO and theming |
| [04-api-reference.md](reference/04-api-reference.md) | Every hand-written endpoint with method, auth requirement and request/response shape |
| [05-security-and-rbac.md](reference/05-security-and-rbac.md) | Roles, the role × feature matrix, row-level scoping, document-level access, authentication, MFA, secrets, transport, rate limiting, audit |
| [06-i18n.md](reference/06-i18n.md) | The three catalogues, locale routing, localizing data, placeholders, enums, Payload admin labels, copy conventions, RTL, gates |
| [07-search-and-ai.md](reference/07-search-and-ai.md) | Search parameters and query construction, geo search, preference matching, saved-search alerts, vector search, reviews, the AI assistant |
| [08-operations.md](reference/08-operations.md) | Every environment variable, local development, migrations and the poisoned dev history, media storage, health, testing, verification gates, deployment, runbooks |
| [09-known-gaps.md](reference/09-known-gaps.md) | What is unfinished, not wired, or knowingly fragile — with a suggested order of work |

## Audience-facing guides

Designed HTML documents, not Markdown. Both share one design system, are bilingual English / Arabic
with a language toggle and full RTL, and are single self-contained files — no build step, no
dependencies, no network access. Open them directly, or copy to `public/guide/index.html` to serve at
`/guide`.

| Document | Audience |
|---|---|
| [customer-guide.html](customer-guide.html) | **Property seekers.** A plain-language, visual guide to using the portal: creating an account, searching and filtering, the map, favourites and saved searches, sending an enquiry, booking a viewing, writing a review, account settings, privacy rights under the PDPL, becoming an agent, and a FAQ. |
| [platform-overview.html](platform-overview.html) | **Stakeholders and evaluators.** The complete feature list by area and by role, the role × access matrix, the technology stack with the reason for each choice, the architecture and its design principles, the quality and security posture, and an honest "what's next". |

Both are written for someone who has never seen the product — no jargon, no internal terminology, no
reference to collections or endpoints.

The customer guide's contact block in the footer is a **placeholder**: it points at the site's Contact
page rather than inventing a phone number. Replace it with the live values from **Admin → Site
Settings → Brand & Contact** before publishing.

### The gate that keeps them honest

Because these documents are bilingual, any visible string that escapes its `data-en` / `data-ar` pair
renders in **both languages at once** — the exact failure a bilingual document exists to prevent, and
not something you can spot by eye in a 70 KB file:

```bash
node scripts/verify-bilingual-docs.mjs
```

It checks that every visible string is localized or explicitly declared language-neutral, that the
English and Arabic halves are the same size, that every anchor resolves, that no remote resource is
loaded, and that the toggles exist.

**Writing one.** Wrap translated copy in a pair:

```html
<span data-en>Your privacy</span><span data-ar>خصوصيتك</span>
```

Use `data-both` for strings that are deliberately identical in both languages — technology names,
versions, code identifiers. It is exempt from translation but still has to be declared, so
"untranslated" is always a decision rather than an oversight:

```html
<td class="tech" data-both>Next.js 16</td>
```

The language switcher's own buttons are exempt by design: "English" and "العربية" are each labelled
in their own language. `<title>`, `<style>` and `<script>` are skipped.

Point the gate at a mutated copy (`node scripts/verify-bilingual-docs.mjs path/to/copy.html`) to
confirm it still catches what it claims to.

## Specifications — `docs/01`–`17`

The original numbered specifications, written before implementation: overview, requirements,
architecture, database schema, Payload CMS, API spec, auth/RBAC, and one document per module. They are
the design intent and are sometimes ahead of or behind the code. Useful for *why*; use
`docs/reference/` for *what*.

## Operational and audit documents

| Document | Purpose |
|---|---|
| [CICD.md](CICD.md) | Build, test and deploy pipeline |
| [SECURITY.md](SECURITY.md) | Security policy |
| [AGENTS.md](AGENTS.md) | Architecture and coding rules for contributors |
| [SITE_SETTINGS_AI_GUIDE.md](SITE_SETTINGS_AI_GUIDE.md) | Configuring the AI provider from the admin panel |
| [Central-AI-Configuration-Plan.md](Central-AI-Configuration-Plan.md) | The central-model design |
| [oman-regulatory-compliance-audit.md](oman-regulatory-compliance-audit.md) | PDPL compliance audit and the outstanding retention job |
| [i18n-localization-remediation-plan.md](i18n-localization-remediation-plan.md) | The i18n remediation plan |
| [collection-audit-report.md](collection-audit-report.md) | Collection-by-collection audit |
| [crm-review-2026-09-09.md](crm-review-2026-09-09.md) | CRM review |
| [db-schema-audit-2026-09-03.md](db-schema-audit-2026-09-03.md), [db-migration-state-2026-09-06.md](db-migration-state-2026-09-06.md) | Database audits |
| [16-customer-portal-phased-plan.md](16-customer-portal-phased-plan.md), [17-rating-management-module.md](17-rating-management-module.md) | Later module plans |

**Stale:** `i18n-hardcoded-audit.md` is a 120 KB snapshot from September 2025 and no longer reflects
the code. Treat it as historical.

## Browsable site

`docs/site/index.html` is a single self-contained page rendering the whole implementation reference
with navigation and search. Rebuild it after editing the Markdown:

```bash
node scripts/build-docs-site.mjs
```

No dependencies and no network access required.

## Conventions for these documents

- Describe behaviour, not aspirations. If something is unfinished, say so and link to
  [09-known-gaps.md](reference/09-known-gaps.md).
- Name the file that implements a claim, so a reader can verify it.
- Prefer tables to prose for anything enumerable.
- When you change a contract, update the reference in the same change.
