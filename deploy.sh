#!/usr/bin/env bash
set -euo pipefail

# Ship the latest image on this server. One command, nothing else to remember:
#
#   ./deploy.sh
#
# It needs only three files in the same folder: this script,
# docker-compose.prod.yml and .env. It then
#   1. checks the server is ready (docker, compose file, .env filled in),
#   2. pulls the image from GHCR,
#   3. applies any new database migrations (before touching the running app, so
#      a failed migration leaves the current version serving),
#   4. restarts the app, and
#   5. waits until the site answers, printing the logs if it does not.
#
# Override the compose file, image or tag:
#   COMPOSE_FILE=docker-compose.prod.yml IMAGE=ghcr.io/you/your-image TAG=v1.2.3 ./deploy.sh
#
# To have the script log in to GHCR, set GHCR_USERNAME and GHCR_TOKEN.
# Otherwise it assumes the server has already logged in (`docker login ghcr.io`,
# which is remembered, so it is a one-time step).

cd "$(dirname "$0")"

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
IMAGE="${IMAGE:-ghcr.io/process-management/build_deployment/droppershub}"
TAG="${TAG:-latest}"
# Host networking: the app listens on the PORT set in the compose file.
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3000/}"
HEALTH_TRIES="${HEALTH_TRIES:-30}" # x 2 seconds

export IMAGE TAG

compose() { docker compose -f "${COMPOSE_FILE}" "$@"; }

fail() {
  echo "deploy: $*" >&2
  exit 1
}

# --- 1. Preflight: say what is wrong in plain words, before changing anything -----------------

command -v docker >/dev/null 2>&1 || fail "docker is not installed on this server."
docker compose version >/dev/null 2>&1 || fail "the 'docker compose' plugin is not installed."
[[ -f "${COMPOSE_FILE}" ]] || fail "${COMPOSE_FILE} not found next to deploy.sh."
[[ -f .env ]] || fail ".env not found next to deploy.sh. Create it with DATABASE_URL, ADMIN_PASSWORD and ADMIN_SESSION_SECRET."

env_value() {
  # The last assignment wins, as in a shell; surrounding quotes are dropped.
  { grep -E "^$1=" .env || true; } | tail -n1 | cut -d= -f2- | sed -e "s/^[\"']//" -e "s/[\"']\$//"
}

for var in DATABASE_URL ADMIN_PASSWORD ADMIN_SESSION_SECRET; do
  value="$(env_value "${var}")"
  [[ -n "${value}" ]] || fail ".env has no value for ${var}."
  [[ "${value}" != *"<"* ]] || fail ".env still has a <placeholder> in ${var}. Put the real value there."
done

# --- 2. Pull -----------------------------------------------------------------------------------

if [[ -n "${GHCR_USERNAME:-}" && -n "${GHCR_TOKEN:-}" ]]; then
  echo "Logging in to ghcr.io ..."
  echo "${GHCR_TOKEN}" | docker login ghcr.io -u "${GHCR_USERNAME}" --password-stdin
fi

echo "Pulling ${IMAGE}:${TAG} ..."
compose pull || fail "could not pull ${IMAGE}:${TAG}. If the package is private, run 'docker login ghcr.io' once on this server."

# --- 3. Migrate: a no-op when the database is already up to date -------------------------------

echo "Applying database migrations ..."
if ! compose run --rm app npx prisma migrate deploy; then
  fail "migrations failed. The running app was left untouched. Check DATABASE_URL in .env and that Postgres is up."
fi

# --- 4. Restart --------------------------------------------------------------------------------

echo "Starting/updating the stack ..."
compose up -d --remove-orphans

# --- 5. Wait until it answers ------------------------------------------------------------------

if command -v curl >/dev/null 2>&1; then
  echo "Waiting for ${HEALTH_URL} ..."
  for ((i = 1; i <= HEALTH_TRIES; i++)); do
    if curl -fsS -o /dev/null --max-time 5 "${HEALTH_URL}" 2>/dev/null; then
      echo "The site is up."
      break
    fi
    if ((i == HEALTH_TRIES)); then
      echo "--- last app logs ---" >&2
      compose logs --tail=40 app >&2 || true
      fail "the app did not answer at ${HEALTH_URL} after $((HEALTH_TRIES * 2)) seconds."
    fi
    sleep 2
  done
else
  echo "curl is not installed, so the final check is skipped. Logs: docker compose -f ${COMPOSE_FILE} logs -f app"
fi

# Old image layers pile up on a small server; dangling ones are safe to drop.
docker image prune -f >/dev/null 2>&1 || true

echo "Deployed ${IMAGE}:${TAG}. Logs: docker compose -f ${COMPOSE_FILE} logs -f app"
