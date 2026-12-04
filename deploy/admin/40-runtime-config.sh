#!/bin/sh
# Runs at every container start (keep LF line endings). Writes public values only.
set -eu

api_url="${API_URL:-/}"
case "$api_url" in
  *[!A-Za-z0-9:/._-]*)
    echo "API_URL holds characters that are not allowed" >&2
    exit 1
    ;;
esac

cat > "${RUNTIME_CONFIG_PATH:-/tmp/config.js}" <<EOF
window.__CONFIG__ = { apiUrl: "${api_url}" };
EOF
