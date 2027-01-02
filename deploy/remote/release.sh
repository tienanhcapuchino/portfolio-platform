#!/usr/bin/env bash
# Runs on the VPS as the user "deploy". The deploy and rollback workflows copy this file to
# /opt/portfolio/bin/release.sh and call one command per SSH call (stdin stays free).
#
#   release.sh receive <sha>     unpack the bundle copied to incoming/ into releases/<sha>
#   release.sh pull <sha>        pull the images of the release by digest, tag them <sha> locally
#   release.sh preflight <sha>   check that shared/.env, Docker and the disk are in order
#   release.sh migrate <sha>     run the migrator of the release (exit 0 or the deploy stops)
#   release.sh up <sha>          start the stack from the release and wait until it is healthy
#   release.sh seq-init <sha>    set the Seq retention
#   release.sh smoke <sha>       smoke test inside the Compose network
#   release.sh promote <sha>     make the release current (and the old current the previous one)
#   release.sh restore <sha>     after a failed deploy of <sha>: bring "current" back
#   release.sh check <sha>       the release directory exists and holds the files it needs
#   release.sh prune             remove old releases and their images (portfolio only)
#   release.sh status            print current and previous
#   release.sh seed-admin        by hand, in a terminal: ask for the admin email and password and
#                                create the admin account (or change its password) in the running api
#   release.sh gen-admin-key     by hand, once: make ADMIN_ENCRYPTION_KEY in shared/.env (mode 600), only
#                                when it has no value, and print it once. Back it up (deploy/README.md 1.8)
#   release.sh reset-admin-2fa   by hand: remove the two factor of the admin account and end its sessions
#                                (the account has lost its app and its recovery codes, or the key)
#
# The backup (ADR-0049), by hand, on the release that is current:
#   release.sh backup-init       once: create the restic repository in the bucket
#   release.sh backup-now        run one backup now
#   release.sh backup-list       list the snapshots (tag db and tag media)
#   release.sh restore-db <id>   stop the site, replace the portfolio database with that "db" snapshot, start again
#   release.sh restore-media <id>  the same for the volume portfolio_mediadata and a "media" snapshot
#                                <id> is an id of backup-list or "latest"; both ask for the word "restore"
#
# Everything is bound to the Compose project "portfolio": no command touches another container,
# volume or network, and nothing prunes without a filter. Nothing here edits Nginx, PostgreSQL or
# anything that belongs to odoo-school.
#
# PORTFOLIO_ROOT, DOCKER and FLOCK can be overridden (tests only).
set -euo pipefail
umask 022

ROOT="${PORTFOLIO_ROOT:-/opt/portfolio}"
DOCKER="${DOCKER:-docker}"
FLOCK="${FLOCK:-flock}"
PROJECT='portfolio'
KEEP_RELEASES=3
IMAGE_NAMES=(web admin api migrator tools)
PROJECT_LABEL='io.portfolio.project=portfolio'

log() { printf '[release] %s\n' "$*"; }
die() { printf '[release] ERROR: %s\n' "$*" >&2; exit 1; }

require_sha() {
  [[ "${1:-}" =~ ^[0-9a-f]{40}$ ]] || die "'${1:-}' is not a full commit SHA"
}

release_dir() { printf '%s/releases/%s' "$ROOT" "$1"; }

# release.env is written by the workflow, but it is still checked line by line before it is read.
load_release() {
  local sha="$1" file line
  file="$(release_dir "$sha")/release.env"
  [[ -f "$file" ]] || die "release $sha has no release.env (run the deploy workflow for this SHA)"
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "$line" || "$line" == \#* ]] && continue
    [[ "$line" =~ ^[A-Z][A-Z0-9_]*=[A-Za-z0-9./:@_-]*$ ]] || die "release.env of $sha has an unexpected line"
  done <"$file"
  set -a
  # shellcheck disable=SC1090
  . "$file"
  set +a
  [[ "${TAG:-}" == "$sha" ]] || die "release.env of $sha carries TAG='${TAG:-}'"
  [[ "${GHCR_OWNER:-}" =~ ^[a-z0-9][a-z0-9-]*$ ]] || die "release.env of $sha has no valid GHCR_OWNER"
}

