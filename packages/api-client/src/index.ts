import createClient, { type ClientOptions } from 'openapi-fetch';
import type { components, paths } from './schema';

export type { components, paths };

export type ProblemDetails = components['schemas']['ProblemDetails'];
export type LivenessResponse = components['schemas']['LivenessResponse'];
export type ReadinessResponse = components['schemas']['ReadinessResponse'];

// Bodies of the public content API (C1) and of the CV flags (PS36).
export type Localized = components['schemas']['Localized'];
export type ProfilePage = components['schemas']['ProfilePageResponse'];
export type ProfileResponse = components['schemas']['ProfileResponse'];
export type ExperienceResponse = components['schemas']['ExperienceResponse'];
export type SkillResponse = components['schemas']['SkillResponse'];
export type LinkResponse = components['schemas']['LinkResponse'];
export type ProjectSummary = components['schemas']['ProjectSummary'];
export type ProjectDetail = components['schemas']['ProjectDetail'];
export type MetricResponse = components['schemas']['MetricResponse'];
export type SitePageDetail = components['schemas']['SitePageDetail'];
export type CvAvailability = components['schemas']['CvAvailabilityResponse'];

/** Typed client of the portfolio API, shared by web and admin. */
export function createPortfolioClient(options: ClientOptions) {
  return createClient<paths>(options);
}
