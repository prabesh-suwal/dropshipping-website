#!/usr/bin/env bash
set -euo pipefail

# Pull the app image from GHCR and (re)start the production stack on the server.
#
# Override the compose file, image or tag:
#   COMPOSE_FILE=docker-compose.prod.yml IMAGE=ghcr.io/you/your-image TAG=v1.2.3 ./deploy.sh
#
# To have the script log in to GHCR, set GHCR_USERNAME and GHCR_TOKEN.
# Otherwise it assumes the server has already logged in (`docker login ghcr.io`).

cd "$(dirname "$0")"

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
IMAGE="${IMAGE:-ghcr.io/process-management/build_deployment/droppershub}"
TAG="${TAG:-latest}"

export IMAGE TAG

if [[ -n "${GHCR_USERNAME:-}" && -n "${GHCR_TOKEN:-}" ]]; then
  echo "Logging in to ghcr.io ..."
  echo "${GHCR_TOKEN}" | docker login ghcr.io -u "${GHCR_USERNAME}" --password-stdin
fi

echo "Pulling ${IMAGE}:${TAG} ..."
docker compose -f "${COMPOSE_FILE}" pull

echo "Starting/updating the stack ..."
docker compose -f "${COMPOSE_FILE}" up -d

echo "Done. Logs: docker compose -f ${COMPOSE_FILE} logs -f app"
