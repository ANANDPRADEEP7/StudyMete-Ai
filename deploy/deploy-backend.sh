#!/usr/bin/env bash
set -euo pipefail

# StudyMate AI - Production Laravel Deployment Script
# Run as the application/deploy user from the project root or set APP_DIR.

APP_DIR="${APP_DIR:-/var/www/studymate-ai}"
BACKEND_DIR="${APP_DIR}/backend"
WEB_USER="${WEB_USER:-www-data}"
PHP_BIN="${PHP_BIN:-php}"
COMPOSER_BIN="${COMPOSER_BIN:-composer}"

if [[ ! -f "${BACKEND_DIR}/.env" ]]; then
  echo "ERROR: ${BACKEND_DIR}/.env not found. Copy .env.production.example and configure secrets first." >&2
  exit 1
fi

cd "${BACKEND_DIR}"

echo "[1/8] Enabling maintenance mode..."
"${PHP_BIN}" artisan down --retry=60 || true

trap '"${PHP_BIN}" artisan up || true' EXIT

echo "[2/8] Installing production Composer dependencies..."
"${COMPOSER_BIN}" install --no-dev --optimize-autoloader --no-interaction --prefer-dist

echo "[3/8] Verifying storage symlink and directory permissions..."
"${PHP_BIN}" artisan storage:link || true
mkdir -p storage/framework/{cache,sessions,views} storage/logs bootstrap/cache
chmod -R 775 storage bootstrap/cache
if id "${WEB_USER}" >/dev/null 2>&1 && [[ "$(id -u)" -eq 0 ]]; then
  chown -R "${WEB_USER}:${WEB_USER}" storage bootstrap/cache
fi
chmod 600 .env

echo "[4/8] Running database migrations..."
"${PHP_BIN}" artisan migrate --force

echo "[5/8] Refreshing Laravel configuration, route, event, and view caches..."
"${PHP_BIN}" artisan optimize:clear
"${PHP_BIN}" artisan config:cache
"${PHP_BIN}" artisan route:cache
"${PHP_BIN}" artisan view:cache

echo "[6/8] Restarting queue workers..."
"${PHP_BIN}" artisan queue:restart || true

echo "[7/8] Disabling maintenance mode..."
trap - EXIT
"${PHP_BIN}" artisan up

echo "[8/8] Deployment completed successfully."

