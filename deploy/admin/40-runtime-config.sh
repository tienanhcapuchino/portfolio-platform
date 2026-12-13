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

# Where the browser sends a violation of the content security policy (U6): the absolute address of the report route of the
# web application, e.g. https://example.test/internal/csp-report. Empty means no report-uri. The address goes into an nginx
# file that the static nginx.conf includes, so the policy itself stays in one place.
csp_report_url="${CSP_REPORT_URL:-}"
case "$csp_report_url" in
  "") ;;
  http://* | https://*)
    case "$csp_report_url" in
      *[!A-Za-z0-9:/._-]*)
        echo "CSP_REPORT_URL holds characters that are not allowed" >&2
        exit 1
        ;;
    esac
    ;;
  *)
    echo "CSP_REPORT_URL must be an absolute http or https address" >&2
    exit 1
    ;;
esac

csp_report_part=""
if [ -n "$csp_report_url" ]; then
  csp_report_part="; report-uri ${csp_report_url}"
fi

cat > "${CSP_REPORT_CONF_PATH:-/tmp/csp-report.conf}" <<EOF
map \$uri \$csp_report_uri { default "${csp_report_part}"; }
EOF

cat > "${RUNTIME_CONFIG_PATH:-/tmp/config.js}" <<EOF
window.__CONFIG__ = { apiUrl: "${api_url}", turnstileSiteKey: "${turnstile_site_key}" };
EOF
