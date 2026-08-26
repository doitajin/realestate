# Plan: Fix PDF (and folder-structure) upload 400 in CMS Media

> Status: PLAN ONLY — no code/git changes made yet (user said "plan it").
> Date: 2026-08-26

## 1. Symptom (as reported)

Uploading a PDF (e.g. a floor plan) through the CMS — either directly in the
**Media** collection or nested on a **Property** (`floorPlans.*.file`,
`propertyDocuments.*.file`) — returns `400 Bad Request`. The browser console
shows the upload `POST /api/media` failing, plus a secondary
`GET /api/media?depth=0&fallback-locale=null&locale=en:1` refresh failure
(that GET is a *symptom*, not the cause — it fails because the prior upload
didn't create a doc).

User paraphrase of the error: *"the following field is unknown: filename"*.
The literal Payload message is **`The following field is invalid: <field>`**
with body `{"message":"Invalid PDF file.","path":"file"}` (reproduced — see §3).

User also states: **"before it was working fine, after changing the folder
structure it's not uploading"** → points at commit `d3bf600`.

## 2. Root-cause analysis (evidence gathered)

### 2a. The upload 400 is the PDF-validation gate (PRIMARY)
- `src/collections/Media.ts:19` already lists `application/pdf` in
  `upload.mimeTypes`, so it is **not** a config/mime rejection.
- During upload, Payload runs `checkFileRestrictions` → `validatePDF()`
  (`node_modules/payload/dist/utilities/validatePDF.js`) **only when the
  detected mime is `application/pdf`**. Images/video skip it — which is exactly
  why images still upload and PDFs 400.
- The stock `validatePDF` (Payload 3.88.0) rejects a file unless the last 1024
  bytes contain BOTH `%%EOF` AND the literal `xref` keyword.
- Modern PDFs (PDF 1.5+/2.0, common from Acrobat/CAD/design exports) use a
  **cross-reference stream** (`startxref` → `/Type /XRef`) and have **no**
  literal `xref` keyword → valid floor-plan PDFs are wrongly rejected → 400.

### 2b. A prior fix already exists but is fragile (FRAGILITY)
- Repo has `scripts/patch-payload-validate-pdf.mjs` + `package.json`
  `postinstall: node scripts/patch-payload-validate-pdf.mjs`, which patches
  `validatePDF` to also accept cross-reference streams.
- In THIS environment the patch IS applied and a valid PDF uploads fine
  (reproduced: `HTTP 201`, doc created).
- **Risk:** this is a `node_modules` patch applied at `postinstall`. If the
  user's environment reinstalled without running postinstall (or used a package
  manager / CI that skips it), the patch is absent and real floor-plan PDFs
  fail again. This matches "before it worked, now it doesn't" if the patch was
  lost on a reinstall.

### 2c. The "folder structure change" (commit `d3bf600`) introduced a SECOND,
separate defect (SPLIT-BRAIN) — likely what the user is also seeing
- `d3bf600` flipped `disableLocalStorage: false` → `true` and added
  type-based subfolders (`media/photos`, `media/documents`, `media/videos`)
  via a per-doc `prefix`, served by `src/app/media/[...path]/route.ts` +
  `staticHandler`.
- Verified on disk: existing images are **flat** in `media/`; only some newer
  PDFs went to `media/documents/`; and a fresh valid-PDF upload got
  `prefix: "media"` + flat url `/media/floorplan-real.pdf` — i.e. the
  subfolder `prefix` was **not** applied for it. The plugin's
  `defaultValue: 'media'` (cloud-storage `getFields`) overrode the adapter's
  `media/documents` `prefix`.
- Consequence: files don't consistently land where the static route/handler
  expect → served URLs 404 even when the upload "succeeds", and the
  flat-vs-subfolder split is confusing/unpredictable for editors.

## 3. Reproduction (verified this session, against running :3000)

```
# Login (super_admin seed: admin@realestate.om / Admin@12345)
TOKEN=$(curl .../api/users/login ...)

# (A) Malformed PDF (no xref/startxref, no %%EOF)  -> 400
POST /api/media  multipart(file=@bad.pdf)   -> HTTP 400
   {"errors":[{"message":"Invalid PDF file.","path":"file"}]}

# (B) Valid PDF (xref table + %%EOF)             -> 201  (patch applied)
POST /api/media  multipart(file=@good.pdf)  -> HTTP 201, doc created
```

The "field is unknown: filename" the user saw is the user-facing wording for
this same 400 validation error (path is the upload field: `file`,
`floorPlans.0.file`, or `propertyDocuments.0.file`).

