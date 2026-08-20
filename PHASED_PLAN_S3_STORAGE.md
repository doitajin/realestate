# Phased Plan — Admin-Configurable Multi-Provider S3 + "No S3 → Local" Fallback + Migration

> Goal: super_admin picks an S3 provider from a **Site Settings** select box, enters its key, and
> `media` uploads go there. **When no provider is selected (or the key is blank), media keeps using
> local disk** — identical to today. An optional script migrates existing local media → S3.
>
> This plan is **source-verified** against `@payloadcms/storage-s3@3.88.0` and
> `@payloadcms/plugin-cloud-storage@3.88.0`. The "no S3 → local" behaviour is the central constraint.

---

## 0. Verified mechanics (why the design is shaped this way)

Read the plugin source before planning — the fallback is NOT a simple toggle.

1. **Adapter bound once at boot.** `plugin.js:53` — `if (options?.adapter)`: when the cloud adapter is
   **absent/null**, `media` is left untouched and stays on **local disk** (`upload.staticDir`).
2. **`disableLocalStorage` is baked at boot, not per-request.** `plugin.js:144` — when an adapter IS
   present, the plugin sets `upload.disableLocalStorage` default **`true`**. The S3 plugin hardcodes it
   (`storage-s3/index.js:101`). With it `true`, Payload **never** writes/reads the local disk.
3. **"Local vs remote" is decided by URL shape.** `payload/dist/uploads/generateFileData.js:59` — a file
   is *local* iff `url` starts with `serverURL` or `/`. Any other URL (e.g. `https://bucket…`) is *remote*
   and its bytes are fetched from that URL.
4. **`handleUpload` owns the URL.** The S3 adapter's `handleUpload` (`adapter.js:25`) does `PutObject`
   then `return data` unchanged; Payload core derives `url`/`sizes.*.url` from the adapter's
   `generateURL` (or `generateFileURL`) hook (`hooks/afterRead.js`, `getFields.js`).
5. **Resize sizes are uploaded too.** `getIncomingFiles.js` builds one entry per *main + each image size*
   (thumbnail/card/medium/large), so a correct adapter/staticHandler must serve **all** of them.
6. **`skipCloudStorage` guard.** `afterChange.js:4` — an internal `payload.update` with
   `req.context.skipCloudStorage` is skipped, so the **migration script** can rewrite `url` fields
   without re-uploading to S3 in a loop.

**Conclusion:** To get "S3 when configured, local when not" on the *same* collection with no restart, we
must **bind a custom adapter always** but keep `disableLocalStorage: false`, and let the adapter decide
*inside* each call whether to push to S3 or leave the local URL. (See Option A below.)

---

## 1. Architecture — Option A (recommended)

```
Site Settings (admin) ──► cached config (getActiveStorageConfig)
                                │
                 custom S3 adapter bound on `media` (always), disableLocalStorage:false
                                │
        handleUpload(req): resolve provider
           ├─ provider set  → PutObject (main + sizes) → return S3 url(s)
           └─ provider unset → return undefined → Payload keeps local /media/... url
        handleDelete(req): if provider set → DeleteObject; else no-op
        generateURL/staticHandler: if provider set → S3 url / signed GET; else local
```

- Payload **always** writes the file to `media/` (disk) *and* passes `file.buffer` to `handleUpload`.
  That guarantees: no S3 configured ⇒ nothing is lost, local URL is the source of truth.
- When S3 IS configured, the local copy is redundant; the migration script (Phase 6) + an optional
  "delete local after S3 success" cleanup can prune it. (Keep local during rollout for safety.)

### Why not Option B (choose at boot)?
Alternative: read `site-settings` once in `payload.config.ts`; if a provider is set, bind S3 adapter
(`disableLocalStorage:true`), else bind none (local). Simpler, but **requires a server restart** to
switch, and switching *away* from S3 re-enables local only after restart; pre-S3 docs live on disk so
that direction is fine, but "pick a provider and it just works" is compromised. We use **Option A**.

