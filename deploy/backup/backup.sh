#!/usr/bin/env bash
# One backup (ADR-0049): dump the database, count its rows in the same snapshot, upload the dump with that manifest
# (tag db) and the files of the media volume (tag media) to the restic repository, drop what is older than 7 days,
# check the repository and the disk, then ping. Any failing step pings address/fail with the last lines of the log.
set -euo pipefail
umask 077
. "$(dirname "$0")/lib.sh"

# A fixed host and fixed paths: restic groups snapshots by them, and "forget" works group by group.
RESTIC_HOST='portfolio'
DUMP_DIR="$WORK_DIR/dump"
END='__END__'

dump_database() {
  local psql_pid in out snapshot line table count rows='' separator=''

  export_pg_environment

  # One transaction stays open while pg_dump runs with its snapshot, so the row counts of the manifest are the counts
  # of the dump even when a visitor sends a message in that very minute.
  coproc PSQL { psql --quiet --no-align --tuples-only --no-psqlrc --set ON_ERROR_STOP=1; }
  psql_pid=$PSQL_PID
  exec {in}>&"${PSQL[1]}" {out}<&"${PSQL[0]}"

  printf '%s\n' 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;' 'SELECT pg_export_snapshot();' >&"$in"
  IFS= read -r -t 60 snapshot <&"$out" || { log 'PostgreSQL gave no snapshot'; return 1; }
  snapshot="${snapshot%$'\r'}"

  pg_dump --format=custom --snapshot="$snapshot" --file="$DUMP_DIR/portfolio.dump"

  printf '%s\n' \
    "SELECT format('SELECT %L || chr(9) || count(*) FROM %I.%I;', tablename, schemaname, tablename) FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename" \
    '\gexec' \
    "SELECT '$END';" >&"$in"
  while true; do
    IFS= read -r -t 60 line <&"$out" || { log 'PostgreSQL stopped while counting the rows'; return 1; }
    line="${line%$'\r'}"
    [[ "$line" == "$END" ]] && break
    IFS=$'\t' read -r table count <<<"$line"
    [[ "$table" =~ ^[A-Za-z0-9_]+$ && "$count" =~ ^[0-9]+$ ]] || { log 'unexpected row count line'; return 1; }
    rows+="$separator\"$table\": $count"
    separator=', '
  done
  printf '%s\n' 'COMMIT;' '\q' >&"$in"
  exec {in}>&- {out}<&-
  wait "$psql_pid"
  unset PGPASSWORD

  [[ -n "$rows" ]] || { log 'the database has no table'; return 1; }
  [[ "$rows" =~ \"admin_account\":\ [1-9] ]] || { log 'no admin account: refusing to back up an empty installation'; return 1; }
  pg_restore --list "$DUMP_DIR/portfolio.dump" >"$DUMP_DIR/list.txt"
  grep -q 'TABLE DATA' "$DUMP_DIR/list.txt" || { log 'the dump holds no table data'; return 1; }
  rm -f "$DUMP_DIR/list.txt"

  printf '{"createdAt": "%s", "release": "%s", "rustfsImage": "%s", "rows": {%s}}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${BACKUP_RELEASE:-}" "${BACKUP_RUSTFS_IMAGE:-}" "$rows" >"$DUMP_DIR/manifest.json"
}

# Two connections and packs of 8 MB (Dockerfile): with the defaults a slow upload piles up more than 100 MB of
# temporary packs, over the tmpfs and the memory limit of the container.
restic() { command restic -o s3.connections=2 "$@"; }

run_backup() {
  rm -rf "$DUMP_DIR"
  mkdir -p "$DUMP_DIR"
  dump_database
  log 'database dumped'
  # A new or half restored server must not upload: "forget" counts the 7 days from the newest snapshot, so an empty
  # one would push the good ones out.
  # Files of a bucket only: a new rustfs already has system files under .rustfs.sys.
  [[ -n "$(find "$MEDIA_DIR" -mindepth 2 -type f ! -path "$MEDIA_DIR/.*" -print -quit)" ]] || { log 'no media file: refusing to back up an empty installation'; return 1; }
  # A run stopped half way (deployment, out of memory) leaves its lock. This removes stale locks only.
  restic unlock --quiet
  restic backup --quiet --host "$RESTIC_HOST" --tag db "$DUMP_DIR"
  restic backup --quiet --host "$RESTIC_HOST" --tag media "$MEDIA_DIR"
  log 'uploaded'
  # Everything of the last 7 days stays (ADR-0010). Not "keep-daily": a run by hand after something went wrong would
  # take the place of the good snapshot of that night.
  restic forget --host "$RESTIC_HOST" --keep-within 7d --prune --quiet
  restic check --quiet
  check_disk
}

# One run at a time: the scheduler and "release.sh backup-now" can meet.
exec 9>"$WORK_DIR/backup.lock"
flock -n 9 || { log 'another backup is running'; exit 1; }

output="$WORK_DIR/backup.log"
trap 'rm -rf "$DUMP_DIR" "$output"' EXIT

set +e
(
  set -e
  run_backup
) >"$output" 2>&1
code=$?
set -e

redact <"$output"
if (( code == 0 )); then
  log 'backup finished'
  ping "${BACKUP_PING_URL:-}" ok
else
  log "backup failed (exit $code)"
  ping "${BACKUP_PING_URL:-}" fail "$(tail -n 5 "$output" | redact)"
fi
exit "$code"
