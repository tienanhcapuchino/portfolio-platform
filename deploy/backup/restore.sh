#!/usr/bin/env bash
# The restore side of the backup (ADR-0049), run by "release.sh restore-db | restore-media" in a one-off container
# while the site is stopped.
#
#   restore.sh check-db <id>      the snapshot holds a readable dump and manifest; prints the manifest
#   restore.sh db <id>            replace the database with the dump, in one transaction
#   restore.sh check-media <id>   the snapshot holds at least one file of the media volume
#   restore.sh media <id>         write the snapshot over the volume mounted at /restore
#
# <id> is a snapshot id of "release.sh backup-list", or "latest".
set -euo pipefail
umask 077
. "$(dirname "$0")/lib.sh"

RESTORE_DIR="${BACKUP_RESTORE_DIR:-/restore}"
DUMP_DIR="$WORK_DIR/dump"

mode="${1:-}"
id="${2:-}"
[[ "$mode" =~ ^(check-db|db|check-media|media)$ ]] || { log 'usage: restore.sh check-db|db|check-media|media <id>'; exit 2; }
[[ "$id" =~ ^(latest|[0-9a-f]{8,64})$ ]] || { log 'the snapshot id must be "latest" or an id of backup-list'; exit 2; }

# The restore drill reads the repository with a key that cannot write: no lock file, no unlock.
read_only="${RESTORE_READ_ONLY:-}"
restic() {
  if [[ -n "$read_only" ]]; then command restic "$@" --no-lock; else command restic "$@"; fi
}

# A file of the dump snapshot, on stdout. backup.sh uploads /tmp/dump, so the paths are fixed.
snapshot_file() { restic dump --host portfolio --tag db "$id" "/tmp/dump/$1"; }

fetch_dump() {
  mkdir -p "$DUMP_DIR"
  snapshot_file portfolio.dump >"$DUMP_DIR/portfolio.dump"
  pg_restore --list "$DUMP_DIR/portfolio.dump" >"$DUMP_DIR/list.txt"
  grep -q 'TABLE DATA' "$DUMP_DIR/list.txt" || { log 'the dump holds no table data'; return 1; }
}

# The SQL of the restore. COMMIT is only written after pg_restore read the whole dump: when anything fails before,
# psql reaches the end of its input inside the transaction and PostgreSQL rolls everything back.
restore_sql() {
  printf '%s\n' \
    'BEGIN;' \
    "DO \$\$ BEGIN IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public') AND to_regclass('public.\"__EFMigrationsHistory\"') IS NULL THEN RAISE EXCEPTION 'this is not the database of the portfolio'; END IF; END \$\$;" \
    "SELECT format('DROP TABLE IF EXISTS public.%I CASCADE;', tablename) FROM pg_tables WHERE schemaname = 'public'" \
    '\gexec'
  pg_restore --no-owner --no-privileges --file=- "$DUMP_DIR/portfolio.dump" || return 1
  # Sessions of the time of the backup must not come back to life.
  printf '%s\n' \
    "SELECT format('DELETE FROM public.%I;', tablename) FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('admin_session', 'pending_logins')" \
    '\gexec' \
    'COMMIT;'
}

media_files() {
  # "restic ls" prints a header, then one path per line. Only what is inside a bucket counts, not the system folders of
  # rustfs (their names start with a dot), which a new and empty one already has.
  restic ls --recursive --host portfolio --tag media "$id" /media | grep -c '^/media/[^./][^/]*/.' || true
}

require_media_files() {
  local count
  count="$(media_files)"
  [[ "$count" =~ ^[0-9]+$ ]] && (( count > 0 )) || { log 'the media snapshot holds no file'; return 1; }
  log "media snapshot: $count entries"
}

# The files of rustfs belong to the version that wrote them; the manifest of the database snapshot names it.
warn_other_rustfs() {
  local written
  written="$(restic dump --host portfolio --tag db latest /tmp/dump/manifest.json 2>/dev/null |
    sed -n 's/.*"rustfsImage": "\([^"]*\)".*/\1/p')" || return 0
  [[ -z "$written" || "$written" == "${BACKUP_RUSTFS_IMAGE:-}" ]] ||
    log "WARNING: the latest backup was written by rustfs $written, this release runs ${BACKUP_RUSTFS_IMAGE:-unknown}"
}

# A backup container stopped in the middle of "forget" leaves a lock. This removes stale locks only.
[[ "$mode" != check-* || -n "$read_only" ]] || restic unlock --quiet

case "$mode" in
  check-db)
    fetch_dump
    snapshot_file manifest.json
    ;;
  db)
    fetch_dump
    export_pg_environment
    restore_sql | psql --quiet --no-psqlrc --set ON_ERROR_STOP=1 --output=/dev/null
    log 'database restored'
    ;;
  check-media)
    require_media_files
    warn_other_rustfs
    ;;
  media)
    require_media_files
    # --delete: a file uploaded after the backup must not stay beside the metadata of rustfs that no longer names it.
    restic restore "$id:/media" --host portfolio --tag media --target "$RESTORE_DIR" --delete
    log 'media restored'
    ;;
esac
