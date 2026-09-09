# Security & Data-Breach Audit — Findings + Remediation Plan

## Scope
Static code-level security review of the realestate project (auth, API surface, XSS sinks, secrets, uploads, rate limiting). Read-only audit performed in plan mode; remediation requires an implementation-capable agent.

## Audit results — verified secure (no action needed)
- **Session/MFA chain** (`src/lib/auth.ts`, `src/lib/mfaSession.ts`): HMAC proof bound to uid+sid+secret, timing-safe compare, strict iat/exp window, session-row expiry checked. Uniform `authenticate()` across dashboards (fixed earlier in this repo).
- **Secrets in git**: `.env` is gitignored (`.gitignore:41`). `PublicEnvScript` exposes only an allowlist (`NEXT_PUBLIC_SERVER_URL`, `src/lib/runtimeEnv.ts:22`).
- **API surface**: all 36 API routes either public-by-design (enquiry/contact/review forms, validated by zod schemas) or guarded with `authenticate()` + `requireRole`. Owner checks on customer detail routes (`enquiries/[id]/page.tsx:89`, viewings, agent routes).
- **CSS injection sink** (`themeToCssVars`, `src/lib/siteSettings.ts:139`): font/vals escaped (`<` → `\3c `).
- **Media uploads** (`src/collections/Media.ts:21`): mimeTypes allowlist (image/pdf/video), create requires auth.
- **No secret logging**: grep for `console.*(apiKey|secret|password|token)` — clean.
- **Cookie flags**: `payload-token` Secure in prod, SameSite=Lax; MFA cookies httpOnly.

## Findings to remediate (ordered by severity)

### F1 — Unauthenticated AI endpoint (cost-abuse vector) — MEDIUM
`src/app/api/ai/assistant/route.ts:27` POSTs stream to paid LLM providers with no auth. Only protection is the proxy's in-memory IP rate limit (60/min, `src/proxy.ts:28`), which is per-instance, resets on restart, and fails under distributed IPs. An attacker can burn API credits.
**Fix**: require `authenticate()` (any active user, incl. customers) OR add per-user/IP daily quota (e.g. Redis or DB counter) and a hard per-request token cap. Recommended: require login + keep IP limit.

### F2 — JSON-LD `<script>` injection via CMS text fields — LOW/MEDIUM
`src/components/property/PropertyDetail.tsx:207`, `src/components/project/ProjectDetail.tsx:156`, `src/app/(frontend)/[locale]/layout.tsx:132` use `dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}` without escaping `<`. A title containing `</script>` breaks out → stored XSS by an authenticated agent/admin (insider vector; fields are CMS-controlled, not guest).
**Fix**: reuse the existing escaping from PublicEnvScript: `.replace(/</g, '\\u003c')` on the JSON string. Apply to all three JSON-LD sinks.

### F3 — In-memory rate limiting is single-instance — LOW
`src/proxy.ts:32` buckets are per-process. Behind multiple instances or serverless, limits reset per instance. Acceptable for current single-container deploys; document or move to shared store (Redis/DB) when scaling.

### F4 — Unbounded admin listing queries — LOW
`dashboard/admin/page.tsx:209-214` and similar fetch `limit: 2000` rows server-side for charts. Not a breach vector, but a memory/DoS amplifier as data grows. Fix: aggregate with `payload.count`/grouped queries or pagination.

### F5 — Git-history secret verification — MUST VERIFY (implementation step)
`.env` is ignored now, but the repo previously committed a 232MB zip by mistake (`.gitignore:52` comment) — history hygiene is suspect. `git log` was not runnable in plan mode.
**Fix (implementation agent)**: run `git log --all --full-history -- .env test.env` / use `git filter-repo` history scan; if any secret was ever committed, rotate ALL keys (PAYLOAD_SECRET, DB, S3, SMTP, AI provider keys) — rotation is mandatory if found.

### F6 — Dependency CVEs — MUST RUN
`npm audit` not yet executed. Run `npm audit --omit=dev`, triage HIGH/CRITICAL, patch or add safe overrides.

## Out of scope (explicitly)
- Dynamic exploitation/DAST, load testing, S3 bucket policy review (no cloud access from this repo), Docker image scanning.

## Implementation tasks (ordered)
1. Run `git log --all --full-history -- .env test.env` → if present, rotate all secrets (F5).
2. `npm audit --omit=dev`; patch HIGH/CRITICAL (F6).
3. Escape all JSON-LD sinks with `.replace(/</g, '\\u003c')` (F2, 3 files).
4. Add `authenticate()` + 401 to `/api/ai/assistant` (keep the public UI graceful: chatbot component should show "log in to chat" when 401); add per-user daily quota if trivially supported (F1).
5. Optional hardening: cap AI request body size + max messages (F1); replace `limit: 2000` chart queries with aggregate counts (F4).

## Validation
- `tsc --noEmit`, `npm run lint`, `npm run test:unit` (+ `test:int`) all green.
- Manual: POST `/api/ai/assistant` unauthenticated → 401; logged-in customer → streams.
- Manual: property/project page renders JSON-LD script with `\u003c` escaping intact (view-source).
- curl a title containing `</script>` in dev seed → page renders, no script breakout.

## Decision log
- F1 chosen fix = require login (simplest, no new infra); quota deferred unless requested.
- F3 documented, no code change now (single-container deploy).
