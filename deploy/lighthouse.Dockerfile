# syntax=docker/dockerfile:1
# Build context: the repository root. Lighthouse with the Chromium of the Playwright image.
# Development machine and CI runner only.
FROM mcr.microsoft.com/playwright:v1.65.1-noble@sha256:1507cbfc550a63a6b7396791ca4f00df17beb56342d2447b3f106c306f525579
LABEL io.portfolio.project="portfolio"
RUN npm install --global lighthouse@13.6.0
WORKDIR /app
COPY deploy/lighthouse/run.mjs run.mjs
USER pwuser
CMD ["node", "run.mjs"]
