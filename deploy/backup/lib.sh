# shellcheck shell=bash
# Shared by backup.sh and disk.sh: the pings, the redaction of secrets and the disk check.
# BACKUP_WORK_DIR, BACKUP_MEDIA_DIR and BACKUP_RESTORE_DIR exist for the tests only.

WORK_DIR="${BACKUP_WORK_DIR:-/tmp}"
MEDIA_DIR="${BACKUP_MEDIA_DIR:-/media}"

log() { printf '[backup] %s\n' "$*"; }

connection_value() {
  local pair key
  local -a pairs
  IFS=';' read -r -a pairs <<<"${PORTFOLIO_CONNECTION_STRING:-}"
  for pair in "${pairs[@]}"; do
    key="${pair%%=*}"
    if [[ "${key,,}" == "$1" ]]; then
      printf '%s' "${pair#*=}"
      return 0
    fi
  done
}

# The connection of pg_dump, psql and pg_restore, from the .NET connection string of the api.
export_pg_environment() {
  export PGHOST PGPORT PGDATABASE PGUSER PGPASSWORD
  PGHOST="$(connection_value host)"
  PGPORT="$(connection_value port)"
  PGPORT="${PGPORT:-5432}"
  PGDATABASE="$(connection_value database)"
  PGUSER="$(connection_value username)"
  PGPASSWORD="$(connection_value password)"
}

# Replaces every secret in the text of stdin, so that neither the log of the container nor the body of a ping holds one.
redact() {
  local line secret
  local -a secrets=(
    "${PORTFOLIO_CONNECTION_STRING:-}" "$(connection_value password)" "${RESTIC_PASSWORD:-}"
    "${AWS_ACCESS_KEY_ID:-}" "${AWS_SECRET_ACCESS_KEY:-}" "${BACKUP_PING_URL:-}" "${DISK_PING_URL:-}"
  )
  while IFS= read -r line || [[ -n "$line" ]]; do
    for secret in "${secrets[@]}"; do
      [[ -n "$secret" ]] && line="${line//"$secret"/***}"
    done
    printf '%s\n' "$line"
  done
}

# ping <address> <ok|fail> [body]: the address when a job is done, address/fail when it is not. An empty address is
# skipped. A ping that cannot be sent is only logged: the missing heartbeat raises the alarm by itself.
ping() {
  local url="$1" body="${3:-}"
  [[ -n "$url" ]] || return 0
  [[ "$2" == fail ]] && url="$url/fail"
  wget -q -T 10 -O /dev/null --post-data "$body" "$url" >/dev/null 2>&1 ||
    wget -q -T 10 -O /dev/null --post-data "$body" "$url" >/dev/null 2>&1 ||
    log 'the ping could not be sent'
}

# The filesystem of the media volume is the one Docker keeps its data on, shared with the rest of the server.
check_disk() {
  local used limit="${BACKUP_DISK_MAX_PERCENT:-85}"
  used="$(df -P "$MEDIA_DIR" | awk 'NR == 2 { sub(/%/, "", $5); print $5 }')"
  [[ "$used" =~ ^[0-9]+$ ]] || { log 'the disk usage could not be read'; return 1; }
  [[ "$limit" =~ ^[0-9]+$ ]] || { log 'BACKUP_DISK_MAX_PERCENT is not a number'; return 1; }
  log "disk usage: ${used}% (limit ${limit}%)"
  (( used <= limit )) || { log 'the disk is fuller than the limit'; return 1; }
}
