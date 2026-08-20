# Central AI Configuration Plan

## Objective

Implement one centralized AI configuration for the entire real-estate portal.

The Super Admin configures the AI provider, API key, and model from **Site Settings → AI**. The database configuration is the primary live configuration.

Environment variables provide a safe fallback/bootstrap configuration when no database AI configuration exists.

There are **no per-user or per-agent API keys**.

---

## 1. Final Architecture

```text
Super Admin
    |
    v
Site Settings → AI
    |
    v
Database Configuration
    |
    | Primary
    v
Central AI Resolver
    |
    +-------------------+
    |                   |
    v                   v
Payload AI features   Custom AI features
    |                   |
    +---------+---------+
              |
              v
        Same provider
        Same key
        Same model
```

Environment variables sit underneath the database configuration as fallback:

```text
Database AI Configuration
        |
        | if completely absent
        v
Environment Configuration
        |
        | if unavailable
        v
AI Not Configured
```

---

# 2. Configuration Priority

The application must resolve AI configuration in this order:

1. **Database configuration**
2. **Environment fallback**
3. **AI disabled / not configured**

### Example

Database:

```env
provider=openai
apiKey=<encrypted-openai-key>
model=gpt-5.4-mini
```

Environment:

```env
AI_PROVIDER=google
AI_API_KEY=<google-fallback-key>
AI_MODEL=gemini-2.5-flash
```

Active configuration:

```text
OpenAI
```

The database always wins when a complete configuration exists.

---

# 3. Important Fallback Rule

Do **not** partially combine database and environment values.

For example:

```text
DB:
provider = openai
apiKey = empty

ENV:
provider = google
apiKey = google-key
```

Must NOT result in:

```text
OpenAI + Google API key
```

Instead:

```text
AI configuration incomplete
→ show configuration error
→ do not silently switch providers
```

Environment fallback should occur only when the database AI configuration is completely absent/unconfigured.

---

# 4. Site Settings → AI

Add a new **AI** tab to the existing `SiteSettings` global.

## Fields

### AI Enabled

```text
enabled
```

Type:

```text
checkbox
```

Default:

```text
true
```

### Provider

```text
provider
```

Options:

```text
google
openai
anthropic
mistral
openrouter
```

### API Key

```text
apiKey
```

Requirements:

- Server-side secret
- Masked in admin UI
- Never exposed to frontend clients
- Never returned through public APIs
- Support keeping the existing key without exposing it
- Support replacing the key
- Support clearing the key

### Model

```text
model
```

Optional.

If empty, use the provider's default model.

### Optional Description

Display:

> Central AI provider and credentials used by all AI features across the portal.

---

# 5. API Key Security

The database API key must not be treated as a normal public text field.

Recommended behavior:

```text
API Key
[ •••••••••••••••••• ]

[ Change API Key ]
```

When editing:

```text
Keep existing key
OR
Enter new key
OR
Clear key
```

The API key must:

- Never be sent to the browser as plaintext
- Never appear in API responses
- Never appear in logs
- Never be included in error messages
- Never be included in client-side JavaScript
- Never be exposed to agents/users
- Be encrypted at rest where practical

---

# 6. Role Permissions

## Super Admin

Can:

- View AI settings
- Change provider
- Change API key
- Change model
- Enable/disable AI
- Test connection

## Admin

Can:

- Use AI features

Cannot:

- Change provider
- View API key
- Change API key

## Agent

Can:

- Use permitted AI features

Cannot:

- Configure AI
- View API key

## Customer/Public User

Can:

- Use public/customer AI functionality where enabled

Cannot:

- View configuration
- View provider credentials
- Configure AI

---

# 7. Central AI Resolver

Create a single server-side AI configuration layer.

Recommended structure:

```text
src/lib/ai/
├── config.ts
├── provider.ts
├── models.ts
├── index.ts
└── errors.ts
```

## `config.ts`

Responsible for resolving:

```text
enabled
provider
apiKey
model
source
```

Possible result:

```ts
{
  enabled: true,
  provider: "openai",
  apiKey: "...",
  model: "gpt-5.4-mini",
  source: "database"
}
```

or:

```ts
{
  enabled: true,
  provider: "google",
  apiKey: "...",
  model: "gemini-2.5-flash",
  source: "environment"
}
```

Never return the API key to client-side code.

---

# 8. Provider Factory

Create one provider factory responsible for creating the AI SDK provider/model.