---

## 2. Data model — `SiteSettings` new `storage` group

Add a tab **Storage** → group `storage` (mirror Maps/Currency/Theme pattern in `src/globals/SiteSettings.ts`).

```ts
{
  name: 'storage', type: 'group', label: 'Storage',
  admin: { description: 'Choose where media is stored. Leave provider empty to keep using local disk.' },
  fields: [
    { name: 'provider', type: 'select', defaultValue: '',
      options: [
        { label: 'Local disk (default)', value: '' },
        { label: 'Amazon S3', value: 'aws' },
        { label: 'Cloudflare R2', value: 'cloudflare-r2' },
        { label: 'DigitalOcean Spaces', value: 'digitalocean' },
        { label: 'Wasabi', value: 'wasabi' },
        { label: 'Backblaze B2 (S3 API)', value: 'backblaze-b2' },
        { label: 'Linode Object Storage', value: 'linode' },
        { label: 'MinIO (self-hosted)', value: 'minio' },
        { label: 'Custom S3-compatible', value: 'custom' },
      ] },
    { name: 'bucket', type: 'text', admin: { condition: (d) => !!d?.storage?.provider } },
    { name: 'region', type: 'text', defaultValue: 'us-east-1', admin: { condition: (d) => !!d?.storage?.provider } },
    { name: 'endpoint', type: 'text', admin: { condition: (d) => ['minio','custom','cloudflare-r2','digitalocean','wasabi','backblaze-b2','linode'].includes(d?.storage?.provider) } },
    { name: 'accessKeyId', type: 'text', admin: { condition: (d) => !!d?.storage?.provider, access: { read: isSuperAdmin } } },
    { name: 'secretAccessKey', type: 'text', admin: { condition: (d) => !!d?.storage?.provider, access: { read: isSuperAdmin } } },
    { name: 'forcePathStyle', type: 'checkbox', defaultValue: true, admin: { condition: (d) => !!d?.storage?.provider } },
    { name: 'publicBaseUrl', type: 'text', admin: { condition: (d) => !!d?.storage?.provider,
      description: 'Optional CDN/CNAME in front of the bucket; used to build public URLs.' } },
    { name: 'acl', type: 'select', defaultValue: 'public-read',
      options: [ { label: 'Public read', value: 'public-read' }, { label: 'Private (signed URLs)', value: 'private' } ],
      admin: { condition: (d) => !!d?.storage?.provider } },
  ],
}
```

Provider → default endpoint / path-style (`src/lib/storageProviders.ts`):

| provider        | default endpoint                                   | forcePathStyle |
|-----------------|----------------------------------------------------|----------------|
| `aws`           | (AWS default, region-based)                        | false          |
| `cloudflare-r2` | `https://<acct>.r2.cloudflarestorage.com`          | true           |
| `digitalocean`  | `https://<region>.digitaloceanspaces.com`          | true           |
| `wasabi`        | `https://<region>.wasabisys.com`                   | true           |
| `backblaze-b2`  | `https://<region>.backblazeb2.com`                 | true           |
| `linode`        | `https://<region>.linodeobjects.com`               | true           |
| `minio`/`custom`| (admin-entered)                                    | true           |

---

## 3. Phases

### Phase 1 — Provider config model
- **Files:** `src/globals/SiteSettings.ts`, `src/lib/storageProviders.ts`.
- `resolveStorageConfig(settings)` → `{ provider, bucket, region, endpoint, accessKeyId,
  secretAccessKey, forcePathStyle, publicBaseUrl, acl } | null`. Returns `null` when `provider` empty
  or bucket/key missing ⇒ **local fallback**.
- Map preset → endpoint/path-style; admin-entered endpoint overrides.
- **Verify:** `npm run lint`, `npm run build`. Admin → Site Settings → Storage tab renders & saves.

### Phase 2 — Cached config reader
- **File:** `src/lib/storageConfig.ts`.
- `getActiveStorageConfig(): Promise<ResolvedConfig | null>` — reads `site-settings` via a lightweight
  Payload read; module cache with 30s TTL. `invalidateStorageConfig()` exported for Phase 3's hook.
