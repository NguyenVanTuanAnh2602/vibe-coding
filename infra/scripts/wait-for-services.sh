#!/usr/bin/env sh
set -eu

HOST="${1:-localhost}"
PORT="${2:-5432}"
TIMEOUT="${3:-30}"

echo "Waiting for ${HOST}:${PORT} (timeout ${TIMEOUT}s)..."
elapsed=0
while ! nc -z "$HOST" "$PORT" >/dev/null 2>&1; do
  elapsed=$((elapsed + 1))
  if [ "$elapsed" -ge "$TIMEOUT" ]; then
    echo "Timed out waiting for ${HOST}:${PORT}" >&2
    exit 1
  fi
  sleep 1
done
echo "${HOST}:${PORT} is ready."
