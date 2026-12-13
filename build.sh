#!/usr/bin/env bash
set -euo pipefail

# Build and push the Droppershub app image to GHCR.
#
# The image is always built for linux/amd64 so it runs on the Ubuntu server,
# regardless of whether this runs on an Apple Silicon Mac, an amd64 Linux box,
# or CI. Override the target:
#   IMAGE=ghcr.io/you/your-image TAG=v1.2.3 PLATFORM=linux/arm64 ./build.sh
#
# To have the script log in to GHCR, set GHCR_USERNAME and GHCR_TOKEN.
# Otherwise it assumes `docker login ghcr.io` has already been run.

IMAGE="${IMAGE:-ghcr.io/process-management/build_deployment/droppershub}"
TAG="${TAG:-latest}"
PLATFORM="${PLATFORM:-linux/amd64}"

FULL_IMAGE="${IMAGE}:${TAG}"

if [[ -n "${GHCR_USERNAME:-}" && -n "${GHCR_TOKEN:-}" ]]; then
  echo "Logging in to ghcr.io ..."
  echo "${GHCR_TOKEN}" | docker login ghcr.io -u "${GHCR_USERNAME}" --password-stdin
fi

echo "Building ${FULL_IMAGE} for ${PLATFORM} ..."
docker buildx build \
  --platform "${PLATFORM}" \
  -t "${FULL_IMAGE}" \
  --push \
  .

echo "Pushed ${FULL_IMAGE}"
