# syntax=docker/dockerfile:1

# Alpine is safe here: no next/image, so no sharp, and postgresql17-client is one package.
# pg_dump must match the server's major version or dumps fail, which is why 17 is pinned.
FROM node:20-alpine AS builder
WORKDIR /app

# devDependencies are audit-only (puppeteer-core, axe-core, ~200 MB), so they never
# enter any layer.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

# SITE_URL must be present at BUILD time: canonical URLs and page metadata are baked in.
# Only sitemap.xml and robots.txt read it per request.
ARG SITE_URL
ENV SITE_URL=${SITE_URL}
RUN test -n "$SITE_URL" || (echo "build-arg SITE_URL is required" >&2; exit 1)
RUN npm run build


FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# postgresql-client: scripts/backup.sh needs pg_dump, db:setup needs psql.
# tar/gzip come from busybox; rsync is for the off-site copy in backup.sh.
# bash: scripts/backup.sh is bash, not POSIX sh.
# postgresql-client: backup.sh needs pg_dump, the schema needs psql.
# tar/gzip/find come from busybox; rsync is for backup.sh's off-site copy.
RUN apk add --no-cache bash postgresql17-client rsync tini

# The standalone trace: server.js plus only the node_modules the server reaches.
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static     ./.next/static

# Source the cron scripts import directly. The traced node_modules already contains pg,
# because the app's own routes use lib/db.js.
COPY --chown=node:node lib ./lib
COPY --chown=node:node db ./db
COPY --chown=node:node scripts ./scripts

# Create these in the image so the named volumes inherit node's ownership on first mount.
# 0700: these hold member ID documents and database dumps.
RUN mkdir -p /app/storage/documents /app/backups \
 && chown -R node:node /app/storage /app/backups \
 && chmod 700 /app/storage/documents /app/backups

USER node
EXPOSE 3000

# tini reaps zombies so `docker compose exec` of the cron scripts leaves nothing behind.
ENTRYPOINT ["/sbin/tini", "--"]
# standalone ships its own server; HOSTNAME must be 0.0.0.0 to accept from outside.
ENV HOSTNAME=0.0.0.0 PORT=3000
CMD ["node", "server.js"]
