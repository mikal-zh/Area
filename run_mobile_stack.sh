#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME_DIR="$ROOT_DIR/.runtime"
BACKEND_LOG="$RUNTIME_DIR/backend.log"
NGROK_LOG="$RUNTIME_DIR/ngrok.log"
BACKEND_PID_FILE="$RUNTIME_DIR/backend.pid"
NGROK_CONTAINER_NAME="area_ngrok"

mkdir -p "$RUNTIME_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "[ERROR] docker is not installed or not in PATH"
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "[ERROR] npm is not installed or not in PATH"
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "[ERROR] curl is not installed or not in PATH"
  exit 1
fi

LOCAL_IP="${LOCAL_IP:-$(hostname -I | awk '{print $1}') }"
LOCAL_IP="${LOCAL_IP// /}"
if [[ -z "$LOCAL_IP" ]]; then
  echo "[ERROR] Could not detect local IPv4"
  exit 1
fi

FRONTEND_URL="${FRONTEND_URL:-http://$LOCAL_IP:8081}"
BACKEND_URL="${BACKEND_URL:-http://$LOCAL_IP:8080}"
DEFAULT_DB_URL="postgresql://postgres:password@localhost:5432/area_db?schema=public"
BACKEND_DATABASE_URL="${BACKEND_DATABASE_URL:-$DEFAULT_DB_URL}"

cd "$ROOT_DIR"

set -a
source "$ROOT_DIR/.env"
set +a

if [[ -z "${NGROK_DOMAIN:-}" ]]; then
  echo "[ERROR] NGROK_DOMAIN missing in .env"
  exit 1
fi

if [[ -z "${NGROK_AUTHTOKEN:-}" ]]; then
  echo "[ERROR] NGROK_AUTHTOKEN missing in .env"
  exit 1
fi

echo "[1/5] Starting PostgreSQL container..."
docker compose up -d postgres_db >/dev/null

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

echo "[2/5] Restarting backend process..."
pkill -f "$ROOT_DIR/server/node_modules/.bin/nest start --watch" >/dev/null 2>&1 || true
pkill -f "$ROOT_DIR/server/dist/main" >/dev/null 2>&1 || true

(
  cd "$ROOT_DIR/server"
  VITE_FRONTEND_URL="$FRONTEND_URL" \
  DATABASE_URL="$BACKEND_DATABASE_URL" \
  npm run start:dev
) >"$BACKEND_LOG" 2>&1 &

BACK_PID=$!
echo "$BACK_PID" >"$BACKEND_PID_FILE"

READY="false"
for _ in {1..40}; do
  STATUS="$(curl -s -o /dev/null -w '%{http_code}' "$BACKEND_URL/api" || true)"
  if [[ "$STATUS" == "200" ]]; then
    READY="true"
    break
  fi
  sleep 1
done

if [[ "$READY" != "true" ]]; then
  echo "[ERROR] Backend did not become ready on $BACKEND_URL"
  echo "[INFO] Last backend logs:"
  tail -n 60 "$BACKEND_LOG" || true
  exit 1
fi

echo "[3/5] Starting ngrok tunnel container..."
docker rm -f "$NGROK_CONTAINER_NAME" >/dev/null 2>&1 || true
docker run -d \
  --name "$NGROK_CONTAINER_NAME" \
  --add-host=host.docker.internal:host-gateway \
  -e NGROK_AUTHTOKEN="$NGROK_AUTHTOKEN" \
  ngrok/ngrok:latest \
  http --url="$NGROK_DOMAIN" host.docker.internal:8080 >/dev/null

sleep 2
docker logs --tail 80 "$NGROK_CONTAINER_NAME" >"$NGROK_LOG" 2>&1 || true

echo "[4/5] Checking URLs..."
LOCAL_STATUS="$(curl -s -o /dev/null -w '%{http_code}' "$BACKEND_URL/api" || true)"
NGROK_STATUS="$(curl -s -o /dev/null -w '%{http_code}' "https://$NGROK_DOMAIN/api" || true)"

echo "[5/5] Done"
echo ""
echo "Local backend:  $BACKEND_URL/api (HTTP $LOCAL_STATUS)"
echo "Public backend: https://$NGROK_DOMAIN/api (HTTP $NGROK_STATUS)"
echo "Backend log:    $BACKEND_LOG"
echo "Ngrok log:      $NGROK_LOG"
echo ""
echo "Next step (mobile):"
echo "  cd $ROOT_DIR/mobile_area"
echo "  flutter run"
