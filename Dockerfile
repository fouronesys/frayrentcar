# ==============================================================================
# Fray Rent Car — Unified Production Image for CapRover
# Serves:
#   - PWA (Expo Web)       -> /
#   - Admin Panel (React)  -> /admin
#   - API Server (Express) -> /api
#   - Fleet Photos         -> /data/uploads (CapRover Persistent Directory)
# ==============================================================================

FROM node:24-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@10.26.1 --activate
WORKDIR /app

# --- Build stage --------------------------------------------------------------
FROM base AS builder

ARG VITE_CLERK_PUBLISHABLE_KEY=""
ARG VITE_CLERK_PROXY_URL=""
ARG EXPO_PUBLIC_DOMAIN="frayrentcar.com"

ENV VITE_CLERK_PUBLISHABLE_KEY=$VITE_CLERK_PUBLISHABLE_KEY
ENV VITE_CLERK_PROXY_URL=$VITE_CLERK_PROXY_URL
ENV EXPO_PUBLIC_DOMAIN=$EXPO_PUBLIC_DOMAIN

# Copy all workspace manifests so pnpm --frozen-lockfile resolves every importer
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json tsconfig.base.json ./
COPY lib ./lib
COPY artifacts/api-server/package.json ./artifacts/api-server/
COPY artifacts/admin-panel/package.json ./artifacts/admin-panel/
COPY artifacts/mobile/package.json ./artifacts/mobile/
COPY artifacts/mockup-sandbox/package.json ./artifacts/mockup-sandbox/
COPY scripts/package.json ./scripts/

# Install full workspace dependencies (including devDependencies needed to build)
RUN pnpm install --frozen-lockfile

COPY artifacts/api-server ./artifacts/api-server
COPY artifacts/admin-panel ./artifacts/admin-panel
COPY artifacts/mobile ./artifacts/mobile

# 1. Build shared workspace packages
RUN pnpm run typecheck:libs

# 2. Build Admin Panel mounted at /admin/
RUN NODE_ENV=production PORT=3000 BASE_PATH=/admin/ pnpm --filter @workspace/admin-panel run build

# 3. Build Mobile App as installable PWA (Expo Web)
RUN NODE_ENV=production pnpm --filter @workspace/mobile run build:web

# 4. Build Express API Server bundle
RUN NODE_ENV=production pnpm --filter @workspace/api-server run build

# --- Runtime stage ------------------------------------------------------------
FROM base AS runner

WORKDIR /app

# Copy all workspace manifests so pnpm --frozen-lockfile validates the lockfile cleanly
COPY --from=builder /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml ./
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/artifacts/api-server/package.json ./artifacts/api-server/
COPY --from=builder /app/artifacts/admin-panel/package.json ./artifacts/admin-panel/
COPY --from=builder /app/artifacts/mobile/package.json ./artifacts/mobile/
COPY --from=builder /app/artifacts/mockup-sandbox/package.json ./artifacts/mockup-sandbox/
COPY --from=builder /app/scripts/package.json ./scripts/

# Copy compiled production artifacts
COPY --from=builder /app/artifacts/api-server/dist ./artifacts/api-server/dist
COPY --from=builder /app/artifacts/admin-panel/dist/public ./public/admin
COPY --from=builder /app/artifacts/mobile/dist ./public/pwa

# Install runtime dependencies for api-server and db (including drizzle-kit for `db run push`)
RUN pnpm install --frozen-lockfile --filter @workspace/api-server... --filter @workspace/db...

ENV NODE_ENV=production
ENV PORT=80
ENV SERVE_STATIC=true
ENV UPLOADS_DIR=/data/uploads
ENV ADMIN_DIST_DIR=/app/public/admin
ENV PWA_DIST_DIR=/app/public/pwa

RUN mkdir -p /data/uploads

EXPOSE 80

CMD ["sh", "-c", "pnpm --filter @workspace/db run push-force && exec node --enable-source-maps artifacts/api-server/dist/index.mjs"]
