#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REBUILD="${REBUILD:-0}"

LOCAL_IP="${LOCAL_IP:-$(hostname -I | awk '{print $1}') }"
LOCAL_IP="${LOCAL_IP// /}"
if [[ -z "$LOCAL_IP" ]]; then
  echo "[ERROR] Could not detect local IPv4"
  exit 1
fi

FRONTEND_PORT="${FRONTEND_PORT:-8081}"
BACKEND_PORT="${BACKEND_PORT:-8080}"
FRONTEND_URL="${FRONTEND_URL:-http://$LOCAL_IP:$FRONTEND_PORT}"
BACKEND_URL="${BACKEND_URL:-http://$LOCAL_IP:$BACKEND_PORT}"
ENV_FILE="$ROOT_DIR/.env"

if ! command -v docker >/dev/null 2>&1; then
  echo "[ERROR] docker is not installed or not in PATH"
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "[ERROR] curl is not installed or not in PATH"
  exit 1
fi

echo "[1/4] Stopping local host processes on 8080/8081 (if any)..."
pkill -f '/AREA/front-end/.*vite' >/dev/null 2>&1 || true
pkill -f '/AREA/server/node_modules/.bin/nest start --watch' >/dev/null 2>&1 || true
pkill -f '/AREA/server/dist/main' >/dev/null 2>&1 || true

if [[ -f "$ENV_FILE" ]]; then
  # Keep .env network URLs aligned with current LAN IP to avoid stale CORS/API targets.
  sed -i -E "s|^VITE_BACKEND_ADDRESS=.*$|VITE_BACKEND_ADDRESS=$BACKEND_URL|" "$ENV_FILE"
  sed -i -E "s|^VITE_FRONTEND_URL=.*$|VITE_FRONTEND_URL=$FRONTEND_URL|" "$ENV_FILE"
  sed -i -E "s|^SERVER_HOST=.*$|SERVER_HOST=$LOCAL_IP|" "$ENV_FILE"
fi

echo "[2/4] Starting Docker services..."
cd "$ROOT_DIR"
if [[ "$REBUILD" == "1" ]]; then
  docker compose up -d --build --force-recreate
else
  docker compose up -d --force-recreate
fi

for _ in {1..30}; do
  HEALTH="$(docker inspect --format='{{.State.Health.Status}}' postgres_db 2>/dev/null || echo unknown)"
  if [[ "$HEALTH" == "healthy" ]]; then
    break
  fi
  sleep 1
done

if [[ "${HEALTH:-unknown}" != "healthy" ]]; then
  echo "[ERROR] postgres_db is not healthy"
  docker compose ps postgres_db || true
  exit 1
fi

echo "[3/4] Checking backend/frontend readiness..."
BACK_READY="false"
for _ in {1..40}; do
  STATUS="$(curl -s -o /dev/null -w '%{http_code}' "$BACKEND_URL/api" || true)"
  if [[ "$STATUS" == "200" ]]; then
    BACK_READY="true"
    break
  fi
  sleep 1
done

FRONT_READY="false"
for _ in {1..40}; do
  STATUS="$(curl -s -o /dev/null -w '%{http_code}' "$FRONTEND_URL" || true)"
  if [[ "$STATUS" == "200" ]]; then
    FRONT_READY="true"
    break
  fi
  sleep 1
done

echo "[4/4] Done"
echo ""
echo "Frontend: $FRONTEND_URL (ready: $FRONT_READY)"
echo "Backend:  $BACKEND_URL/api (ready: $BACK_READY)"
echo ""
echo "Docker services:"
docker compose ps
echo ""
echo "Tip: ./status_area.sh"
