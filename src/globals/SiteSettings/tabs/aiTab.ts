import type { Tab, FieldAccess } from 'payload'
import { collections as labels } from '@/i18n'
import { AI_KEY_MASK } from '@/lib/ai/crypto'

// AI configuration is super_admin-only to configure (docs rule #11).
const aiConfigWrite: FieldAccess = ({ req: { user } }) => user?.role === 'super_admin'
// The API key field is readable only by super_admin (never exposed to agents/clients).
const aiSecretRead: FieldAccess = ({ req: { user } }) => user?.role === 'super_admin'

export const aiTab: Tab = {
  label: labels['site-settings'].tabs['ai'],
  fields: [
    {
      type: 'group',
      name: 'ai',
      label: labels['site-settings'].fields['ai'],
      admin: {
        description:
          labels['site-settings'].descriptions[
            'ai.one-provider-model-powers-every-ai-featu'
          ],
        components: {
          afterInput: [{ path: '@/components/admin/AIStatusPanel#default' }],
        },
      },
      fields: [
        {
          name: 'enabled',
          type: 'checkbox',
          defaultValue: true,
          label: labels['site-settings'].fields['ai.enabled'],
          access: { read: aiSecretRead, update: aiConfigWrite },
        },
        {
          name: 'provider',
          type: 'select',
          defaultValue: 'google',
          required: true,
          label: labels['site-settings'].fields['ai.provider'],
          options: [
            { label: labels['site-settings'].options['ai.provider']['0'], value: 'google' },
            { label: labels['site-settings'].options['ai.provider']['1'], value: 'openai' },
            {
              label: labels['site-settings'].options['ai.provider']['2'],
              value: 'anthropic',
            },
            {
              label: labels['site-settings'].options['ai.provider']['3'],
              value: 'mistral',
            },
            {
              label: labels['site-settings'].options['ai.provider']['4'],
              value: 'openrouter',
            },
          ],
          admin: {
            description:
              labels['site-settings'].descriptions[
                'ai.provider.which-ai-service-powers-all-ai-features-'
              ],
          },
          access: { read: aiSecretRead, update: aiConfigWrite },
        },
        {
          name: 'model',
          // MUST stay `text`, never `select`. A `select` field is a
          // Postgres ENUM (`enum_site_settings_ai_model`), so the
          // database only accepts the option values declared here —
          // while the live model list is discovered at runtime from the
          // provider. Declaring the single `''` placeholder made every
          // real model id fail the INSERT with
          //   invalid input value for enum enum_site_settings_ai_model
          // even though the custom `validate` below accepted it. As
          // `text` the column is a plain varchar and any live id stores.
          type: 'text',
          label: labels['site-settings'].fields['ai.model'],
          required: false,
          // The choices are fetched live from the provider by the custom
          // field component below, so nothing is hardcoded and new
          // provider models appear without a code change. An empty
          // string means "use the provider default" (`DEFAULT_MODELS`).
          validate: (val: unknown) => {
            if (val === undefined || val === null || val === '') return true
            if (typeof val === 'string' && val.trim().length > 0) return true
            return 'Invalid model string.'
          },
          admin: {
            condition: (data: any) => !!data?.ai?.provider,
            description:
              labels['site-settings'].descriptions[
                'ai.model.select-a-multimodal-model-or-leave-as-au'
              ],
            width: '50%',
            // Replaces the static select UI: lists EVERY model the
            // provider account can use, fetched live from
            // /api/ai/models for the chosen provider.
            components: {
              Field: '@/components/admin/AIModelSelect#default',
            },
          },
          access: { read: aiSecretRead, update: aiConfigWrite },
        },
        {
          name: 'aiApiKey',
          type: 'text',
          label: labels['site-settings'].fields['ai.aiApiKey'],
          required: false,
          access: { read: aiSecretRead, update: aiConfigWrite },
          hooks: {
            // Default Payload text input: the stored ciphertext must
            // never reach the browser, so authenticated reads return a
            // mask. Local API reads (no user) — used by the server-side
            // AI resolver — still get the real value.
            afterRead: [
              ({ value, req }) =>
                req?.user && typeof value === 'string' && value.length > 0
                  ? AI_KEY_MASK
                  : value,
            ],
          },
          admin: {
            condition: (data: any) => !!data?.ai?.provider,
            description:
              labels['site-settings'].descriptions[
                'ai.aiApiKey.the-secret-api-key-for-the-provider-abov'
              ],
          },
        },
      ],
    },
  ],
}
