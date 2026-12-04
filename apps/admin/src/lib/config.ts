/** Values the container writes into /config.js at start-up. Public values only. */
export interface RuntimeConfig {
  readonly apiUrl: string;
}

declare global {
  interface Window {
    __CONFIG__?: Partial<RuntimeConfig>;
  }
}

/** Null when the configuration was not loaded or is incomplete. */
export function readRuntimeConfig(source: Window = window): RuntimeConfig | null {
  const apiUrl = source.__CONFIG__?.apiUrl;
  return typeof apiUrl === 'string' && apiUrl.trim() !== '' ? { apiUrl: apiUrl.trim() } : null;
}
