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

# The public site key of the Cloudflare Turnstile widget. Empty means the bot check is off.
turnstile_site_key="${TURNSTILE_SITE_KEY:-}"
case "$turnstile_site_key" in
  *[!A-Za-z0-9_-]*)
    echo "TURNSTILE_SITE_KEY holds characters that are not allowed" >&2
    exit 1
    ;;
esac

cat > "${RUNTIME_CONFIG_PATH:-/tmp/config.js}" <<EOF
window.__CONFIG__ = { apiUrl: "${api_url}", turnstileSiteKey: "${turnstile_site_key}" };
EOF
