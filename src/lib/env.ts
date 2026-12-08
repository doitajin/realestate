import { z } from 'zod'

/**
 * Boot-time validation for fatal env vars.
 * Allows Next.js production builds (`phase-production-build`) and local SQLite
 * fallback preview when `DATABASE_URL` is absent, while enforcing `PAYLOAD_SECRET`
 * at production runtime.
 */
const runtimeSecretSchema = z.object({
  PAYLOAD_SECRET: z
    .string()
    .min(32, 'PAYLOAD_SECRET must be at least 32 characters'),
})

export function validateFatalEnv(): void {
  if (process.env.NEXT_PHASE === 'phase-production-build') return

  const secretCheck = runtimeSecretSchema.safeParse(process.env)
  const dbMissing = !process.env.DATABASE_URL || !process.env.DATABASE_URL.trim()

  if (!secretCheck.success) {
    const details = secretCheck.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(env)'}: ${issue.message}`)
      .join('\n')
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`Invalid environment configuration:\n${details}`)
    }
    console.warn(`[env] Missing/invalid PAYLOAD_SECRET (ignored outside production):\n${details}`)
  }

  if (dbMissing) {
    console.warn('[env] DATABASE_URL not set — using embedded SQLite fallback at ./.data/payload.db')
  }
}
