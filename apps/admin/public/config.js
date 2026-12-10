// Development default. In the container this file is replaced by deploy/admin/40-runtime-config.sh.
// An empty turnstileSiteKey means the bot check is off (run the API with Turnstile__Enabled=false).
window.__CONFIG__ = { apiUrl: '/', turnstileSiteKey: '' };
