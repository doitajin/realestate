import type { GlobalConfig } from 'payload'
import { ValidationError } from 'payload'
import { validateThemeField } from '@/lib/themeValidation'
import { invalidateStorageConfig } from '@/lib/storageConfig'
import { invalidateCurrencyConfig } from '@/lib/format'
import { AI_KEY_MASK, encryptSecret, isEncryptedSecret } from '@/lib/ai/crypto'
import { isAIProvider } from '@/lib/ai/models'
import { invalidateAICache, syncAIEnv } from '@/lib/ai/config'
import { collections as labels } from '@/i18n'

import { brandContactTab } from './tabs/brandContactTab'
import { maintenanceTab } from './tabs/maintenanceTab'
import { mapTab } from './tabs/mapTab'
import { currencyTab } from './tabs/currencyTab'
import { storageTab } from './tabs/storageTab'
import { themeTab } from './tabs/themeTab'
import { aiTab } from './tabs/aiTab'
import { legalTab } from './tabs/legalTab'
import { pageSeoTab } from './tabs/pageSeoTab'

// The placeholder rendered in the admin instead of the stored AES-256-GCM
// ciphertext (`AI_KEY_MASK` in `@/lib/ai/crypto`). Authenticated (browser) reads
// get the mask; server-side reads made through the Local API have no user and
// still receive the real value.

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: labels['site-settings'].labels.singular,
  admin: {
    group: labels['site-settings'].group,
  },
  access: {
    read: () => true,
    update: ({ req: { user } }) => !!user && (user.role === 'super_admin' || user.role === 'admin'),
  },
  hooks: {
    // Enforce brand guardrails (hex, saturation <=80%, no AI-purple).
    // Throws Payload ValidationError (400) with per-field paths so the admin
    // shows inline errors instead of a generic 500.
    beforeChange: [
      ({ data, req }) => {
        const theme = data?.theme
        if (theme && typeof theme === 'object') {
          const errors: Array<{ path: string; message: string }> = []
          for (const [key, value] of Object.entries(theme)) {
            const message = validateThemeField(key, value)
            if (message) errors.push({ path: `theme.${key}`, message })
          }
          if (errors.length) {
            throw new ValidationError({ errors, global: 'site-settings' }, (req as any)?.t)
          }
        }
        return data
      },
      // Validate + encrypt the central AI API key (docs §21 / rule #7).
      ({ data, originalDoc }) => {
        const ai = data?.ai
        if (ai && typeof ai === 'object') {
          if (ai.enabled !== false && ai.provider && !isAIProvider(ai.provider)) {
            throw new Error(`Unsupported AI provider: ${ai.provider}`)
          }
          // Model ids are provider-specific and there is no bundled catalog to
          // validate them against any more, so switching provider clears the
          // model rather than guessing whether it is still valid. A blank model
          // resolves to the provider default at runtime (src/lib/ai/config.ts)
          // and the admin picker immediately reloads the new provider's live
          // list, so the admin only has to pick one again.
          if (isAIProvider(ai.provider)) {
            const prevProvider = (originalDoc as any)?.ai?.provider
            if (ai.provider !== prevProvider) ai.model = ''
          }
          // The field is a plain Payload text input, so aiApiKey arrives as:
          //  - the mask (admin did not touch the key) -> LEAVE IT ALONE
          //  - '__CLEAR__'                           -> remove the key
          //  - '' (emptied)                          -> remove the key
          //  - an already-encrypted value            -> store as-is
          //  - a plaintext string                    -> encrypt and store
          if (typeof ai.aiApiKey === 'string') {
            if (ai.aiApiKey === AI_KEY_MASK) {
              // Dropping the key from `data` makes Payload omit the column, so
              // the stored ciphertext survives untouched.
              //
              // It must NOT be "restored" from `originalDoc`: that document has
              // been through this field's own `afterRead` above, so it carries
              // the MASK, not the key. Copying it back overwrote the real key
              // with sixteen bullets — every AI call then failed with
              //   TypeError: Cannot convert argument to a ByteString because
              //   the character at index 0 has a value of 8226
              // (reproduced against the live DB; the previous guard had exactly
              // that bug, because `prev` was the mask too).
              delete (ai as Record<string, unknown>).aiApiKey
            } else if (ai.aiApiKey === '__CLEAR__' || ai.aiApiKey.length === 0) {
              ai.aiApiKey = ''
            } else if (!isEncryptedSecret(ai.aiApiKey)) {
              // A Local API caller can legitimately hand back the ciphertext it
              // just read (no user ⇒ no mask); re-encrypting it would make the
              // key undecryptable.
              ai.aiApiKey = encryptSecret(ai.aiApiKey)
            }
          }
        }
        return data
      },
    ],
    afterChange: [
      // Keep the central AI resolver cache + env bridge in sync (docs §19 / §11).
      ({ req }) => {
        invalidateAICache()
        syncAIEnv(req?.payload)
        return
      },
      // Invalidate the cached storage config so provider switches take effect
      // immediately (the adapter reads it per-request, but the cache has a TTL).
      () => {
        invalidateStorageConfig()
        return undefined
      },
      // Invalidate the cached currency config so CMS currency changes (code,
      // symbol, decimals, separators) take effect without a server restart.
      () => {
        invalidateCurrencyConfig()
        return undefined
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        brandContactTab,
        maintenanceTab,
        mapTab,
        currencyTab,
        storageTab,
        themeTab,
        aiTab,
        legalTab,
        pageSeoTab,
      ],
    },
  ],
}
