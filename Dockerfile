# syntax=docker/dockerfile:1

# -----------------------------------------------
# Production Dockerfile — Next.js standalone output
# -----------------------------------------------
# Requirements at runtime (inject via env):
#   DATABASE_URL, PAYLOAD_SECRET, SERVER_URL
#   Optional: SMTP_*, S3_*, QDRANT_URL, MEDIA_HOSTS, etc.
#
# When S3 is NOT configured, mount a volume at /app/media
# for persistent local disk uploads.
#
# IMPORTANT — public env vars:
#   `NEXT_PUBLIC_*` values are inlined into the JS bundle by `next build`, so
#   they CANNOT be changed at runtime. Leave `NEXT_PUBLIC_SERVER_URL` unset
#   here and set `SERVER_URL` when starting the container instead; the app
#   resolves its base URL per request (src/lib/runtimeEnv.ts) and re-publishes
#   it to the browser via `window.__ENV__`.
# -----------------------------------------------

FROM node:22-alpine AS base

# ---------- Dependencies ----------
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
# .npmrc sets legacy-peer-deps=true; without it `npm ci` can fail on conflicts
# that the lockfile would otherwise tolerate locally.
COPY .npmrc ./
COPY patches ./patches
RUN npm ci

# ---------- Builder ----------
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Dummy values so config resolution succeeds during build.
# Real secrets are injected at runtime.
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV PAYLOAD_SECRET=dummy-build-secret-32-chars-long

RUN npm run build

# ---------- Migrator ----------
# One-shot image that applies Payload/Drizzle migrations. Built from `builder`
# because the runner stage ships only the traced standalone output and has
# neither the Payload CLI nor src/migrations.
#
#   docker run --rm --env-file .env.production <image>:<sha>-migrator
#
# Run BEFORE `docker compose up -d` — Payload never pushes the schema in
# production (see `push:` in src/payload.config.ts).
# Declared before `runner` so that `runner` remains the default build target.
FROM builder AS migrator
CMD ["npm", "run", "payload", "--", "migrate"]

# ---------- Runner ----------
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Runtime-resolved deployment origin — override with `-e SERVER_URL=https://...`
# when starting the container. Must NOT be a NEXT_PUBLIC_* var (build-frozen).
ENV SERVER_URL=http://localhost:3000

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

RUN mkdir .next media && chown nextjs:nodejs .next media

# Next.js standalone trace
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/media ./media

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Liveness: /api/health answers 200 only when the DB responds (SELECT 1).
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]
