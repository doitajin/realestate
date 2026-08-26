# Fix: PDF (floor plan) upload returns 400 while images work

## Symptom
Uploading a floor-plan **PDF** via the admin (Properties → "Photos, Videos & Files" →
Floor Plans, or the Media collection) returns `400 Bad Request`. Image uploads succeed.
Console shows (among others) `GET /api/media?depth=0&fallback-locale=null&locale=en:1`
failing — that GET is a secondary list refresh; the actually-failing request is the
**upload POST** to `/api/media`.

## Root cause (confirmed by reading Payload 3.88.0 internals)
- `src/collections/Media.ts:19` already allows `application/pdf` in `upload.mimeTypes`,
  so it is NOT a config/mime rejection.
- During upload, `payload/dist/uploads/checkFileRestrictions.js:323` runs
  `validatePDF()` **only when the detected mime is `application/pdf`** (images/video skip it).
- `payload/dist/utilities/validatePDF.js:10` rejects a file unless the last 1024 bytes
  contain BOTH `%%EOF` AND the literal `xref` keyword.
- Modern PDFs (PDF 1.5+/2.0, common from design/CAD/Acrobat export) use a
  **cross-reference stream** (`startxref` → `/Type /XRef`) and have no `xref` keyword,
  so valid floor-plan PDFs are wrongly rejected with `ValidationError` → 400.
  This is the only PDF-specific gate in the upload path, which is exactly why
  images pass and PDFs fail.

## Fix
Patch Payload's `validatePDF` to accept cross-reference streams (the bug is in
node_modules, so use `patch-package`, the standard way to vendor a fix for a
transitive dependency).

### Steps
1. **Confirm the exact 400 (verification first).**
   - Start the app (`pnpm dev`).
   - POST a real floor-plan PDF (one exported from a design/CAD tool, i.e. with a
     cross-reference stream) to `http://localhost:3000/api/media` as multipart
     (`file`, with an auth cookie / `Authorization` for an admin user).
   - Capture the response body. Expected before fix:
     `{"errors":[{"message":"Invalid PDF file.","path":"file"}]}` with status 400.
   - (Also note the `GET /api/media?depth=0&fallback-locale=null&locale=en` response
     to confirm it is independent of the upload failure.)

2. **Add `patch-package`.**
   - `pnpm add -D patch-package`
   - Add `"postinstall": "patch-package"` to `package.json` scripts so the patch is
     reapplied on install. (Repo uses pnpm; `patch-package` supports pnpm.)

3. **Patch `validatePDF`.**
   - Edit `node_modules/payload/dist/utilities/validatePDF.js` to:
     - require the `%PDF-` header (keep), and
     - accept either a classic `xref` table **or** a cross-reference stream
       (`startxref` / `/Type /XRef` / `/Type/XRef`), and
     - require `%%EOF` anywhere in the file (not only the last 1024 bytes).
   - Suggested implementation:
     ```js
     export function validatePDF(buffer) {
       const header = buffer.subarray(0, 8).toString('latin1')
       if (!header.startsWith('%PDF-')) return false
       const full = buffer.toString('latin1')
       const hasXrefTable =
         full.includes('xref\n') || full.includes(' xref') || full.includes('xref ')
       const hasXrefStream =
         full.includes('startxref') ||
         full.includes('/Type /XRef') ||
         full.includes('/Type/XRef')
       if (!hasXrefTable && !hasXrefStream) return false
       if (!full.includes('%%EOF')) return false
       return true
     }
     ```
   - Generate the patch: `npx patch-package payload` → creates
     `patches/payload+3.88.0.patch` (commit this file).

4. **Re-verify.**
   - Restart `pnpm dev`.
   - Repeat the POST upload from step 1 with the same PDF → expect `201` and a media
     doc created (stored under `media/documents/...` via the multi-provider adapter).
   - Confirm the `GET /api/media?depth=0&fallback-locale=null&locale=en` list now
     returns `200` and includes the new PDF.
   - Sanity-check that an invalid/corrupt "PDF" (e.g. a renamed `.txt` with no
     `%PDF-` header, or a binary that isn't a PDF) is still rejected with 400.

## Alternatives considered
- **Remove `application/pdf` from `upload.mimeTypes`** — this skips `validatePDF`
  entirely, but also removes the admin file-picker filter and server-side allow-list
  (only Payload's RESTRICTED list would block executables), weakening intended
  strictness. Rejected in favor of the targeted patch.
- **Upgrade Payload** across all `@payloadcms/*@3.88.0` packages — higher risk/blast
  radius; the `validatePDF` heuristic is unchanged in nearby versions. Rejected.

## Files
- `patches/payload+3.88.0.patch` (new, generated)
- `package.json` (add `patch-package` devDep + `postinstall` script)
- No change to `src/collections/Media.ts` (config is already correct).

## Risk / notes
- `patch-package` modifies the installed copy; the committed `patches/*.patch` keeps
  it reproducible across `pnpm install`.
- If a future Payload upgrade changes `validatePDF.js` line numbers, `patch-package`
  will fail to apply and flag a conflict to re-resolve — expected and safe.
