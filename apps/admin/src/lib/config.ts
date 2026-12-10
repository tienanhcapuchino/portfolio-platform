/** Values the container writes into /config.js at start-up. Public values only. */
export interface RuntimeConfig {
  readonly apiUrl: string;
  /** The public site key of the Cloudflare Turnstile widget; empty means the bot check is off. */
  readonly turnstileSiteKey: string;
}

declare global {
  interface Window {
    __CONFIG__?: Partial<RuntimeConfig>;
  }
}

/** Null when the configuration was not loaded or is incomplete. */
export function readRuntimeConfig(source: Window = window): RuntimeConfig | null {
  const apiUrl = source.__CONFIG__?.apiUrl;
  if (typeof apiUrl !== 'string' || apiUrl.trim() === '') {
    return null;
  }
  const siteKey = source.__CONFIG__?.turnstileSiteKey;
  return {
    apiUrl: apiUrl.trim(),
    turnstileSiteKey: typeof siteKey === 'string' ? siteKey.trim() : '',
  };
}
