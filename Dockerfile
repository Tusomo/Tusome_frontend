# Smart Revision web — Next.js 16 standalone server.
# Use Debian (glibc) instead of Alpine (musl) so the glibc @next/swc binary
# resolved by the lockfile can load; Alpine forces the WASM fallback that
# Turbopack builds do not support.
FROM node:22-bookworm-slim AS deps
WORKDIR /app
# npm ci installs exactly the committed lockfile; .npmrc keeps the legacy-peer-deps
# resolver mode the lockfile was generated with.
COPY package.json package-lock.json .npmrc ./
RUN npm ci

FROM node:22-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Inlined into the client bundle at build time, so it must be a build arg: the
# tutor upload hint and pre-check then match the API's UPLOAD_MAX_DOCUMENT_MB.
ARG NEXT_PUBLIC_UPLOAD_MAX_DOCUMENT_MB=50
ENV NEXT_PUBLIC_UPLOAD_MAX_DOCUMENT_MB=$NEXT_PUBLIC_UPLOAD_MAX_DOCUMENT_MB
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Git cannot track empty directories, so a fresh clone has no public/ at all.
# Create it here so the runner stage always has something to copy.
RUN mkdir -p public
# The API base URL is read at request time by route handlers, not baked in.
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3320

RUN groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

# Next writes runtime caches under .next, but the copies above are owned by root.
RUN mkdir -p .next/cache && chown -R nextjs:nodejs /app

USER nextjs
EXPOSE 3320

# Probe an app route, not `/` (which redirects to /login). The runner has no curl,
# so use node's built-in fetch.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3320/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npm", "run", "start"]
