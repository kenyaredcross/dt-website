# syntax=docker/dockerfile:1

# Kenya Red Cross Digital Transformation website (Next.js, standalone output).
#
# Build:  docker build -t dt-web-client .
# Run:    docker compose up -d   (see compose.yaml)
#
# NEXT_PUBLIC_* values are inlined into the browser bundle at build time, so
# pass them as build args. Server-side code also reads them at runtime, so set
# them in the runtime environment (.env / env_file) too.

ARG NODE_VERSION=24-alpine

# ── dependencies ────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ── build ───────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS build
WORKDIR /app
ARG NEXT_PUBLIC_FRAPPE_URL=https://dt.redcross.or.ke
ARG NEXT_PUBLIC_SITE_URL=https://digital.redcross.or.ke
ENV NEXT_PUBLIC_FRAPPE_URL=${NEXT_PUBLIC_FRAPPE_URL} \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_OUTPUT=standalone \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ── runtime ─────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS runtime
WORKDIR /app
ARG NEXT_PUBLIC_FRAPPE_URL=https://dt.redcross.or.ke
ARG NEXT_PUBLIC_SITE_URL=https://digital.redcross.or.ke
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEXT_PUBLIC_FRAPPE_URL=${NEXT_PUBLIC_FRAPPE_URL} \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}

# Run as an unprivileged user. Application files stay owned by root so the
# server process cannot modify its own code; only the cache dir is writable.
RUN addgroup -S -g 1001 nextjs && adduser -S -u 1001 -G nextjs -h /app nextjs
COPY --from=build /app/public ./public
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
RUN mkdir -p .next/cache && chown nextjs:nextjs .next/cache

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
