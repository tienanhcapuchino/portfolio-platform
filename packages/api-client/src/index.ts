import createClient, { type ClientOptions } from 'openapi-fetch';
import type { components, paths } from './schema';

export type { components, paths };

export type ProblemDetails = components['schemas']['ProblemDetails'];
export type LivenessResponse = components['schemas']['LivenessResponse'];
export type ReadinessResponse = components['schemas']['ReadinessResponse'];

/** Typed client of the portfolio API, shared by web and admin. */
export function createPortfolioClient(options: ClientOptions) {
  return createClient<paths>(options);
}
