# Droppershub

B2B China sourcing and cargo platform. A buyer sends a product link, photo or
video; we source it, inspect it and ship it, under one itemised quote.

**Phase 1 — what this is right now:** sourcing request capture. A customer
pastes a link or drops media, completes a three-step wizard, and the request
lands in an operations console where staff build and send an itemised
quotation. No accounts, no marketplace, no payments yet — see
[the design spec](docs/superpowers/specs/2026-12-01-droppershub-phase1-design.md)
for what is deliberately out of scope and why.

| Route | What it is |
|---|---|
| `/` | Landing page with the live-manifest hero |
| `/quote` | Three-step sourcing request wizard |
| `/quote/[ref]` | Confirmation and status timeline |
| `/track` | Look up a request by reference |
| `/how-it-works` | Process explanation |
| `/admin` | Operations console (password-gated) |

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind v4,
Prisma 6 + PostgreSQL, Zod 4, Vitest, Playwright.

---

## 1. Run it locally

### What you need

- Node.js 22 and npm
- PostgreSQL running on the machine itself (port 5432). There is **no database
  container** anywhere in this project — development and production both use the
  system Postgres.

### Set up

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env
```

Create the database once. Use any user and password you like, as long as they
match `DATABASE_URL`:

```bash
sudo -u postgres psql -c "CREATE USER droppershub WITH PASSWORD '<password>'" \
                      -c "CREATE DATABASE droppershub OWNER droppershub"
```

Fill in `.env`:

| Variable | What it is |
|---|---|
| `DATABASE_URL` | `postgresql://droppershub:<password>@localhost:5432/droppershub?schema=public` |
| `UPLOAD_DIR` | Where uploaded photos and videos are written. Defaults to `.uploads` in development. |
| `ADMIN_PASSWORD` | The shared password for `/admin`. Generate with `openssl rand -base64 32`. |
| `ADMIN_SESSION_SECRET` | Signs the admin session cookie. Generate with `openssl rand -base64 32`. |

Without the two admin values, `/admin` tells you it is unconfigured rather than
letting anyone in.

### Start it

```bash
npm run db:migrate          # create the tables (prisma migrate dev)
npm run dev                 # http://localhost:3000
```

To see the whole flow: open `/`, paste a product link, complete the wizard, then
sign in at `/admin/login` to find the request in the inbox and quote it.

### Other commands

| Command | What it does |
|---|---|
| `npm run check` | ESLint, `tsc --noEmit` and the Vitest suite (95 tests) |
| `npm run test:e2e` | Playwright end-to-end suite (needs `npx playwright install chromium` once) |
| `npm run db:studio` | Browse the database in Prisma Studio |
| `npm run build` / `npm start` | Production build and server, without Docker |

---

## 2. Build the Docker image

The app ships as a Docker image built by the [Dockerfile](Dockerfile)
(multi-stage, Node 22 Alpine, runs as a non-root user). `build.sh` builds it for
`linux/amd64` and pushes it to GitHub Container Registry, so it runs on the
Ubuntu server whatever machine you build on.

```bash
docker login ghcr.io                          # once, or pass the two variables below
GHCR_USERNAME=<github-user> GHCR_TOKEN=<token> ./build.sh
```

| Variable | Default | Meaning |
|---|---|---|
| `IMAGE` | `ghcr.io/process-management/build_deployment/droppershub` | Image name |
| `TAG` | `latest` | Image tag, for example `v1.2.3` |
| `PLATFORM` | `linux/amd64` | Target platform |

---

## 3. Deploy to the Ubuntu server

The short version. The full walkthrough (Nginx, HTTPS, firewall, backups,
troubleshooting) is in **[docs/deployment.md](docs/deployment.md)**.

The shape of it: the app runs in Docker on the **host network**, PostgreSQL runs
on the **server's OS**, and Nginx is the only thing exposed to the internet.

### One-time server setup

```bash
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-plugin postgresql nginx \
  certbot python3-certbot-nginx

git clone <your-repo-url> /opt/droppershub && cd /opt/droppershub
cp .env.example .env        # fill in the real values (below)
```

In the server's `.env`, use a strong database password and the two generated
secrets. `UPLOAD_DIR` is set by `docker-compose.prod.yml`, so leave it out.

Create the database on the server's Postgres:

```bash
sudo -u postgres psql -c "CREATE USER droppershub WITH PASSWORD '<strong-password>'" \
                      -c "CREATE DATABASE droppershub OWNER droppershub"
```

