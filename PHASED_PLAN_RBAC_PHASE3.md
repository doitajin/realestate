# PHASED PLAN — Phase 3: Enforce Users.status + (deferred) row-level data scope

## Context
Phases 0–2 registered `@zealamic/payload-plugin-rbac`, seeded the catalog/roles/grants, and wired
`getPermissionAccess` into all 15 collections. Two gaps remain from the spec (`07-auth-rbac.md` §11/§12):
1. **`Users.status` is never enforced** — a `suspended`/`disabled` user can still log in. Spec
   requires blocking login + invalidating sessions for non-active accounts.
2. **Row-level `dataScope`** (own/hierarchy/all) — the plugin supports it, but only via a
   `createdBy` ownership field. Our collections use `assignedAgent`/`customer` relationship
   fields, so the plugin's `dataScope` does not map without an ownership-field refactor.

## Decisions
- **Status enforcement = IN SCOPE, implemented now.** Central `beforeLogin` hook on Users: reject
  login when `status` is `suspended` or `disabled` (spec §11/§12). `active` and `pending` allowed
  (pending = awaiting approval, common SaaS pattern; reversible if you want pending blocked too).
- **Plugin `dataScope` row scoping = DEFERRED (documented).** Our domain uses `assignedAgent`/
  `customer` relationships, not a `createdBy` text field. Wiring the plugin's `targetCollections`
  would (a) add a `createdBy` field + create hook, (b) require a cold-DB push/migration, and
  (c) not reflect "assigned agent" semantics (createdBy would be the admin who created the record,
  not the assigned agent). Our existing inline `read`/`update` functions ALREADY scope agents to
  `assignedAgent` and customers to `customer` — the behavior is correct, just not plugin-driven.
  Refactoring to a `createdBy`-based model is a separate, breaking change → out of scope here.

## Phase 3 steps

### Step 1 — Enforce status via beforeLogin hook (Users.ts)
Add to `Users` `hooks`:
```ts
beforeLogin: [({ user }) => {
  if (user && (user.status === 'suspended' || user.status === 'disabled'))
    throw new Error('Your account is not active. Please contact support.')
  return user
}]
```
This runs on every `payload.login` (admin panel + `/api/users/login`), so both surfaces are covered.
Super-admin bootstrap/seed scripts use `payload.create`/`update`, NOT login → unaffected.

### Step 2 — Live verification
- Seed/ensure a `suspended` test user; attempt `payload.login` → expect thrown error (denied).
- Attempt login as an `active` user → success.
- `npx tsc --noEmit` → 0 errors; `npm run lint` → 0 new errors; `npm run build` → compiles.

### Step 3 — Document dataScope deferral
Add a short note to PHASED_PLAN_RBAC_PHASE2.md (or a new PHASED_PLAN_RBAC_PHASE3.md) recording why
plugin `targetCollections`/`dataScope` is deferred and what a future ownership-refactor would entail.

## Out of scope (explicit)
- Plugin `targetCollections` / `dataScope` row scoping (needs `createdBy` ownership refactor).
- Session invalidation on status change (hook covers login-block; active→suspended mid-session is
  an edge case — can be added later via a `beforeChange`/`afterChange` logout if required).
- Super Admin UI surfaces (separate track).
