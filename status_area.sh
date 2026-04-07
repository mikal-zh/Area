#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOCAL_IP="${LOCAL_IP:-$(hostname -I | awk '{print $1}') }"
LOCAL_IP="${LOCAL_IP// /}"
FRONTEND_PORT="${FRONTEND_PORT:-8081}"
BACKEND_PORT="${BACKEND_PORT:-8080}"
FRONTEND_URL="${FRONTEND_URL:-http://$LOCAL_IP:$FRONTEND_PORT}"
BACKEND_URL="${BACKEND_URL:-http://$LOCAL_IP:$BACKEND_PORT}"

echo "== Docker compose =="
cd "$ROOT_DIR"
docker compose ps || true

echo ""
echo "== Ports =="
ss -ltnp | awk 'NR==1 || /:8080|:8081/' || true

echo ""
echo "== Processes =="
ps aux | grep -E 'vite|nest start --watch|flutter run|ngrok' | grep -v grep || true

echo ""
echo "== HTTP checks =="
FRONT_STATUS="$(curl -s -o /dev/null -w '%{http_code}' "$FRONTEND_URL" || true)"
BACK_STATUS="$(curl -s -o /dev/null -w '%{http_code}' "$BACKEND_URL/api" || true)"
echo "Frontend $FRONTEND_URL -> HTTP $FRONT_STATUS"
echo "Backend  $BACKEND_URL/api -> HTTP $BACK_STATUS"
