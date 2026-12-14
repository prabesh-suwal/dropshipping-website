# Deploying Droppershub to Ubuntu

Production deployment for a single Ubuntu server: the Next.js app runs in a
Docker container, PostgreSQL runs directly on the OS, and Nginx fronts
everything with HTTPS via Let's Encrypt.

```text
                        ┌──────────────────────────────────────┐
                        │              Ubuntu host             │
                        │                                      │
  browser ── HTTPS ──►  │  Nginx (80/443)  ──►  app container  │
                        │        │                   │         │
                        │        │            (network_mode:   │
                        │        │             host, so it      │
                        │        │             reaches Postgres│
                        │        │             via localhost)  │
                        │        ▼                   │         │
                        │  PostgreSQL 17 (OS) ◄──────┘         │
                        │                                      │
                        │  uploads: /var/lib/droppershub/uploads │
                        └──────────────────────────────────────┘
```

## Architecture decisions

- **App in Docker** — the image is immutable, built and pushed to GHCR with
  `build.sh`, then pulled on the server.
- **Postgres on the OS** — no database container, no database volume. Its data
  lives in the normal system Postgres data directory and is backed up with
  `pg_dump`.
- **`network_mode: host`** — the container shares the host network, so
  `localhost:5432` resolves to the OS Postgres with no extra config.
- **One volume: uploads** — a bind mount. Nothing else the app writes at
  runtime needs persistence.

## Prerequisites

The image is built and pushed from your build machine (or CI), so the server
does not need Node or npm — only Docker to pull and run the container.

- Ubuntu 22.04/24.04
- Docker Engine + the Compose plugin
- PostgreSQL 17
- Nginx
- certbot + the Nginx plugin

```bash
sudo apt-get update
sudo apt-get install -y \
  docker.io docker-compose-plugin \
  postgresql postgresql-contrib \
  nginx \
  certbot python3-certbot-nginx
```

## Deploy files

These are committed to the repo and used as-is in production.

### `Dockerfile`

```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN apk add --no-cache su-exec

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
# The app runs as the non-root `node` user (see docker-entrypoint.sh), but
# `.next` is owned by root from the build stage. `next/image` writes its
# optimized outputs to `.next/cache/images` at runtime, so the cache must be
# writable by node or every optimized image 500s (the hero renders black).
RUN mkdir -p /app/.next/cache/images && chown -R node:node /app/.next/cache
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 3000
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["npm", "start"]
```

`prisma/` is copied into the runner so `prisma migrate deploy` can be run as a
one-off container (see below). It is not needed by the app at runtime.

### `.dockerignore`

```
node_modules
.next
.git
.env
.uploads
.commandcode
test-results
playwright-report
coverage
*.tsbuildinfo
next-env.d.ts
```

### `docker-entrypoint.sh`

Fixes ownership of the uploads mount (Docker creates a missing bind-mount
source as `root`, the app runs as `node`), then drops privileges and runs the
command.

```sh
#!/bin/sh
set -e

UPLOAD_DIR="${UPLOAD_DIR:-/data/uploads}"
mkdir -p "$UPLOAD_DIR"
chown -R node:node "$UPLOAD_DIR"

exec su-exec node "$@"
```

### `docker-compose.prod.yml`

There is no database service in any compose file: Postgres always runs on the
OS, in development and in production. This file is the production app service.

```yaml
services:
  app:
    image: ${IMAGE:-ghcr.io/process-management/build_deployment/droppershub}:${TAG:-latest}
    container_name: droppershub-app
    restart: unless-stopped
    network_mode: host
    env_file: .env
    environment:
      NODE_ENV: production
      PORT: 3000
      UPLOAD_DIR: /data/uploads
    volumes:
      - /var/lib/droppershub/uploads:/data/uploads
```

`network_mode: host` means the `ports` directive is ignored — the app listens
on the host's port 3000 directly, and Nginx proxies to `127.0.0.1:3000`.

### `build.sh` and `deploy.sh`

Two scripts in the repo root split building/pushing from running:

- **`build.sh`** — builds the image and pushes it to GHCR
  (`ghcr.io/process-management/build_deployment/droppershub` by default). Run on your build
  machine or CI.
- **`deploy.sh`** — the only command on the server. It checks the server is
  ready (docker, compose file, `.env` filled in), pulls the image, **applies
  database migrations**, restarts the app and waits until the site answers. A
  failed migration stops the script before the running app is touched.
  The server needs just three files in one folder: `deploy.sh`,
  `docker-compose.prod.yml` and `.env`.

`build.sh` accepts `IMAGE`, `TAG`, `PLATFORM` and `GHCR_USERNAME`/`GHCR_TOKEN`;
`deploy.sh` accepts `IMAGE`, `TAG`, `COMPOSE_FILE` and
`GHCR_USERNAME`/`GHCR_TOKEN`. See the comments at the top of each script.

Both scripts are committed with the executable bit set, so `./build.sh` and
`./deploy.sh` work straight after `git clone`/`git pull`. If you copy the files
to the server without Git (e.g. `scp`/`rsync`), re-apply the bit:

```bash
chmod +x build.sh deploy.sh
```

## Step-by-step

### 1. Get the code

```bash
git clone <your-repo-url> /opt/droppershub
cd /opt/droppershub
```

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in `.env`. Generate the two secrets with `openssl rand -base64 32`.