Then set up Nginx as a reverse proxy to `127.0.0.1:3000` with HTTPS and a 50 MB
upload limit, and open only ports 22, 80 and 443. Both are written out in
[docs/deployment.md](docs/deployment.md#5-nginx-reverse-proxy--https).

### Every release

Two scripts, one on each machine.

**1. On your build machine** — build the image and push it to the registry:

```bash
./build.sh
```

**2. On the server** — pull the new image and (re)start the app:

```bash
cd /opt/droppershub
./deploy.sh
```

`deploy.sh` is the only command the server needs. It checks `.env`, pulls the
image, applies any new database migrations, restarts the app and waits until the
site answers. The server needs only `deploy.sh`, `docker-compose.prod.yml` and
`.env` in one folder. Use `git pull` first only if the compose file or scripts
changed.

Both scripts read the same variables, so a specific version looks like this:

```bash
TAG=v1.2.3 ./build.sh                      # build machine
TAG=v1.2.3 ./deploy.sh                     # server
```

If the machine is not already logged in to `ghcr.io`, give either script
`GHCR_USERNAME` and `GHCR_TOKEN` and it logs in for you.

**Migrations run automatically.** `deploy.sh` applies them before it restarts
the app, so the first deploy (empty database) and every release that adds a
migration need no extra step. If a migration fails the script stops and the
running version keeps serving.

Day to day:

```bash
docker compose -f docker-compose.prod.yml logs -f app     # follow the logs
docker compose -f docker-compose.prod.yml restart app     # restart
```

Uploads live on the server at `/var/lib/droppershub/uploads` and are not part of
the image, so back them up with `pg_dump` for the database and `tar` for that
folder.

---

## The visual layer

The homepage is a hybrid: light, readable pages with dark full-bleed sections
bracketing them. There is **one accent colour, cargo orange**, and it marks the
primary action, the logo mark and keyboard focus — nothing else. Selection,
progress and "current" states are ink (navy). Green and red are status colours
(cleared, risk), not accents. Type and corner radii come from a small set of
theme tokens in `src/app/globals.css`: ten text sizes (12–64px) and three
radii.

- **`components/motion/`** — `Reveal`, `CountUp`, `Magnetic`, `ScrollProgress`,
  `SmoothScroll` (Lenis). Every one checks `prefers-reduced-motion` and has a
  static fallback.
- **`components/visuals/`** — the animated route artwork. Pure SVG and CSS
  keyframes, animating only `stroke-dashoffset` and `transform`, so it runs on
  the compositor and costs nothing while scrolling.
- **`components/home/`** — the page sections. `Capabilities` pins and scrolls
  horizontally on desktop and becomes a snap carousel on narrow screens;
  `Process` drives a sticky photograph from whichever step you are reading.

### Motion rules this codebase follows

- Animate `transform` and `opacity`. Nothing that triggers layout.
- `prefers-reduced-motion` is honoured everywhere, including **SMIL** —
  `<animateMotion>` is *not* covered by the global CSS rule, so travelling
  shipment dots live in `ShipmentDot`, which checks the preference in JS. This
  is easy to get wrong; check it if you add SVG motion.
- No content is hidden behind an animation that might not run. Reveals render
  in place when motion is reduced.
- Lenis is skipped entirely under reduced motion, and never drives touch —
  overriding native momentum makes phones feel broken.

### Measured on the production build (localhost, so no network latency)

| Metric | Value | Target |
|---|---|---|
| LCP (warm) | 188 ms | ≤ 2.5 s |
| FCP | 188 ms | — |
| CLS | 0 | ≤ 0.1 |
| JS transferred | 236 KB | — |
| Hero image | 295 KB | — |

These are local numbers, not field data, and were taken before the recent UI
changes. Measure again with real users on real connections before treating them
as the truth.

## How it fits together

- **`src/lib/sourcing/parse-link.ts`** — pure, network-free recognition of a
  pasted marketplace URL. Drives the homepage manifest. Heavily tested.
- **`src/lib/validation/request.ts`** — the Zod schemas. Imported by both the
  wizard and the route handler so a rule cannot drift between client and
  server.
- **`src/lib/uploads/sniff.ts`** — decides what an uploaded file is from its
  leading bytes. The declared MIME type and filename are never trusted.
- **`src/lib/uploads/storage.ts`** — `StorageAdapter` interface with a local
  disk implementation. Moving to S3/R2 is one new file.
- **`src/lib/draft.ts`** — the in-progress request in localStorage, so a buyer
  can wander off and come back.
- **`src/lib/quote-payload.ts`** — the string→number edges. Money is parsed
  digit-wise, never multiplied as a float.

## Notes for whoever picks this up

- **The photography is placeholder.** Eight Unsplash images stand in, used
  under a licence that permits commercial use; provenance for each is in
  `public/media/CREDITS.md`. Replace them with Droppershub's own Guangzhou
  warehouse, inspection bench and team — a real operation photographs better
  than any stock library, and buyers can tell. Same filenames, nothing else
  changes.
- **The trade-lane diagram is a schematic, not a map.** That is deliberate: a
  geographic world map would imply port-level coverage and live vessel
  positions we cannot back up. Swap it for a real map once there is lane data
  worth plotting.

- **References are random, not sequential.** `HC-2026-K4R9TQ`. They are the only
  credential on the public tracking page, so a counter would leak request
  volume and let anyone walk to another customer's request.
- **Uploads are served through an app route**, not from a public directory.
  Access is by capability — the key is a v4 UUID that is never listed. That
  route is where an authorisation check goes when accounts arrive.
- **Admin auth is one shared password** with an HMAC-signed session cookie.
  That is honest for an internal tool with a few staff; Phase 2 replaces this
  file rather than extending it.
- **Rate limiting is in-memory** and resets on deploy. It stops one client
  hammering the box; it is not a quota. Swap the Map for Redis behind the same
  `consume` signature when this runs on more than one instance.
- **`npm audit` reports a ReDoS in `effect`.** It arrives only through the
  Prisma CLI, which is a devDependency, so it is not in the deployed bundle.
  The suggested fix downgrades Prisma by seven minor versions; not worth it.
