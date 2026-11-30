FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
# better-sqlite3 ships prebuilt binaries and sets gypfile:false, but the npm
# bundled in this image still tries node-gyp (no python here). Nothing we
# depend on needs an install script, so skip them.
RUN npm ci --omit=dev --ignore-scripts

COPY src ./src

RUN mkdir -p /app/data && chown -R node:node /app/data
USER node

EXPOSE 4000
CMD ["node", "src/index.js"]
