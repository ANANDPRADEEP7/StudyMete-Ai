#!/usr/bin/env bash
set -euo pipefail

# StudyMate AI - Automated MySQL Backup Script (Linux/Cron)
# Reads DB_* variables from backend/.env without exposing DB_PASSWORD in process arguments.

APP_DIR="${APP_DIR:-/var/www/studymate-ai}"
ENV_FILE="${ENV_FILE:-${APP_DIR}/backend/.env}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/studymate-ai}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "ERROR: Env file not found at ${ENV_FILE}" >&2
  exit 1
fi

read_env() {
  local key="$1"
  local line
  line="$(grep -E "^${key}=" "${ENV_FILE}" | tail -n 1 || true)"
  line="${line#*=}"
  line="${line%\"}"
  line="${line#\"}"
  line="${line%\'}"
  line="${line#\'}"
  printf '%s' "${line}"
}

DB_HOST="$(read_env DB_HOST)"
DB_PORT="$(read_env DB_PORT)"
DB_DATABASE="$(read_env DB_DATABASE)"
DB_USERNAME="$(read_env DB_USERNAME)"
DB_PASSWORD="$(read_env DB_PASSWORD)"

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"

if [[ -z "${DB_DATABASE}" || -z "${DB_USERNAME}" ]]; then
  echo "ERROR: DB_DATABASE or DB_USERNAME missing in ${ENV_FILE}" >&2
  exit 1
fi

umask 077
mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

TIMESTAMP="$(date -u +%Y%m%d_%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/${DB_DATABASE}_${TIMESTAMP}.sql.gz"

export MYSQL_PWD="${DB_PASSWORD}"
trap 'unset MYSQL_PWD' EXIT

mysqldump \
  --host="${DB_HOST}" \
  --port="${DB_PORT}" \
  --user="${DB_USERNAME}" \
  --single-transaction \
  --routines \
  --triggers \
  --quick \
  "${DB_DATABASE}" | gzip -9 > "${OUT_FILE}"

chmod 600 "${OUT_FILE}"

if [[ ! -s "${OUT_FILE}" ]]; then
  echo "ERROR: Backup file is empty: ${OUT_FILE}" >&2
  rm -f "${OUT_FILE}"
  exit 1
fi

find "${BACKUP_DIR}" -type f -name "${DB_DATABASE}_*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete

echo "Backup created: ${OUT_FILE} ($(du -h "${OUT_FILE}" | cut -f1))"