## 4. Plan

### Phase 0 — Confirm the user's exact failing case (disambiguate)
- [ ] On the user's machine/env, check whether the patch is present:
  `grep -n "cross-reference" node_modules/payload/dist/utilities/validatePDF.js`
  - If **absent** → root cause is 2b (lost patch) → go to Phase 1a.
  - If **present** → root cause is 2c / a genuinely malformed PDF → go to Phase 1b + 2.
- [ ] Reproduce with the user's ACTUAL floor-plan PDF (not a synthetic one) to
  confirm whether it's a cross-reference-stream PDF or something else.

### Phase 1 — Fix the PDF-validation gate (robustly)
**1a. Make the node_modules patch reliable (if 2b is the cause)**
- [ ] Ensure `postinstall` actually runs on the user's install flow
      (verify with the package manager they use; `patch-package` is the
      standard, reproducible alternative to a hand-rolled script — consider
      switching `scripts/patch-payload-validate-pdf.mjs` to `patch-package` so
      the diff is committed in `patches/payload+3.88.0.patch` and reapplied on
      every install).
- [ ] Keep the script idempotent + non-fatal (already is: skips if already
      patched / version mismatch).

**1b. Stop relying on node_modules patching (preferred, if feasible)**
- [ ] Investigate whether `Media.upload` can bypass `validatePDF` more cleanly
      (e.g. remove `application/pdf` from `mimeTypes` so the gate is skipped —
      but that also drops the admin file-picker filter and the server
      allow-list; weigh against 1a). Document the trade-off before choosing.

### Phase 2 — Fix the folder-structure split-brain (commit `d3bf600` fallout)
- [ ] In `multiProviderS3Adapter.ts` (local-storage branch), the adapter sets
  `(data as any).prefix = 'media/<sub>'` and returns `{ prefix }`, but
  cloud-storage's `getFields` sets `prefix` defaultValue `'media'` and a
  `beforeChange` hook can overwrite it. Ensure the adapter's subfolder `prefix`
  actually persists (don't let the plugin's default clobber it).
- [ ] Normalize existing files: files currently flat in `media/` (images) vs
  `media/photos|documents|videos` are inconsistent. Decide ONE scheme:
  - Option A (recommended): keep everything flat in `media/` and let the
    static route + `staticHandler` serve flat (revert the subfolder rewrite) —
    simplest, matches what already works for images.
  - Option B: fully migrate all files into subfolders + a one-time
    normalization script (`scripts/fixMediaPrefix.ts` already exists as a
    starting point) + update `staticHandler`/route to always try subfolder
    then flat (already does).
- [ ] Verify the `prefix` column exists in the DB (it does here via
  `PAYLOAD_DB_PUSH=true`); add it to the committed migration so it's not
  push-only (schema-drift risk per repo memory).

### Phase 3 — Verify (real, not synthetic)
- [ ] Re-upload the user's real floor-plan PDF via `POST /api/media`
      (multipart) → expect `201` and a media doc whose `url` resolves.
- [ ] Re-upload through the CMS UI: Property → Floor Plans / Documents →
      upload PDF → no 400; file appears and opens at its URL.
- [ ] Confirm `GET /api/media?depth=0&locale=en` returns `200` and lists the
      new PDF (the original console 400 on that GET was a cascade).
- [ ] Regression: a genuinely corrupt "PDF" (renamed `.txt`, no `%PDF-`
      header) is STILL rejected with 400.
- [ ] `npm run lint && npm run build` stay green.

## 5. Risk / notes
- The `validatePDF` patch is a `node_modules` edit; if Payload is upgraded the
  script logs a warning and skips (safe) — but then PDFs may 400 again until
  the patch is re-derived. Track Payload version in the patch script.
- Don't downgrade Next.js / Payload to "fix" this (hard repo constraint).
- The folder-structure decision (Phase 2, Option A vs B) should be confirmed
  with the user before migrating existing files — it affects served URLs.

## 6. Files touched (proposed)
- `scripts/patch-payload-validate-pdf.mjs` (harden / or replace with `patch-package`)
- `package.json` (postinstall; optionally add `patches/payload+3.88.0.patch`)
- `src/storage/multiProviderS3Adapter.ts` (prefix persistence + subfolder consistency)
- `src/storage/multiProviderS3Plugin.ts` (prefix defaultValue handling)
- `src/app/media/[...path]/route.ts` + adapter `staticHandler` (serving scheme)
- `src/migrations/*` (add `prefix` column explicitly)
- `scripts/fixMediaPrefix.ts` (one-time normalization, if Option B)
