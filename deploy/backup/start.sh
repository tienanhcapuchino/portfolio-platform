#!/usr/bin/env bash
# The start of the backup container: every setting is there, or it stops and names the variable of the env file that
# is missing (never a value). Then the scheduler.
set -euo pipefail

missing=()
# "name inside the container:name in the env file"
for pair in \
  PORTFOLIO_CONNECTION_STRING:PORTFOLIO_CONNECTION_STRING \
  RESTIC_REPOSITORY:BACKUP_REPOSITORY \
  AWS_ACCESS_KEY_ID:BACKUP_S3_ACCESS_KEY \
  AWS_SECRET_ACCESS_KEY:BACKUP_S3_SECRET_KEY \
  RESTIC_PASSWORD:RESTIC_PASSWORD \
  BACKUP_PING_URL:BACKUP_PING_URL; do
  name="${pair%%:*}"
  [[ -n "${!name:-}" ]] || missing+=("${pair#*:}")
done
if (( ${#missing[@]} > 0 )); then
  printf '[backup] ERROR: set %s in the env file\n' "${missing[*]}" >&2
  exit 1
fi

exec supercronic "$(dirname "$0")/crontab"
