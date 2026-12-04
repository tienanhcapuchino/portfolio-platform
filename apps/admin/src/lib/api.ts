import { createPortfolioClient } from '@portfolio/api-client';
import type { RuntimeConfig } from './config';

/** The typed API client of the admin application. "/" means the origin that served the page. */
export function createApi(config: RuntimeConfig, origin: string = window.location.origin) {
  return createPortfolioClient({ baseUrl: new URL(config.apiUrl, origin).href.replace(/\/$/, '') });
}
