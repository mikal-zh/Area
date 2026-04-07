#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "[1/3] Stopping Docker services..."
cd "$ROOT_DIR"
docker compose down >/dev/null || true

echo "[2/3] Stopping leftover local processes (if any)..."
pkill -f '/AREA/front-end/.*vite' >/dev/null 2>&1 || true
pkill -f '/AREA/server/node_modules/.bin/nest start --watch' >/dev/null 2>&1 || true
pkill -f '/AREA/server/dist/main' >/dev/null 2>&1 || true
pkill -f 'flutter run' >/dev/null 2>&1 || true

echo "[3/3] Stopping ngrok (if running)..."
pkill -f 'ngrok' >/dev/null 2>&1 || true
docker rm -f area_ngrok >/dev/null 2>&1 || true

echo "Done."
