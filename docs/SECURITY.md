# Security & Breach Response Runbook

## Breach Notification (Oman PDPL)

### Statutory Deadlines

| Action | Deadline | Trigger |
|--------|----------|---------|
| Notify MTCIT (regulator) | 72 hours | Breach poses risk to data subjects |
| Notify affected data subjects | 72 hours | Likely to result in serious harm |
| Document assessment & remediation | As soon as practicable | All qualifying breaches |

### MTCIT Contact

- **Ministry of Transport, Communications and Information Technology**
- Website: https://www.mtcit.gov.om
- Phone: +968 24 803 000
- Email: info@mtcit.gov.om

### Internal Steps

1. **Detect** — any staff member who suspects a breach must immediately notify the Data Protection Officer (`dpoEmail` in Site Settings).
2. **Assess** — the DPO opens a `BreachLog` record and determines:
   - categories of personal data involved
   - approximate number of affected people
   - severity (low / medium / high / critical)
   - likelihood of serious harm
3. **Contain** — stop the breach, revoke compromised credentials, rotate affected tokens.
4. **Notify regulator** — if the assessment concludes there is a risk to data subjects, notify MTCIT within 72 hours of detection.
5. **Notify subjects** — if the breach is likely to result in serious harm, notify the affected data subjects within 72 hours using the contact method recorded in the `BreachLog`.
6. **Close** — update the `BreachLog` with containment actions and close it once remediation is verified.

### Useful Queries

```sql
-- List open breaches past the 72-hour deadline
SELECT reference, detected_at, due_at, severity, status
FROM breach_logs
WHERE status IN ('open', 'assessing')
  AND due_at < NOW();
```

## Infrastructure Security

- **Rate limiting**: 60 req/60s per IP on public APIs (`proxy.ts`)
- **Security headers**: HSTS, CSP helpers, X-Frame-Options (`proxy.ts`)
- **MFA**: TOTP-based, required for admin / super_admin roles
- **RBAC**: Collection-level access rules in `src/access.ts`
- **Audit logging**: `writeAudit` used for sensitive operations
- **Password hashing**: Payload CMS bcrypt
- **Token expiry**: 7 days

## Incident Contacts

| Role | Contact |
|------|---------|
| Data Protection Officer | See Site Settings → Legal & Data Protection |
| Technical Lead | See Site Settings → Brand & Contact |
| Hosting Provider | (fill in) |
| External Security Firm | (fill in) |