# The tag of a release, read without sourcing the file; a bad value stops the cleanup, so an image
# of a kept release can never be removed because its tag was not read.
release_tag() {
  local tag
  tag="$(sed -n 's/^TAG=//p' "$(release_dir "$1")/release.env" | head -n 1)"
  [[ "$tag" == "$1" ]] || die "release.env of $1 carries TAG='$tag'"
  printf '%s' "$tag"
}

# ADR-0049: the image and the service "backup" are optional, because rollback.yml runs this script for releases from
# before them. A release has them when its compose file names the service.
has_backup() { grep -q '^  backup:' "$(release_dir "$1")/docker-compose.yml" 2>/dev/null; }

release_images() {
  printf '%s ' "${IMAGE_NAMES[@]}"
  if has_backup "$1"; then printf 'backup'; fi
}

compose() {
  "$DOCKER" compose --project-name "$PROJECT" \
    --env-file "$ROOT/shared/.env" \
    --file "$(release_dir "$SHA")/docker-compose.yml" "$@"
}

image_ref() { printf 'ghcr.io/%s/portfolio-platform-%s:%s' "$GHCR_OWNER" "$1" "$TAG"; }

# "current" and "previous" are small text files that hold one SHA each; they are replaced with a
# rename, so a reader sees the old or the new value and never a half written one.
read_pointer() {
  local value=''
  [[ -f "$ROOT/$1" ]] && value="$(head -n 1 "$ROOT/$1" | tr -d '[:space:]')"
  [[ -z "$value" || "$value" =~ ^[0-9a-f]{40}$ ]] || die "$ROOT/$1 does not hold a commit SHA"
  printf '%s' "$value"
}

write_pointer() {
  printf '%s
' "$2" >"$ROOT/$1.tmp"
  mv -T "$ROOT/$1.tmp" "$ROOT/$1"
}

current_sha() { read_pointer current; }
previous_sha() { read_pointer previous; }

cmd_receive() {
  local tarball="$ROOT/incoming/$SHA.tar" dir tmp listing
  [[ -f "$tarball" ]] || die "no bundle at $tarball"
  dir="$(release_dir "$SHA")"
  mkdir -p "$ROOT/releases"
  listing="$(tar -tf "$tarball" | sort | tr '\n' ' ')"
  [[ "$listing" == 'docker-compose.yml release.env release.sh ' ]] || die "the bundle holds unexpected files: $listing"
  if [[ -d "$dir" ]]; then
    # Never overwrite a release that exists: a redeploy of the same SHA must reuse its digests,
    # or "previous" could end up pointing at the build that just failed.
    log "release $SHA exists; its files and digests are kept"
    rm -f "$tarball"
    return
  fi
  tmp="$(mktemp -d "$ROOT/releases/.tmp.XXXXXX")"
  tar -xf "$tarball" -C "$tmp" --no-same-owner
  ln -s ../../shared/.env.cloudflared "$tmp/.env.cloudflared"
  mv -T "$tmp" "$dir"
  rm -f "$tarball"
  log "release $SHA unpacked"
}

cmd_pull() {
  load_release "$SHA"
  local name var ref
  for name in $(release_images "$SHA"); do
    var="IMAGE_${name^^}"
    ref="${!var:-}"
    [[ "$ref" =~ ^ghcr\.io/[a-z0-9._/-]+@sha256:[0-9a-f]{64}$ ]] || die "release.env has no valid digest for $var"
    log "pull $ref"
    "$DOCKER" pull --quiet "$ref" >/dev/null
    # A local tag with the SHA keeps the image findable and protected from the cleanup.
    "$DOCKER" tag "$ref" "$(image_ref "$name")"
  done
  # seq, rustfs and cloudflared come from public registries (pinned by digest in docker-compose.yml) and "up"
  # runs with --pull never, so they are fetched here, in the same step as the images of the project.
  # A service of a public image added to docker-compose.yml belongs in this list and in "up".
  log 'pull seq, rustfs and cloudflared'
  compose pull --quiet seq rustfs cloudflared
}

