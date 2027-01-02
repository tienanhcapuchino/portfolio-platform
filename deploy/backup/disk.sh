#!/usr/bin/env bash
# The hourly disk check: pings DISK_PING_URL, or DISK_PING_URL/fail when the disk is fuller than the limit.
set -euo pipefail
. "$(dirname "$0")/lib.sh"

if result="$(check_disk)"; then
  printf '%s\n' "$result"
  ping "${DISK_PING_URL:-}" ok
else
  printf '%s\n' "$result"
  ping "${DISK_PING_URL:-}" fail "$result"
  exit 1
fi
