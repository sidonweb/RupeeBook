# Single-container image for Railway (or any host that runs one container).
# The Express server serves both /api and the built React client.
# Local `docker compose up` does NOT use this file: it builds server/ and
# client/ separately (nginx in front).

# --- Build the client ---------------------------------------------------------
FROM node:24-bookworm-slim AS client

WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci

COPY client/ ./
# VITE_* values are compiled into the bundle. On Railway, set VITE_SHOP_NAME as
# a service variable; Railway passes variables to the build as build args.
ARG VITE_SHOP_NAME
ARG VITE_API_BASE_URL
ENV VITE_SHOP_NAME=$VITE_SHOP_NAME VITE_API_BASE_URL=$VITE_API_BASE_URL
# envDir is '..' in vite.config.js; there is no .env in the image, so only the
# ENV above is used.
RUN npm run build

# --- Runtime --------------------------------------------------------------------
FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production \
    DATABASE_PATH=/app/data/rupeebook.db \
    CLIENT_DIST_PATH=/app/public

COPY server/package.json server/package-lock.json server/.npmrc ./
# See server/Dockerfile: better-sqlite3 ships prebuilt binaries; skip install scripts.
RUN npm ci --omit=dev --ignore-scripts

COPY server/src ./src
COPY --from=client /app/client/dist ./public

# Runs as root on purpose: Railway mounts volumes owned by root, so the
# non-root `node` user could not write the SQLite file at /app/data.
RUN mkdir -p /app/data

# Railway sets PORT; 4000 is the fallback for running this image elsewhere.
EXPOSE 4000
CMD ["node", "src/index.js"]
