# Architecture & Operation Guide: `globals/site-settings` (Central AI & Multimodal Models)

This guide documents the complete architecture, configuration, fallback mechanics, encryption, and multimodal model usage for `globals/site-settings` in Payload CMS.

---

## 1. Core Concept & Scope

`globals/site-settings` is a Payload CMS **Global Document** (`slug: 'site-settings'`).
The **Central AI System** configured under `site-settings.ai`:
- Is the **single source of truth** for all platform AI operations (property description generation, English/Arabic translation, AI listing assistant, customer chatbot).
- Supports 5 AI Providers: **Google (Gemini)**, **OpenAI**, **Anthropic (Claude)**, **Mistral**, **OpenRouter**.
- All 5 providers natively support **Multimodal inputs** (Text, Vision/Images, and Documents).

---

## 2. Dynamic Model Architecture

Models are discovered live from each provider — there is no hardcoded catalog. Provider model lists change constantly, and a bundled list always went stale and silently hid newly released models.

### A. Live Model Discovery
The endpoint `GET /api/ai/models?provider=<provider>&refresh=true`:
- Queries the chosen provider's own REST API directly (OpenRouter, Google, OpenAI, Anthropic, Mistral).
- Returns every model the account can actually use, annotated with `free` where the provider exposes that info.
- Requires an API key for all providers except OpenRouter; keys are resolved DB-first (Site Settings) then `.env`.

### B. Admin Model Picker
The custom field component `src/components/admin/AIModelSelect.tsx` replaces the built-in Payload select:
- Fetches live models automatically when the provider changes.
- Preserves any previously saved model id even if it is not in the live list, so a value is never silently lost.
- Shows a `reason` message (`no_key`, `fetch_failed`, `unsupported`) when live discovery cannot run.

---

## 3. Resolution Order & Fallbacks

When calling `getAISettings()` from [`src/lib/ai/config.ts`](file:///d:/gazelle/Demos/applications/realestate/src/lib/ai/config.ts):

1. **Database Primary**: `site-settings.ai` provider & model are authoritative.
2. **Key Backup**: If DB has provider/model set but no API key, the system falls back to `.env` (`AI_API_KEY` or `<PROVIDER>_API_KEY`).
3. **Env Fallback**: Full `.env` fallback (`AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`) only activates when no DB config exists.
4. **Explicit Disable**: If `enabled: false` in DB, AI remains disabled platform-wide.

---

## 4. Multimodal Code Example

All providers instantiate standard Vercel AI SDK `LanguageModel` instances via `createProviderModel()`:

```typescript
import { getAISettings } from '@/lib/ai/config'
import { createProviderModel } from '@/lib/ai/provider'
import { generateText } from 'ai'

async function analyzePropertyImage(imageUrl: string) {
  const settings = await getAISettings()
  if (!settings || !settings.enabled) throw new Error('AI not configured')

  const model = await createProviderModel({
    provider: settings.provider,
    apiKey: settings.apiKey,
    model: settings.model,
  })

  const { text } = await generateText({
    model,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Analyze this property photo and list key features:' },
          { type: 'image', image: imageUrl },
        ],
      },
    ],
  })

  return text
}
```

---

## 5. Security & Access Control

- **Role Requirement**: Editing `ai.*` fields requires `super_admin` role (`aiConfigWrite` / `aiSecretRead`).
- **Encryption**: Secret API keys are encrypted at rest with **AES-256-GCM** ([`src/lib/ai/crypto.ts`](file:///d:/gazelle/Demos/applications/realestate/src/lib/ai/crypto.ts)).
- **Key Masking (default Payload text field + `afterRead` hook)**:
  - The admin renders Payload's standard text input, prefilled with `••••••••••••••••` when a key is stored — the ciphertext never reaches the browser.
  - `••••••••••••••••` (unchanged) = Preserve existing encrypted key in DB.
  - `""` (cleared) = Remove key; the `.env` key becomes the backup.
  - Plaintext string = Encrypt & store.
  - Server-side resolution uses the Local API (no `req.user`), so it still reads the real ciphertext.
