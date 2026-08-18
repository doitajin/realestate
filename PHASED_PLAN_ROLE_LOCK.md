# PHASED PLAN — Lock `super_admin` role assignment

## Context (the bug)
In `src/collections/Users.ts`, the `role` field only sets `access.update: fieldAdminOnly`.
There is **no `create` restriction**. Meanwhile `Users.create = createByAdmin`, so any
`admin` (or `super_admin`) can create users. Net effect: an **`admin` can mint a
`super_admin`** by creating a user with `role: 'super_admin'` in the Payload panel/API.
This collapses the admin/super_admin privilege boundary.

## Goal
- Only `super_admin` may assign the `super_admin` role (on create **and** update).
- `admin` may still create/set `admin`, `agent`, `customer`.
- Scripts / seed (no `req.user`) stay unrestricted (so seeding the first super admin works).
- `customer` self-updates still cannot change role (preserves current behavior).

## Phase 1 — Access helper
- Add to `src/access/index.ts`:
  ```ts
  export const canAssignRole: FieldAccess = ({ req, data }) => {
    const user = req.user
    if (!user) return true // scripts / seed / internal calls
    if (data?.role === 'super_admin') return user.role === 'super_admin'
    return user.role === 'super_admin' || user.role === 'admin'
  }
  ```
- In `src/collections/Users.ts`, replace the `role` field's
  `access: { update: fieldAdminOnly }` with
  `access: { create: canAssignRole, update: canAssignRole }`.
- **No DB/schema change** → no migration and no `generate:types` needed.

## Phase 2 — Verify
- `npx tsc --noEmit` on changed files → 0 errors.
- `npm run lint` → 0 new errors/warnings in touched files.
- Logic check (runtime optional, DB is slow here): admin setting `role: super_admin`
  is denied; seed (no user) still allowed; customer self-role change still blocked.

## Out of scope
- Preventing a non-super-admin from *demoting* an existing `super_admin` (separate
  enhancement requiring a current-role lookup).
- Locking the `status` field (unchanged).