cmd_preflight() {
  load_release "$SHA"
  "$DOCKER" info --format '{{.ServerVersion}}' >/dev/null || die 'Docker is not reachable'
  local env_file="$ROOT/shared/.env" mode free_kb
  [[ -f "$env_file" ]] || die "$env_file is missing (see deploy/README.md section 3.1)"
  mode="$(stat -c '%a' "$env_file")"
  [[ "$mode" == '600' ]] || die "$env_file must have mode 600 (it has $mode)"
  # Compose reads both files as this user; a file that belongs to root (edited with sudo) fails late.
  [[ -r "$env_file" ]] || die "$env_file is not readable by $(id -un) (chown it to this user, mode 600)"
  [[ -f "$ROOT/shared/.env.cloudflared" ]] || die "$ROOT/shared/.env.cloudflared is missing"
  [[ -r "$ROOT/shared/.env.cloudflared" ]] || die "$ROOT/shared/.env.cloudflared is not readable by $(id -un) (chown it to this user, mode 600)"
  free_kb="$(df --output=avail -k "$ROOT" | tail -n 1 | tr -d ' ')"
  (( free_kb > 3 * 1024 * 1024 )) || die "less than 3 GB free under $ROOT"
  warn_missing_admin_key "$env_file"
  check_turnstile_keys "$env_file"
  check_backup_settings
  log 'preflight passed'
}

# The value of a variable of the env file, read without sourcing it (the file is not shell code).
env_value() { sed -n "s/^$2=//p" "$1" | head -n 1; }

