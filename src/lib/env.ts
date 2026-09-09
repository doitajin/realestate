import { z } from 'zod'

/**
 * Boot-time validation for the two FATAL env vars — the ones the app cannot
 * run securely without. Everything else (SMTP_*, S3_*, QDRANT_*, AI_*, MCP_*,
 * WHATSAPP_/SMS_*, REDIS_URL, SENTRY_DSN, NEXT_PUBLIC_GA_MEASUREMENT_ID) is
 * optional by design: features self-disable when their vars are unset.
 *
 * In production a missing/weak fatal var throws at boot (fail fast — an empty
 * `PAYLOAD_SECRET || ''` would otherwise sign JWTs with a known-empty key).
 * Outside production it warns so local dev and CI can boot without a DB.
 */
const fatalEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  PAYLOAD_SECRET: z
    .string()
    .min(32, 'PAYLOAD_SECRET must be at least 32 characters'),
})

export type FatalEnv = z.infer<typeof fatalEnvSchema>

export function validateFatalEnv(): void {
  const result = fatalEnvSchema.safeParse(process.env)
  if (result.success) return

  const details = result.error.issues
    .map((issue) => `  - ${issue.path.join('.') || '(env)'}: ${issue.message}`)
    .join('\n')

  if (process.env.NODE_ENV === 'production') {
    throw new Error(`Invalid environment configuration:\n${details}`)
  }
  console.warn(
    `[env] Missing/invalid required env vars (ignored outside production):\n${details}`,
  )
}
