/**
 * Centralized AI error codes (docs/Central-AI-Configuration-Plan.md §22).
 *
 * None of these must ever leak: API keys, internal env values, stack traces,
 * or provider credentials to public API responses.
 */

export type AIErrorCode =
  | 'AI_DISABLED'
  | 'AI_NOT_CONFIGURED'
  | 'AI_CONFIGURATION_INCOMPLETE'
  | 'AI_PROVIDER_UNSUPPORTED'
  | 'AI_PROVIDER_SDK_MISSING'
  | 'AI_AUTHENTICATION_FAILED'
  | 'AI_MODEL_UNAVAILABLE'
  | 'AI_REQUEST_FAILED'

export const AI_ERROR_MESSAGES: Record<AIErrorCode, string> = {
  AI_DISABLED: 'AI features are currently disabled.',
  AI_NOT_CONFIGURED: 'AI is not configured. Contact an administrator.',
  AI_CONFIGURATION_INCOMPLETE:
    'The AI configuration is incomplete. Contact an administrator.',
  AI_PROVIDER_UNSUPPORTED: 'The configured AI provider is not supported.',
  AI_PROVIDER_SDK_MISSING:
    'The AI provider SDK is not installed. Contact an administrator.',
  AI_AUTHENTICATION_FAILED:
    'Unable to authenticate with the configured AI provider. Check the API key and account.',
  AI_MODEL_UNAVAILABLE: 'The configured AI model is unavailable.',
  AI_REQUEST_FAILED: 'The AI request failed. Please try again later.',
}

export class AIError extends Error {
  code: AIErrorCode
  status: number

  constructor(code: AIErrorCode, message?: string, status = 400) {
    super(message ?? AI_ERROR_MESSAGES[code])
    this.name = 'AIError'
    this.code = code
    this.status = status
  }
}

/** Safe public-facing error body (never includes keys/credentials/stack). */
export function aiErrorResponse(err: unknown) {
  if (err instanceof AIError) {
    return {
      error: err.message,
      code: err.code,
    }
  }
  // Unknown errors are reported generically; details stay server-side.
  return {
    error: AI_ERROR_MESSAGES.AI_REQUEST_FAILED,
    code: 'AI_REQUEST_FAILED' as AIErrorCode,
  }
}