Conceptually:

```text
getAIModel()
      |
      +── google
      +── openai
      +── anthropic
      +── mistral
      +── openrouter
```

The rest of the application should not contain provider-specific configuration logic.

Avoid code such as:

```ts
google(...)
```

spread throughout the application.

Instead use:

```ts
const model = await getAIModel()
```

or the equivalent central server-side abstraction.

---

# 9. Provider SDK Dependencies

Install the SDK packages required by the supported providers.

For example:

```text
@ai-sdk/google
@ai-sdk/openai
@ai-sdk/anthropic
@ai-sdk/mistral
@ai-sdk/openrouter
```

Use lazy imports where appropriate so unused providers do not create unnecessary runtime initialization.

If a provider is selected but its SDK is unavailable:

```text
AI provider unavailable
→ clear server-side configuration error
→ no application crash
```

---

# 10. Payload AI Plugin

The Payload AI plugin must operate in **centralized mode**.

Do not enable per-user API keys.

Do not add:

```text
users.aiProvider
users.aiApiKey
```

Do not maintain a separate API key for each agent/admin.

Remove any existing custom logic that exists only to lock or protect those per-user fields.

---

# 11. Important Plugin Architecture Rule

Do not make the Payload AI plugin's build-time `providers` array the application's source of truth for live provider configuration.

The plugin's managed provider configuration is build-time oriented.

The application's actual runtime source of truth should be:

```text
Database AI settings
        ↓
Central AI resolver
        ↓
AI provider/model
```

Where integration with Payload AI requires an adapter, create the adapter rather than forking plugin internals unless absolutely necessary.

---

# 12. AI Features That Must Use Central Configuration

All AI functionality must resolve through the same central configuration.

## Property Content Generation

Use central AI configuration for:

```text
title
shortDescription
description
```

## Property Form AI Assistant

Use the same:

```text
provider
API key
model
```

## Document Translation

Use the same central AI configuration.

## Customer AI Assistant

Route:

```text
/api/ai/assistant
```

must use the same central resolver.

Remove hardcoded:

```text
google()
GOOGLE_GENERATIVE_AI_API_KEY
```

from the customer assistant.

---

# 13. Customer Assistant

Current architecture:

```text
/api/ai/assistant
      ↓
Google
      ↓
GOOGLE_GENERATIVE_AI_API_KEY
```

Change to:

```text
/api/ai/assistant
      ↓
getAISettings()
      ↓
getAIModel()
      ↓
selected central provider
```

This guarantees that:

```text
Property generation
Assistant
Translation
Customer chatbot
```

all use the same configured AI system.

---

# 14. AI Configuration Status

Add an AI status indicator in Site Settings.

Possible states:

```text
● Connected
● Not Configured
● Configuration Incomplete
● Provider SDK Missing
● Connection Failed
```

Example:

```text
AI Configuration

Provider
[ OpenAI ]

Model
[ gpt-5.4-mini ]

API Key
[ ••••••••••••••• ]

Source
Database

Status
● Connected

[ Test Connection ]
```

---

# 15. Test Connection

Add a server-side **Test Connection** action.

The action should:

1. Load central AI configuration.
2. Resolve provider.
3. Resolve model.
4. Make a minimal AI request.
5. Return success/failure.
6. Never return the API key.
7. Never expose provider credentials in errors.

Example success:

```text
AI connection successful.
Provider: OpenAI
Model: gpt-5.4-mini
```

Example failure:

```text
Unable to connect to the configured AI provider.
Check the API key, model, provider SDK, and provider account.
```

---

# 16. Environment Fallback

Add to `.env.example`:

```env
AI_PROVIDER=google
AI_API_KEY=
AI_MODEL=gemini-2.5-flash
```

These values are fallback configuration.

They are not the normal Super Admin configuration.

Use environment fallback when:

```text
Database AI configuration does not exist
```

This is useful for:

- Initial deployment
- Development
- Disaster recovery
- First-time setup
- Automated deployments
- Emergency fallback

---

# 17. Configuration Source

Internally track the source:

```text
database
environment
none
```

Example:

```ts
source: "database"
```

or:

```ts
source: "environment"
```

This should be used for diagnostics/admin status only.

Never expose the API key.

---

# 18. Environment Fallback Behavior

### Case 1 — Database configured

```text
DB:
provider = OpenAI
key = valid
model = gpt-5.4-mini

ENV:
Google
```

