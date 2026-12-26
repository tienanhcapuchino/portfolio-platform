# syntax=docker/dockerfile:1
# Build context: the repository root. Browser tests that run inside the Compose network.
FROM mcr.microsoft.com/playwright:v1.65.1-noble@sha256:1507cbfc550a63a6b7396791ca4f00df17beb56342d2447b3f106c306f525579
LABEL io.portfolio.project="portfolio"
WORKDIR /repo
RUN npm install --global pnpm@12.23.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web/package.json apps/web/
COPY apps/admin/package.json apps/admin/
COPY packages/design-tokens/package.json packages/design-tokens/
COPY packages/api-client/package.json packages/api-client/
COPY packages/flow-sim/package.json packages/flow-sim/
COPY tests/e2e/package.json tests/e2e/
RUN pnpm install --frozen-lockfile --filter "@portfolio/e2e..."
COPY packages/design-tokens/src packages/design-tokens/src
# web-u15-sim-labels draws every simulation with the code of the site.
COPY packages/flow-sim/src packages/flow-sim/src
COPY tests/e2e tests/e2e
WORKDIR /repo/tests/e2e
CMD ["node_modules/.bin/playwright", "test"]
