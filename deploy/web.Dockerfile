# syntax=docker/dockerfile:1
# Build context: the repository root.
FROM node:24-alpine@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c AS build
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm install --global pnpm@12.23.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web/package.json apps/web/
COPY apps/admin/package.json apps/admin/
COPY packages/design-tokens/package.json packages/design-tokens/
COPY packages/api-client/package.json packages/api-client/
COPY packages/flow-sim/package.json packages/flow-sim/
COPY tests/e2e/package.json tests/e2e/
RUN pnpm install --frozen-lockfile --filter "web..."
COPY packages/design-tokens packages/design-tokens
COPY packages/api-client packages/api-client
COPY packages/flow-sim packages/flow-sim
# The closed list of renderers of the flow simulation, shared with the api (packages/flow-sim reads it).
COPY contracts/flow/renderers.json contracts/flow/renderers.json
# The list of allowed Markdown components, shared with the api (apps/web/src/components/markdown/directives.ts reads it).
COPY contracts/markdown/allowlist.json contracts/markdown/allowlist.json
COPY apps/web apps/web
RUN pnpm --filter ./apps/web run build

FROM node:24-alpine@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c
LABEL io.portfolio.project="portfolio"
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /repo/apps/web/.next/standalone ./
COPY --from=build /repo/apps/web/.next/static ./apps/web/.next/static
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