Result:

```text
OpenAI
```

### Case 2 — Database completely empty

```text
DB:
not configured

ENV:
Google
```

Result:

```text
Google
```

### Case 3 — Neither configured

```text
DB:
not configured

ENV:
not configured
```

Result:

```text
AI disabled/not configured
```

### Case 4 — Database incomplete

```text
DB:
provider = OpenAI
key = missing

ENV:
Google
```

Result:

```text
Configuration incomplete
```

Do not silently fall back to Google.

---

# 19. Live Switching

Changing the AI configuration in Site Settings should take effect without redeployment.

Example:

```text
Current:
Google
Gemini

Super Admin changes:
OpenAI
GPT model

Save
 ↓
Database updated
 ↓
Central resolver reads new configuration
 ↓
Next AI request uses OpenAI
```

No:

```text
npm run build
restart
redeploy
.env modification
```

should be required.

If configuration caching is introduced later, invalidate the cache whenever Site Settings changes.

---

# 20. Caching

Do not cache AI configuration permanently.

If caching is needed for performance:

```text
short-lived server-side cache
```

and invalidate it after:

```text
SiteSettings.ai
```

changes.

Never cache the API key in client-side storage.

---

# 21. Validation

When saving AI settings:

### Provider

Must be one of:

```text
google
openai
anthropic
mistral
openrouter
```

### API Key

Required when enabling database AI configuration.

### Model

Optional.

If omitted:

```text
provider default model
```

is used.

### Enabled

If disabled:

```text
AI features return a controlled "AI disabled" state.
```

---

# 22. Error Handling

Create centralized AI errors.

Examples:

```text
AI_NOT_CONFIGURED
AI_CONFIGURATION_INCOMPLETE
AI_PROVIDER_UNSUPPORTED
AI_PROVIDER_SDK_MISSING
AI_AUTHENTICATION_FAILED
AI_MODEL_UNAVAILABLE
AI_REQUEST_FAILED
AI_DISABLED
```

Do not leak:

- API keys
- internal environment values
- stack traces
- provider credentials

to public API responses.

---

# 23. AINotConfiguredNotice

Update the existing:

```text
src/components/admin/AINotConfiguredNotice.tsx
```

to use the central resolver.

For Super Admin:

> No central AI configuration is available. Configure AI under Site Settings → AI.

For normal users:

> AI features are currently unavailable.

Do not expose infrastructure details to normal users.

---

# 24. Recommended Files

```text
src/
├── lib/
│   └── ai/
│       ├── config.ts
│       ├── provider.ts
│       ├── models.ts
│       ├── index.ts
│       └── errors.ts
│
├── globals/
│   └── SiteSettings.ts
│
├── components/
│   └── admin/
│       └── AINotConfiguredNotice.tsx
│
└── app/
    └── (frontend)/
        └── api/
            └── ai/
                └── assistant/
                    └── route.ts
```

Also review:

```text
src/payload.config.ts
src/collections/Users.ts
src/collections/Properties.ts
.env
.env.example
```

---

# 25. Implementation Phases

## Phase 1 — Audit Existing AI Implementation

Review:

- Payload AI plugin configuration
- Existing user AI fields
- Existing provider configuration
- Existing AI routes
- Existing AI components
- Existing environment variables
- Existing `SiteSettings`
- Existing access control

Deliverable:

```text
Complete list of current AI configuration paths
```

---

## Phase 2 — Remove Per-User AI Keys

Remove:

```text
users.aiProvider
users.aiApiKey
```

Remove related:

- Fields
- Validation
- UI
- Access rules
- Custom locking plugins
- Environment flags

Verify that no code references remain.

---

## Phase 3 — Build Central AI Configuration

Create:

```text
src/lib/ai/config.ts
src/lib/ai/provider.ts
src/lib/ai/models.ts
src/lib/ai/index.ts
src/lib/ai/errors.ts
```

Implement:

```text
getAISettings()
getAIModel()
getAIProvider()
isAIConfigured()
getAIStatus()
```

---

## Phase 4 — Add Site Settings AI Tab

Add:

```text
AI Enabled
Provider
API Key
Model
```

Implement:

- Super Admin access
- Masked API key
- Secure update
- Clear key
- Validation
- Status display
- Test Connection

---

## Phase 5 — Implement DB → ENV Resolution

Implement exactly:

