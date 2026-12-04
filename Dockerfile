# syntax=docker/dockerfile:1.7
#
# Musée 2046 — Museum of Human Achievements
# Multi-stage build: a full Node toolchain builds the site, and only the built
# files + a dependency-free Node server (server/serve.mjs) go into the final
# image. The Inworld API key is NOT baked in: pass it at run time.
#
#   docker build -t musee-2046 .
#   docker run --rm -p 8080:8080 --env-file .env musee-2046
#   → http://localhost:8080

ARG NODE_VERSION=22

# ---------------------------------------------------------------- 1. deps
# Dependencies only, so this layer is cached until package*.json changes.
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# ---------------------------------------------------------------- 2. build
FROM deps AS build
# Build-time options (Vite inlines VITE_* into the client bundle).
ARG VITE_CASSE_SITE_URL=""
ENV VITE_CASSE_SITE_URL=${VITE_CASSE_SITE_URL}
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
COPY server ./server
RUN npm run build \
 && node server/precompress.mjs dist \
 && rm -f dist/models/.gitkeep

# ---------------------------------------------------------------- 3. runtime
FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production \
    PORT=8080 \
    HOST=0.0.0.0
WORKDIR /app

# The server needs ESM ("type": "module"), its own two files, and the script
# data the voice proxy checks lines against — nothing from node_modules.
COPY --chown=node:node package.json ./
COPY --chown=node:node server/serve.mjs server/tts.js ./server/
COPY --chown=node:node src/rooms.js src/scenario.js src/ttsLines.js ./src/
COPY --from=build --chown=node:node /app/dist ./dist

USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/healthz" >/dev/null || exit 1
CMD ["node", "server/serve.mjs"]
