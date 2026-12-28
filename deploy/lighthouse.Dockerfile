# syntax=docker/dockerfile:1
# Build context: the repository root. Lighthouse with the Chromium of the Playwright image.
# Development machine and CI runner only.
FROM mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199
LABEL io.portfolio.project="portfolio"
RUN npm install --global lighthouse@13.6.0
WORKDIR /app
COPY deploy/lighthouse/run.mjs run.mjs
USER pwuser
CMD ["node", "run.mjs"]