```text
complete DB config
    ↓
use DB

otherwise
    ↓

complete ENV config
    ↓
use ENV

otherwise
    ↓

not configured
```

Never merge partial configurations.

---

## Phase 6 — Integrate Providers

Support:

```text
Google
OpenAI
Anthropic
Mistral
OpenRouter
```

Use a provider factory.

Keep provider-specific SDK logic inside the AI layer.

---

## Phase 7 — Integrate Payload AI

Configure Payload AI for centralized usage.

Ensure:

```text
allowUserApiKeys = false
```

Do not create user API-key fields.

Use an adapter where required rather than modifying plugin internals.

---

## Phase 8 — Integrate Property AI

Verify:

```text
title generation
shortDescription generation
description generation
AI assistant
```

all use central configuration.

---

## Phase 9 — Integrate Translation

Verify document translation uses:

```text
getAIModel()
```

and does not contain hardcoded provider/key logic.

---

## Phase 10 — Integrate Customer Assistant

Update:

```text
src/app/(frontend)/api/ai/assistant/route.ts
```

Remove hardcoded Google configuration.

Use:

```text
getAISettings()
getAIModel()
```

---

## Phase 11 — Add Connection Testing

Implement:

```text
Test Connection
```

for Super Admin.

Return safe diagnostic results.

---

## Phase 12 — Testing

Run:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Then test:

### Test 1

DB configured with Google.

Expected:

```text
Google
```

### Test 2

DB configured with OpenAI.

Expected:

```text
OpenAI
```

### Test 3

DB empty + ENV Google.

Expected:

```text
Google
```

### Test 4

DB incomplete + ENV Google.

Expected:

```text
Configuration incomplete
```

### Test 5

DB and ENV empty.

Expected:

```text
AI not configured
```

### Test 6

Change provider in Site Settings.

Expected:

```text
Next AI request uses new provider
```

without redeployment.

### Test 7

Agent opens Users.

Expected:

```text
No API key fields
```

### Test 8

Agent uses property AI.

Expected:

```text
AI works using central configuration
```

### Test 9

Customer uses:

```text
/api/ai/assistant
```

Expected:

```text
Same central provider/model
```

### Test 10

Inspect browser network responses.

Expected:

```text
API key never exposed
```

---

# 26. Final Architecture Rules

These rules should be treated as non-negotiable:

1. **One central AI configuration.**
2. **Database is the primary live configuration.**
3. **Environment variables are fallback/bootstrap configuration.**
4. **Never merge partial DB and ENV configuration.**
5. **No per-user API keys.**
6. **No API keys in client-side code.**
7. **API keys must be protected/encrypted at rest.**
8. **All AI features use the central AI resolver.**
9. **Customer AI must not have its own provider/key configuration.**
10. **Provider-specific logic stays inside the AI service layer.**
11. **Super Admin is the only role allowed to configure AI.**
12. **Provider changes should not require redeployment.**
13. **Payload AI plugin should not be treated as the runtime configuration authority.**
14. **Do not fork Payload AI internals unless an adapter cannot solve the integration.**
15. **All AI failures must be controlled and non-sensitive.**

---

# 27. Final Configuration Model

The final system should behave like this:

```text
                 ┌──────────────────────────┐
                 │       Super Admin        │
                 └────────────┬─────────────┘
                              │
                              ▼
                 ┌──────────────────────────┐
                 │     Site Settings → AI   │
                 │                          │
                 │ Provider                 │
                 │ API Key                  │
                 │ Model                    │
                 │ Enabled                  │
                 └────────────┬─────────────┘
                              │
                              ▼
                 ┌──────────────────────────┐
                 │    Database AI Config    │
                 └────────────┬─────────────┘
                              │
                       primary source
                              │
                              ▼
                 ┌──────────────────────────┐
                 │    Central AI Resolver   │
                 └────────────┬─────────────┘
                              │
              ┌───────────────┼───────────────┐
              │               │               │
              ▼               ▼               ▼
         Property AI      Translation     Customer AI
              │               │               │
              └───────────────┼───────────────┘
                              │
                              ▼
                       Selected Provider


Fallback:

Database not configured
          ↓
AI_PROVIDER
AI_API_KEY
AI_MODEL
          ↓
Environment provider
```

## Final Decision

**Use the hybrid architecture:**

> **Database configuration = primary/live source**
>
> **Environment variables = fallback/bootstrap source**

This is the recommended architecture for the portal.
