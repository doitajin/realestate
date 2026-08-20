# Plan: Add Latest Free-Tier Models to Central AI Configuration

**Date:** 2026-08-20
**Status:** Plan only — NOT yet implemented.
**Depends on:** `2026-08-20-central-ai-config-impl.md` (central AI config must exist — it does).

## Goal
Add the current (Aug 2026) free-tier / free-to-start models to the centralized AI
configuration so a super admin setting up the portal can pick a **$0-cost** model
per provider for both (a) the property-field generator and (b) the customer chatbot.
No per-user keys; one org-wide model, chosen from a curated free list.

## Research findings (Aug 2026, web-verified)
- **Google Gemini** — free tier: `gemini-2.5-flash`, `gemini-2.5-flash-lite`,
  `gemini-3-flash`, `gemini-3.1-flash-lite` (reduced quotas, ~1,500 RPD for Flash).
  Keep `gemini-2.5-flash` as default (stable, well-supported). Add the Flash-Lite
  variants as cheaper free options.
- **OpenAI** — no standing free API tier; cheapest mini: `gpt-4.1-mini`,
  `gpt-4o-mini` (paid, very low cost). List as low-cost options (NOT free). Keep
  `gpt-4.1-mini` default. Add `gpt-4o-mini` for cheaper fallback.
- **Anthropic (Claude)** — no free API tier (`claude-*` all paid). Cheapest:
  `claude-haiku-4-5` (successor to Haiku 3.5), `claude-sonnet-4-5`, `claude-opus-4-5`.
  Keep `claude-sonnet-4-5` default; add `claude-haiku-4-5` as the cheap option.
  NOTE: current code has `claude-sonnet-4-5` which rounds to the live Sonnet 4.5.
- **Mistral** — "Experiment" free tier gives $0 access (rate-limited, ~1B tokens/mo)
  to ALL models incl. `mistral-large-latest`. Also `mistral-small-3.2` / `mistral-small-4`
  are cheap. Add `mistral-small-latest` (free-tier eligible) alongside `mistral-large-latest`.
- **OpenRouter** — genuine free `:free` models (no card for many): top picks
  `google/gemma-4-26b-a4b-it:free`, `openai/gpt-oss-20b:free`, `meta-llama/llama-4-scout:free`
  (10M context), `deepseek/deepseek-r1:free`, `qwen/qwen3-coder:free`, plus the
  `openrouter/auto` router. Keep `openrouter/auto` default; add the curated `:free` list.

## Files to change

### 1. `src/lib/ai/models.ts`
- Add `FREE_MODELS` catalog: `Record<AIProvider, { value: string; label: string; free: boolean }[]>`.
  Curated, free-first list per provider with `free: true/false` flag.
- Update `DEFAULT_MODELS` to the best free/default per provider:
  - google → `gemini-2.5-flash`
  - openai → `gpt-4.1-mini` (low-cost, not free)
  - anthropic → `claude-haiku-4-5` (cheapest Claude) — OR keep sonnet; decide below
  - mistral → `mistral-small-latest` (free-tier eligible) — OR keep large
  - openrouter → `openrouter/auto`
- Keep `AI_PROVIDERS`, `AI_PROVIDER_LABELS`, `isAIProvider` unchanged.

**Decision for defaults (pick ONE):**
- Option A (cost-first): default each provider to its cheapest free/low-cost model
  (gemini-2.5-flash, gpt-4.1-mini, claude-haiku-4-5, mistral-small-latest, openrouter/auto).
- Option B (quality-first): keep current defaults (sonnet-4-5, mistral-large) which are
  paid but higher quality; free models still selectable in dropdown.
→ **Recommend Option A** for a portal that wants $0 operating cost by default, while
  still letting the super admin upgrade to a paid model via the dropdown.

### 2. `src/payload.config.ts` (plugin `providers` array, lines ~184-190)
- Each provider entry's `models: []` list → populate from `FREE_MODELS` so the
  property-field generator dropdown shows the real free options (not a single item).
- `defaultModel` → match `DEFAULT_MODELS`.
- This is the array that drives the in-editor "which model generates this field" choice.

### 3. `src/globals/SiteSettings.ts` (AI tab, ~line 461 `model` field)
- Change the `model` field from free-text `text` to a **`select`** sourced from
  `FREE_MODELS[provider]` (dynamic: options depend on chosen provider), with `free`
  badge in label. This makes the central model picker show only valid free models and
  prevents typos. Keep `admin.description` noting free vs paid.
- Note: Payload `select` options can't be dynamic off another field without a custom
  component; pragmatic approach = populate all free models grouped, OR use a custom
  client component that filters by `provider`. Simpler: keep `text` but add a
  `validate` that checks the value is in the union of `FREE_MODELS`. → **Use text +
  validate** to avoid a custom component; document the recommended free values in description.

### 4. `.env.example`
- Update `AI_MODEL=gemini-2.5-flash` (already correct) and add commented free
  alternatives per provider.

## Verification (must pass before claiming done)
- `npm run generate:importmap` ✓
- `npx tsc --noEmit` ✓
- `npm run lint` (0 errors) ✓
- `npm run build` ✓
- `npm run test:int` (45/45) ✓
- Manual smoke (optional, needs a real key): super admin sets a free model
  (e.g. `gemini-2.5-flash` or `openrouter/auto` + a `:free` model), confirm
  property Generate button + customer chatbot use it.

## Out of scope
- Auto-detecting live free quota / rate limits (provider-specific, volatile).
- Per-model pricing UI. Serverless env-bridge caveat unchanged.