```bash
# System Postgres — default port 5432.
DATABASE_URL="postgresql://droppershub:<strong-password>@localhost:5432/droppershub?schema=public"
ADMIN_PASSWORD="<generated>"
ADMIN_SESSION_SECRET="<generated>"
```

`UPLOAD_DIR` is set in `docker-compose.prod.yml`, so it does not need to be in
`.env`. `.env` is gitignored and is also excluded from the image by
`.dockerignore`.

### 3. Create the database

```bash
sudo -u postgres psql
```

```sql
CREATE USER droppershub WITH PASSWORD '<strong-password>';
CREATE DATABASE droppershub OWNER droppershub;
\q
```

The password here must match the one in `DATABASE_URL`. With
`network_mode: host`, the app connects over `127.0.0.1`, which the default
`listen_addresses = 'localhost'` and `pg_hba.conf` already permit — no Postgres
config changes needed.

### 4. Build, migrate, and start

Build and push the image from your build machine (or CI):

```bash
GHCR_USERNAME=<github-user> GHCR_TOKEN=<pat> ./build.sh
```

On the server, one command pulls the image, applies migrations and starts it
(the first run creates the tables in the empty database; later runs only apply
new migrations):

```bash
./deploy.sh
```

If the machine has not logged in to GHCR yet, either run `docker login ghcr.io`
once (it is remembered) or pass `GHCR_USERNAME` and `GHCR_TOKEN` to the script.

The entrypoint automatically creates and owns the uploads directory on first
start, so the manual `mkdir`/`chown` is not needed.

```bash
docker compose -f docker-compose.prod.yml logs -f app   # watch startup
```

### 5. Nginx reverse proxy + HTTPS

Create `/etc/nginx/sites-available/droppershub`:

```nginx
server {
    listen 80 default_server;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    client_max_body_size 50m;   # attachments can be video
}
```

```bash
sudo ln -s /etc/nginx/sites-available/droppershub /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

**Send `www` to the main domain.** If `www.your-domain.com` resolves to the server,
it must redirect rather than serve the site, or search engines see every page
twice. After certbot has issued a certificate that covers both names, add this
block (certbot's generated `listen 443 ssl` lines and certificate paths are
reused from the main block):

```nginx
server {
    listen 443 ssl;
    server_name www.your-domain.com;

    ssl_certificate     /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    return 301 https://your-domain.com$request_uri;
}
```

Check it with `curl -sI https://www.your-domain.com/` — expect `301` and a
`location:` header pointing at the main domain. The app itself sends security
headers (`next.config.ts`), so Nginx does not need to add them.

### 6. Firewall

```bash
sudo ufw allow 22
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

Do **not** expose 3000 (app) or 5432 (Postgres) to the internet — the app binds
only inside the host and Nginx is the sole public entry point.

## Volumes & file storage

- **Uploads** are the only runtime-written data. They go through a bind mount:

  ```
  /var/lib/droppershub/uploads  (host)  →  /data/uploads  (container)
  ```

  Bind mounts survive `docker compose down -v` (that flag only removes named
  volumes), which is one reason a bind mount is preferred here.

- **`.next`, `node_modules`, source** are baked into the image at build time.
  They need no volume — an update is a fresh `./deploy.sh` (pull + up).

- **Postgres** has no Docker volume because it is not in Docker. Its data lives
  in the system data directory (`/var/lib/postgresql/17/main`) and is backed up
  separately below.

The uploads layer is `LocalDiskStorage` (`src/lib/uploads/storage.ts`). Moving
to S3/R2 later is a one-file swap behind the existing `StorageAdapter`
interface; the bind mount then becomes unnecessary.

## Backups

Back up two things independently.

```bash
# Uploads
sudo tar -czf uploads-$(date +%F).tar.gz -C /var/lib/droppershub uploads

# Database
sudo -u postgres pg_dump droppershub | gzip > droppershub-$(date +%F).sql.gz
```

Schedule both in cron. Restoring the database is
`gunzip -c dump.sql.gz | sudo -u postgres psql droppershub`.

## Operations

```bash
# On your build machine / CI: build and push the new image
./build.sh

# On the server: pull the new image and restart
cd /opt/droppershub
git pull                       # only needed if compose/scripts changed
./deploy.sh

docker compose -f docker-compose.prod.yml logs -f app     # follow logs
docker compose -f docker-compose.prod.yml restart app     # restart the app
```

## Things to know

- **Rate limiting is in-memory** (`src/lib/rate-limit.ts`) — it resets on every
  restart and only works single-instance. Fine for one box; swap the Map for
  Redis behind the same `consume` signature if you scale out.
- **Admin auth is one shared password** with an HMAC-signed session cookie,
  intended for a small internal team.
- **Uploads are served through an app route**, keyed by unlisted v4 UUIDs, not
  from a public directory.
- **The photography is placeholder.** Replace it with real operational imagery
  before go-live — see `public/media/CREDITS.md` and the README.

## Troubleshooting

- **App can't reach Postgres** — verify `DATABASE_URL` uses `localhost:5432`, the password matches the `CREATE USER` statement, and the
  container was started with `network_mode: host`.
- **Permission denied writing uploads** — confirm the mount is
  `/var/lib/droppershub/uploads:/data/uploads` and the entrypoint is present;
  check ownership with `ls -ld /var/lib/droppershub/uploads` (should be
  `1000:1000`).
- **Migrations fail** — run `docker compose -f docker-compose.prod.yml run
  --rm app npx prisma migrate deploy` and inspect the error; ensure `prisma/`
  is being copied into the runner image.