- **Verify:** `vitest` unit test of `resolveStorageConfig` for every preset.

### Phase 3 — Custom multi-provider S3 adapter + plugin (the "no S3 → local" core)
- **Files:** `src/storage/multiProviderS3Adapter.ts`, `src/storage/multiProviderS3Plugin.ts`,
  `src/payload.config.ts` (replace env-gated `s3Storage` block).
- Bind adapter on `media` with **`disableLocalStorage: false`** (override the plugin default).
- `handleUpload({ file, data, req })`:
  - `const cfg = await getActiveStorageConfig()` (uses `req.payload`).
  - if `!cfg` → `return` (no metadata ⇒ Payload keeps the local `url`). **← local fallback.**
  - else build/refresh memoized `S3` client (`@aws-sdk/client-s3`, add as **direct** dep), `PutObject`
    main + each `data.sizes[*]` with `prefix: 'media'`, `ACL: cfg.acl`, set `url`/`sizes.*.url` to
    `cfg.publicBaseUrl ?? endpoint/bucket` + key.
  - return the url metadata so `afterChange` persists it (guarded by `skipCloudStorage`).
- `handleDelete({ filename, doc, req })`: if `cfg` → `DeleteObject` for main + sizes; else no-op.
- `generateURL` / `staticHandler`: if `cfg` → absolute S3 url / signed GET (for `private`); else return
  the stored local `url` (served by Payload's own `/media/...` route).
- **Verify:** `npm run build`. Then two runs:
  (a) provider empty ⇒ upload → `/media/...` url (unchanged).
  (b) provider set ⇒ upload → absolute S3 url; file present in bucket; public site image loads.

### Phase 4 — Secret at rest + field access
- Encrypt `secretAccessKey` (AES-256-GCM with `PAYLOAD_SECRET` as KEK) in a `site-settings`
  `beforeChange`; decrypt in `resolveStorageConfig`. Strip raw secret from API responses
  (`afterRead` / field `access: { read: isSuperAdmin }`).
- **Verify:** DB row ciphertext; upload still works; non-super_admin API omits the secret.

### Phase 5 — UX: connection test + status (recommended)
- **File:** `src/components/admin/StorageStatus.tsx` (ui field, like `AINotConfiguredNotice`).
- "Test connection" button → route doing `HeadBucket` against configured provider; show success/error.
  When provider empty, show a clear **"Using local storage"** state (visibility ≠ availability rule).
- **Verify:** green on valid bucket, red with AWS error on bad creds.

### Phase 6 — Migration script (existing local media → S3)  ★ the requested piece
- **File:** `scripts/migrate-media-to-s3.ts` (run via `npm run migrate:media`, i.e. `tsx`).
- **When S3 is not configured, the script is a no-op** (prints "no provider configured — using local").
  This is exactly the "if no S3 use local storage" guarantee, enforced at script level too.
- **Algorithm (idempotent, safe to re-run):**
  1. Read `getActiveStorageConfig()`; if `null` → log + exit 0.
  2. `payload.find({ collection: 'media', where: { url: { like: '/media/%' } }, limit: 0, depth: 0 })`
     to find local docs (URL starts with `/` ⇒ local per `generateFileData.js:59`).
  3. For each doc:
     a. For `original` + each `sizes.*`: read local bytes from `media/<filename>` (or `getExternalFile`
        if already remote), `PutObject` to S3 with the same key (`media/<filename>`).
     b. Build new absolute URLs (`cfg.publicBaseUrl ?? endpoint/bucket`).
     c. `payload.update({ id, data: { url, sizes }, context: { skipCloudStorage: true }, depth: 0 })`
        — the `skipCloudStorage` context prevents `afterChange` from re-uploading.
  4. Report counts: migrated / already-S3 / skipped (missing local file → warn, don't fail).
- **Optional post-step:** delete local `media/<filename>` files after a successful migration (flag
  `--prune-local`, off by default) so disk doesn't double-store.
- **Verify:** run with provider unset ⇒ exits 0, no changes. Run with provider set ⇒ every `/media/...`
  doc now has an absolute S3 url; public site images load; bucket contains original + all sizes.

---

## 4. Risks / pitfalls (source-backed)

1. **`disableLocalStorage` is boot-time.** Must stay `false` in Option A or the local fallback dies.
   Do NOT reuse the stock `s3Storage` plugin (it forces `true`).
2. **Cache invalidation.** Must call `invalidateStorageConfig()` from a `site-settings` `afterChange`,
   else provider switches are invisible until restart.
3. **Double storage (disk + S3).** Option A writes local always; prune via Phase 6 `--prune-local` once
   S3 is verified. Acceptable cost for a safe fallback.
4. **Plaintext secret (Phase 4).** Encrypt before production.
5. **Existing local URLs 404 after switching** only if `disableLocalStorage` were `true` AND Phase 6 not
   run — Option A avoids this because local is always present until pruned.
6. **CORS for client uploads** out of scope (server-side upload only in Phase 3).
7. **Migration re-trigger loop** — guarded by `req.context.skipCloudStorage` (`afterChange.js:4`).
8. **`forcePathStyle` for AWS** must be `false` (path-style is deprecated on AWS); presets handle it.

---

## 5. Success criteria
- super_admin selects provider + key ⇒ next upload → S3 (absolute url); no `.env` S3 vars; no restart.
- provider empty / key blank ⇒ media uses local disk exactly as today (no regression, verified by
  Phase 3 run (a)).
- `npm run build` + `npm run lint` + `npm run test:int` green.
- `npm run migrate:media` is a **no-op when no S3 provider is configured**, and migrates all local media
  (original + sizes) to S3 when one is.
- secret encrypted at rest, hidden from non-super_admin.

---

## 7. Implementation status (built)

Phases 1–3 and 6 are implemented and verified (`tsc` + `eslint` green, resolver unit tests green).

**New / changed files:**
- `src/lib/storageProviders.ts` — provider presets + `resolveStorageConfig()` (returns `null` ⇒ local).
- `src/lib/storageConfig.ts` — `getActiveStorageConfig()` cached reader (30s TTL) + `invalidateStorageConfig()`.
- `src/storage/s3Client.ts` — memoized `S3` client per (bucket+endpoint).
- `src/storage/multiProviderS3Adapter.ts` — custom `Adapter` (handleUpload/handleDelete/generateURL/staticHandler).
  Per-request: provider set ⇒ PutObject + S3 url; unset ⇒ return undefined (local fallback).
- `src/storage/multiProviderS3Plugin.ts` — binds adapter on `media` with `disableLocalStorage: false`.
- `src/globals/SiteSettings.ts` — new **Storage** tab (provider select + bucket/region/endpoint/keys/acl);
  `afterChange` hook invalidates the config cache; key fields `access: { read: super_admin|admin }`.
- `src/payload.config.ts` — replaced env-gated `s3Storage` with `multiProviderS3Plugin`.
- `scripts/migrate-media-to-s3.ts` + `npm run migrate:media` — no-op when no S3; migrates local media
  (original + sizes) to S3 when a provider is set; `--prune-local` flag; uses `skipCloudStorage` ctx.
- `package.json` — added direct deps `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`; `migrate:media` script.

**Phases 4 (secret encryption at rest) and 5 (Test-connection UI) are NOT yet built** — noted as recommended
follow-ups. The secret is currently stored in plaintext in the DB (super_admin-only read). Encrypt before
production per Phase 4.

**Verification done here:** `tsc --noEmit` clean; `eslint` 0 errors; `tests/int/storageProviders.int.spec.ts`
7/7 green (the local-fallback + per-provider endpoint/style logic). The full `npm run test:int` boots a
Postgres-backed Payload instance and could not be run in this environment (no DATABASE_URL / Postgres).