# The same value with CR, blanks and one pair of quotes taken off, as Compose reads it.
clean_env_value() {
  local value
  value="$(env_value "$1" "$2" | tr -d '\r')"
  value="${value#"${value%%[![:space:]]*}"}"
  value="${value%"${value##*[![:space:]]}"}"
  if [[ "$value" == \"*\" || "$value" == \'*\' ]]; then
    value="${value:1:${#value}-2}"
  fi
  printf '%s' "$value"
}

# ADR-0049: with the backup profile on, the backup container stops at start without its settings. Say which names are
# missing before migrate and up; a value is never printed. Also used before a restore.
require_backup_settings() {
  local env_file="$ROOT/shared/.env" name connection key
  local -a missing=()
  for name in BACKUP_REPOSITORY BACKUP_S3_ACCESS_KEY BACKUP_S3_SECRET_KEY RESTIC_PASSWORD BACKUP_PING_URL; do
    [[ -n "$(clean_env_value "$env_file" "$name")" ]] || missing+=("$name")
  done
  (( ${#missing[@]} == 0 )) || die "set ${missing[*]} in shared/.env (deploy/README.md 1.15)"
  # The scripts of the backup split the connection string themselves: exact key names, no quotes around a value.
  connection=";$(clean_env_value "$env_file" PORTFOLIO_CONNECTION_STRING);"
  for key in host database username password; do
    [[ "${connection,,}" == *";$key="[!\;\'\"]* ]] ||
      die 'PORTFOLIO_CONNECTION_STRING must read Host=...;Database=...;Username=...;Password=... without quotes for the backup'
  done
}

check_backup_settings() {
  has_backup "$SHA" && backup_profile_on || return 0
  require_backup_settings
}

# u4-admin-shell: with the admin login on, the api does not start in production without the keys of the bot check
# (Cloudflare Turnstile), so stop here, before migrate and up, with a message that never prints a value. Only a
# release whose compose file has a Turnstile variable on a line that is not a comment is checked: rolling back to
# a release from before u4-admin-shell is never blocked.
check_turnstile_keys() {
  local env_file="$1" compose_file enabled secret site check auth hostname
  compose_file="$(release_dir "$SHA")/docker-compose.yml"
  # The api reads the flag as a .NET boolean, which ignores case: "True" turns the login on too.
  auth="$(clean_env_value "$env_file" ADMIN_AUTH_ENABLED)"
  [[ "${auth,,}" == 'true' ]] || return 0
  grep -Eq '^[^#]*TURNSTILE_' "$compose_file" 2>/dev/null || return 0

  secret="$(clean_env_value "$env_file" TURNSTILE_SECRET_KEY)"
  site="$(clean_env_value "$env_file" TURNSTILE_SITE_KEY)"
  check="$(clean_env_value "$env_file" TURNSTILE_ENABLED)"
  enabled="${check,,}"
  [[ -n "$secret" ]] || die 'ADMIN_AUTH_ENABLED=true but TURNSTILE_SECRET_KEY is empty in shared/.env: the api would not start (deploy/README.md, Turnstile)'
  [[ -n "$site" ]] || die 'ADMIN_AUTH_ENABLED=true but TURNSTILE_SITE_KEY is empty in shared/.env: the api would not start (deploy/README.md, Turnstile)'
  [[ "$enabled" != 'false' ]] || die 'ADMIN_AUTH_ENABLED=true but TURNSTILE_ENABLED=false: the bot check cannot be off in production'
  [[ "$site" =~ ^[0-9A-Za-z_-]+$ ]] || die 'TURNSTILE_SITE_KEY holds characters that are not allowed (only 0-9 A-Z a-z _ -)'
  # Optional by design, but without it the api does not compare the hostname Cloudflare reports with the admin's.
  hostname="$(clean_env_value "$env_file" TURNSTILE_EXPECTED_HOSTNAME)"
  if [[ -z "$hostname" ]]; then
    printf '[release] WARNING: TURNSTILE_EXPECTED_HOSTNAME is empty: the bot check will not compare the hostname (set it to the admin hostname, deploy/README.md)\n' >&2
  fi
}

# With the admin login on and no encryption key the api does not start: say it before the deploy tries.
warn_missing_admin_key() {
  local enabled key
  enabled="$(env_value "$1" ADMIN_AUTH_ENABLED)"
  key="$(env_value "$1" ADMIN_ENCRYPTION_KEY)"
  if [[ "$enabled" == 'true' && -z "$key" ]]; then
    printf '[release] WARNING: ADMIN_AUTH_ENABLED=true but ADMIN_ENCRYPTION_KEY is empty: the api will not start. Run release.sh gen-admin-key\n' >&2
  fi
}

# A restore stops the site and writes into its data: until it ends, nothing else may start the site or migrate.
restore_locked=0
lock_against_restore() {
  (( restore_locked )) && return 0
  exec 8>"$ROOT/restore.lock"
  "$FLOCK" -n 8 || die 'a restore is running; wait until it ends'
  restore_locked=1
}

cmd_migrate() {
  load_release "$SHA"
  lock_against_restore
  compose run --rm --no-deps -T migrator
}

# The backup runs only when COMPOSE_PROFILES of shared/.env names "backup". Naming a service of a profile to "up"
# would start it without the profile, so it is named only then, and removed when the profile was switched off.
backup_profile_on() {
  local profiles
  profiles="$(clean_env_value "$ROOT/shared/.env" COMPOSE_PROFILES)"
  # Compose ignores " # comment" after a value.
  profiles="${profiles%%[[:space:]]#*}"
  [[ ",${profiles//[[:space:]]/}," == *',backup,'* ]]
}

cmd_up() {
  load_release "$SHA"
  lock_against_restore
  compose up --detach --wait --wait-timeout 240 --pull never migrator seq rustfs api web admin cloudflared
  # The backup is started on its own, after the site: when it does not start, the deployment and the way back go on
  # and the missing heartbeat raises the alarm.
  if has_backup "$SHA"; then
    if backup_profile_on; then
      compose up --detach --no-deps --pull never backup ||
        printf '[release] WARNING: the backup service did not start (docker logs %s-backup-1)\n' "$PROJECT" >&2
    else
      compose --profile backup rm --stop --force backup
    fi
  elif ! backup_profile_on; then
    # Rolled back past the backup with the profile off: its container must not stay. With the profile on it is kept,
    # so that the nights go on being backed up.
    if "$DOCKER" container inspect "$PROJECT-backup-1" >/dev/null 2>&1; then
      "$DOCKER" rm --force "$PROJECT-backup-1" >/dev/null
    fi
  fi
}

cmd_seq_init() {
  load_release "$SHA"
  compose run --rm --no-deps -T seq-init
}

cmd_smoke() {
  load_release "$SHA"
  compose --profile checks run --rm --no-deps -T smoke
}

cmd_check() {
  local dir
  dir="$(release_dir "$SHA")"
  [[ -f "$dir/docker-compose.yml" && -f "$dir/release.env" ]] ||
    die "release $SHA is not on this server (it may have been cleaned up). Run the deploy workflow for this SHA with skip_tests."
  log "release $SHA is on this server"
}

# "previous" only changes when the SHA really changes: promoting the SHA that already runs must
# not push it into "previous", or a rollback would start the very build that just failed.
cmd_promote() {
  local cur
  cur="$(current_sha)"
  if [[ "$cur" == "$SHA" ]]; then
    log "release $SHA is already current; previous stays $(previous_sha)"
    return
  fi
  [[ -n "$cur" ]] && write_pointer previous "$cur"
  write_pointer current "$SHA"
  log "current is $SHA, previous is ${cur:-none}"
}

# After a failed start or smoke test of $SHA: put the stack of "current" back, or stop the stack
# when no release has ever been promoted (the first deploy).
cmd_restore() {
  local cur
  cur="$(current_sha)"
  if [[ -z "$cur" ]]; then
    log 'no release was ever promoted: stopping the portfolio stack'
    load_release "$SHA"
    compose down --remove-orphans
    return
  fi
  log "bringing back release $cur"
  SHA="$cur"
  cmd_up
  cmd_seq_init
  cmd_smoke
}

list_releases_newest_first() {
  local entry
  for entry in $(ls -1t "$ROOT/releases" 2>/dev/null || true); do
    [[ "$entry" =~ ^[0-9a-f]{40}$ ]] && printf '%s\n' "$entry"
  done
}

cmd_prune() {
  local -a keep=()
  local entry count=0 name var ref remove_failed=0

  [[ -n "$(current_sha)" ]] && keep+=("$(current_sha)")
  [[ -n "$(previous_sha)" ]] && keep+=("$(previous_sha)")
  while IFS= read -r entry; do
    [[ -z "$entry" ]] && continue
    count=$((count + 1))
    (( count <= KEEP_RELEASES )) && keep+=("$entry")
  done < <(list_releases_newest_first)

  local keep_list=" ${keep[*]} "
  # The directories of old releases first (a few kilobytes each), then the images.
  while IFS= read -r entry; do
    [[ -z "$entry" ]] && continue
    if [[ "$keep_list" != *" $entry "* ]]; then
      log "remove release $entry"
      rm -rf -- "${ROOT:?}/releases/$entry"
    fi
  done < <(list_releases_newest_first)

  # Images: only the release that runs keeps its images. A release that is not current costs disk and nothing else:
  # rollback runs check, pull and up, and the pull fetches the images again from GHCR by the digests in the
  # release.env that stays in releases/<sha> (a few kilobytes). An image has two references here, the local tag
  # <sha> and the digest it was pulled by, and only when both are gone is its space free.
  local cur kept_refs=' ' line one
  cur="$(current_sha)"
  if [[ -n "$cur" && -f "$(release_dir "$cur")/release.env" ]]; then
    kept_refs+="$(
      load_release "$cur"
      for name in $(release_images "$cur"); do
        var="IMAGE_${name^^}"
        printf '%s %s ' "$(image_ref "$name")" "${!var:-}"
      done
    )"
  fi

  while IFS= read -r line; do
    [[ -z "$line" ]] && continue
    for ref in $line; do
      [[ "$ref" == *':<none>' || "$ref" == *'@<none>' ]] && continue
      if [[ "$ref" == *@sha256:* ]]; then
        :
      else
        [[ "${ref##*:}" =~ ^[0-9a-f]{40}$ ]] || continue
      fi
      if [[ "$kept_refs" != *" $ref "* ]]; then
        log "remove image $ref"
        if ! "$DOCKER" image rm "$ref" >/dev/null 2>&1; then
          # The other reference of the same image may have taken it away already.
          one="$("$DOCKER" image inspect "$ref" 2>/dev/null || true)"
          [[ -n "$one" ]] && remove_failed=1
        fi
      fi
    done
  done < <("$DOCKER" image ls --digests --filter 'reference=ghcr.io/*/portfolio-platform-*' --format '{{.Repository}}:{{.Tag}} {{.Repository}}@{{.Digest}}')

  # Dangling leftovers of portfolio builds only. Never a prune without the label filter.
  "$DOCKER" image prune --force --filter "label=$PROJECT_LABEL" >/dev/null || true

  # The images of the release that runs must have survived the cleanup.
  if [[ -n "$cur" && -f "$(release_dir "$cur")/release.env" ]]; then
    (
      load_release "$cur"
      for name in $(release_images "$cur"); do
        "$DOCKER" image inspect "$(image_ref "$name")" >/dev/null 2>&1 ||
          die "the image of $name for the current release $cur is gone"
      done
    )
  fi
  (( remove_failed == 0 )) || log 'some old images could not be removed; they are left in place'
  log 'prune finished'
}

cmd_status() {
  log "current:  $(current_sha || true)"
  log "previous: $(previous_sha || true)"
}

# Creates the admin account, or changes its password, with the seed-admin command of the running api
# container. The email and the password are read here, never taken from the command line, and they
# reach the container only as environment variables: "docker exec -e NAME" without a value copies the
# variable from this process, so neither value appears in an argument, in the process list or in the
# shell history. Nothing is printed, and the exit code of the command (0 done, 1 failure, 2 wrong
# input, 3 another account exists) is the exit code of this command.
cmd_seed_admin() {
  local container="${PROJECT}-api-1" email password again code=0
  printf 'Admin email: ' >&2
  IFS= read -r email || die 'no email was entered'
  printf 'Admin password (not shown): ' >&2
  IFS= read -r -s password || die 'no password was entered'
  printf '\nRepeat the password: ' >&2
  IFS= read -r -s again || die 'the password was not repeated'
  printf '\n' >&2
  [[ -n "$email" ]] || die 'the email is empty'
  [[ -n "$password" ]] || die 'the password is empty'
  [[ "$password" == "$again" ]] || die 'the two passwords differ; nothing was written'
  "$DOCKER" container inspect "$container" >/dev/null 2>&1 || die "the container $container is not running"

  export ADMIN_SEED_EMAIL="$email" ADMIN_SEED_PASSWORD="$password"
  unset email password again
  "$DOCKER" exec -e ADMIN_SEED_EMAIL -e ADMIN_SEED_PASSWORD "$container" dotnet Portfolio.Api.dll seed-admin || code=$?
  unset ADMIN_SEED_EMAIL ADMIN_SEED_PASSWORD
  return "$code"
}

# Makes the key that encrypts the TOTP secrets (32 random bytes, base64) and writes it to shared/.env
# only when the variable has no value yet, so running it twice never changes a key that is in use. The
# file is rewritten through a temporary file of mode 600 and renamed, so a reader sees the old file or
# the new one. The key reaches awk through the environment, never an argument (it would show in the
# process list). It is printed once, on stdout; nothing else prints it and nothing takes it as an argument.
cmd_gen_admin_key() {
  local env_file="$ROOT/shared/.env" tmp key mode previous_umask
  [[ -f "$env_file" ]] || die "$env_file is missing (see deploy/README.md section 3.1)"
  mode="$(stat -c '%a' "$env_file")"
  [[ "$mode" == '600' ]] || die "$env_file must have mode 600 (it has $mode)"
  if [[ -n "$(env_value "$env_file" ADMIN_ENCRYPTION_KEY)" ]]; then
    log 'ADMIN_ENCRYPTION_KEY already has a value; nothing was changed' >&2
    return 0
  fi

  previous_umask="$(umask)"
  umask 077
  key="$(head -c 32 /dev/urandom | base64 | tr -d '\n')"
  tmp="$(mktemp "$ROOT/shared/.env.XXXXXX")"
  if grep -q '^ADMIN_ENCRYPTION_KEY=' "$env_file"; then
    KEY="$key" awk '/^ADMIN_ENCRYPTION_KEY=/ && !done { print "ADMIN_ENCRYPTION_KEY=" ENVIRON["KEY"]; done = 1; next } { print }' "$env_file" >"$tmp"
  else
    cat "$env_file" >"$tmp"
    printf 'ADMIN_ENCRYPTION_KEY=%s\n' "$key" >>"$tmp"
  fi
  chmod 600 "$tmp"
  mv -T "$tmp" "$env_file"
  umask "$previous_umask"

  log 'ADMIN_ENCRYPTION_KEY was written to shared/.env (mode 600). It is shown once, below. Back it up now:' >&2
  printf '%s\n' "$key"
  unset key
}

# Removes two factor of the admin account with the reset-admin-2fa command of the running api container
# (no secret goes in or out; the exit code of the command is the exit code of this one: 0 done or not
# enabled, 1 failure, 2 wrong input, 3 no account).
cmd_reset_admin_2fa() {
  local container="${PROJECT}-api-1" code=0
  "$DOCKER" container inspect "$container" >/dev/null 2>&1 || die "the container $container is not running"
  "$DOCKER" exec "$container" dotnet Portfolio.Api.dll reset-admin-2fa || code=$?
  return "$code"
}

# The backup commands work on the release that runs.
use_current_backup_release() {
  SHA="$(current_sha)"
  [[ -n "$SHA" ]] || die 'no release is current'
  has_backup "$SHA" || die "the current release $SHA has no backup service"
  load_release "$SHA"
}

# Runs a command in the running backup container; its exit code is the exit code of this one.
backup_exec() {
  local container="${PROJECT}-backup-1" code=0
  use_current_backup_release
  "$DOCKER" container inspect "$container" >/dev/null 2>&1 ||
    die "the container $container is not running (COMPOSE_PROFILES of shared/.env must name backup, then deploy)"
  "$DOCKER" exec "$container" "$@" || code=$?
  return "$code"
}

# restore.sh in a one-off container of the backup service; the first arguments go to "compose run".
restore_run() {
  local -a options=()
  while [[ "$1" == --* ]]; do
    options+=("$1" "$2")
    shift 2
  done
  compose --profile backup run --rm --no-deps -T --name "$PROJECT-restore" ${options[@]+"${options[@]}"} \
    --entrypoint /opt/backup/restore.sh backup "$@"
}

# The script ends while the site is stopped (a failed "stop", Ctrl+C, a lost SSH session): stop the one-off
# container, which may still be writing, then start the site. The terminal may be gone, so the rest goes to a log.
site_stopped=0
restore_interrupted() {
  (( site_stopped )) || return 0
  site_stopped=0
  trap '' HUP INT TERM PIPE
  set +e
  printf '[release] the restore was interrupted; starting the site again (%s/restore.log)\n' "$ROOT" >&2
  exec >>"$ROOT/restore.log" 2>&1
  log "$(date -u +%Y-%m-%dT%H:%M:%SZ) restore interrupted; check the data before trusting it"
  "$DOCKER" rm --force "$PROJECT-restore" >/dev/null 2>&1
  ( set -e; cmd_up )
}

# restore-db and restore-media. The snapshot is checked while the site still runs. The backup container is stopped
# first: the one-off container takes its address. Whatever happens after the site stopped, it is started again.
cmd_restore_data() {
  local what="$1" id="$2" answer='' code=0 started=0 noun=database
  [[ "$what" == media ]] && noun=media
  local -a stop=(web admin api) mount=()
  [[ "$id" =~ ^(latest|[0-9a-f]{8,64})$ ]] || die 'the snapshot id must be "latest" or an id of backup-list'
  use_current_backup_release
  require_backup_settings
  lock_against_restore
  if [[ "$what" == media ]]; then
    stop+=(rustfs)
    mount=(--volume portfolio_mediadata:/restore)
  fi

  printf 'This replaces the %s of the site with the snapshot "%s"; what changed since is lost.\n' "$noun" "$id" >&2
  printf 'Run "release.sh backup-now" first to keep the current state. Type "restore" to go on: ' >&2
  IFS= read -r answer || true
  [[ "${answer%$'\r'}" == 'restore' ]] || die 'nothing was changed'

  compose --profile backup stop backup
  if ! restore_run "check-$what" "$id"; then
    if backup_profile_on; then
      compose up --detach --no-deps --pull never backup || log 'the backup service did not start again'
    fi
    die "the snapshot $id cannot be restored; the site was not touched"
  fi

  trap restore_interrupted EXIT
  trap 'exit 130' HUP INT TERM
  site_stopped=1
  compose stop "${stop[@]}"
  restore_run ${mount[@]+"${mount[@]}"} "$what" "$id" || code=$?
  # The result first: starting the site can fail on its own, and the two must not be confused.
  if (( code == 0 )); then
    log "the $noun was restored from $id"
  else
    printf '[release] ERROR: the restore failed (exit %s), check the %s\n' "$code" "$noun" >&2
  fi
  set +e
  ( set -e; cmd_up )
  started=$?
  set -e
  site_stopped=0
  (( started == 0 )) || die 'the site did not start after the restore (docker compose ps; release.sh up <sha>)'
  cmd_smoke || die 'the site started but the smoke test failed'
  return "$(( code == 0 ? 0 : 1 ))"
}

main() {
  local command="${1:-}"
  case "$command" in
    receive | pull | preflight | migrate | up | seq-init | smoke | promote | restore | check)
      SHA="${2:-}"
      require_sha "$SHA"
      case "$command" in
        receive) cmd_receive ;;
        pull) cmd_pull ;;
        preflight) cmd_preflight ;;
        migrate) cmd_migrate ;;
        up) cmd_up ;;
        seq-init) cmd_seq_init ;;
        smoke) cmd_smoke ;;
        promote) cmd_promote ;;
        restore) cmd_restore ;;
        check) cmd_check ;;
      esac
      ;;
    prune) cmd_prune ;;
    status) cmd_status ;;
    seed-admin)
      # No argument: a password given on the command line would be in the process list and the history.
      (( $# == 1 )) || die 'seed-admin takes no argument; it asks for the email and password'
      cmd_seed_admin
      ;;
    gen-admin-key)
      # No argument: a key given on the command line would be in the process list and the history.
      (( $# == 1 )) || die 'gen-admin-key takes no argument; it makes the key itself'
      cmd_gen_admin_key
      ;;
    reset-admin-2fa)
      (( $# == 1 )) || die 'reset-admin-2fa takes no argument'
      cmd_reset_admin_2fa
      ;;
    backup-init | backup-now | backup-list)
      (( $# == 1 )) || die "$command takes no argument"
      case "$command" in
        backup-init) backup_exec restic init ;;
        backup-now) backup_exec /opt/backup/backup.sh ;;
        backup-list) backup_exec restic snapshots --host portfolio ;;
      esac
      ;;
    restore-db | restore-media)
      (( $# == 2 )) || die "$command takes one argument: a snapshot id of backup-list, or latest"
      cmd_restore_data "${command#restore-}" "$2"
      ;;
    *) die "unknown command '$command' (see the header of this file)" ;;
  esac
}

main "$@"
