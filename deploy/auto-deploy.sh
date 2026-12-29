#!/usr/bin/env bash
# Brings the newest commit of main live. binibazar-deploy.timer runs it every minute.
# Try a failed commit once more:  bash deploy/auto-deploy.sh again
set -uo pipefail
export GIT_TERMINAL_PROMPT=0

fail() { echo "FAILED: $*"; exit 1; }

# The shop answers its health check, and its home page (that one needs the database) opens
start() {
  docker compose up -d --no-build --wait --wait-timeout 90 2>&1 | tail -n 3 &&
    curl -fsS -m 30 -o /dev/null http://127.0.0.1:3003/
}

# A function, because the merge below may replace this very file while it runs
main() {
  cd "$(dirname "$(readlink -f "$0")")/.." || exit 1
  exec 9> .git/auto-deploy.lock
  flock -n 9 || { echo "a deploy is running already"; exit 0; }

  git fetch -q origin main || fail "GitHub did not answer, next try in a minute"
  local tried=.git/auto-deploy.last commit before free
  commit=$(git rev-parse FETCH_HEAD)
  # Every commit is tried once: a broken one must not be built again each minute
  if [ "${1:-}" != again ] && [ "$commit" = "$(cat "$tried" 2> /dev/null)" ]; then exit 0; fi
  echo "$commit" > "$tried"
  echo "new version: $(git log -1 --format='%h %s' "$commit")"

  free=$(df --output=avail -BG . | tail -n 1 | tr -dc 0-9)
  [ "$free" -ge 10 ] || fail "only $free GB left on the disk"
  git merge -q --ff-only "$commit" || fail "files were changed on the server itself, see: git status"

  before=$(docker image inspect -f '{{.Id}}' binibazar 2> /dev/null)
  export COMMIT=$commit
  docker compose build --quiet || fail "the build broke, the shop keeps running the version before"
  [ -z "$before" ] || docker tag "$before" binibazar:old

  if start; then
    # Only docker images of this project that no version uses any more
    docker image prune -f --filter label=app=binibazar > /dev/null
    echo "LIVE: $commit"
    exit 0
  fi

  docker logs --tail 30 binibazar 2>&1
  [ -n "$before" ] || fail "the new version does not start"
  docker tag "$before" binibazar
  start || fail "neither the new version nor the one before starts"
  fail "the new version does not start, the one before is back"
}

main "$@"
