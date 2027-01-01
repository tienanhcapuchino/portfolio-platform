# syntax=docker/dockerfile:1
# Build context: the repository root. Browser tests that run inside the Compose network.
FROM mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199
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
