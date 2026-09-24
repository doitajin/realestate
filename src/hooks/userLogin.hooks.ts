import type { CollectionAfterLoginHook } from 'payload'

/**
 * Stamp `users.lastLoginAt` on every successful credential login.
 *
 * `afterLogin` is the only place a login is observable: the login page, the
 * Payload admin panel and `payload.login()` all go through Payload's built-in
 * login operation, and token refresh (`/api/users/refresh`) deliberately does
 * not fire this hook. Until this existed the field was written by nothing at
 * all, so the Security & Audit Center's "Last login" rendered "—" for every
 * account, including the one you are signed in as.
 *
 * `req` MUST be forwarded. The login operation opens a transaction and
 * `addSessionToUser` writes the user row inside it
 * (payload/dist/auth/sessions.js), so that row is locked for the rest of the
 * login. A write on a fresh connection — i.e. omitting `req` — blocks on that
 * lock while the login operation is still awaiting this hook: a self-deadlock
 * that never resolves, because the transaction cannot commit until the hook
 * returns. Forwarding `req` reuses the same connection and makes the stamp
 * atomic with the session it belongs to.
 *
 * Errors are deliberately not swallowed. A failure here has already poisoned the
 * login transaction, so suppressing it would only trade a loud failure for a
 * token issued against a rolled-back session.
 */
export const stampLastLoginAt: CollectionAfterLoginHook = async ({ user, req }) => {
  await req.payload.update({
    collection: 'users',
    id: user.id,
    data: { lastLoginAt: new Date().toISOString() },
    depth: 0,
    // `lastLoginAt` is `fieldAdminOnly` for update, so a customer's own login
    // needs field access overridden to write it.
    overrideAccess: true,
    // Login touches nothing the public `agents` cache derives from; without
    // this every sign-in would invalidate it (see revalidateAgentCaches).
    context: { skipAgentCacheRevalidate: true },
    req,
  })
  return user
}
