# syntax=docker/dockerfile:1
# Build context: the repository root. One image for every environment: /config.js is written at
# container start.
FROM node:24-alpine@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c AS build
WORKDIR /repo
RUN npm install --global pnpm@12.23.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web/package.json apps/web/
COPY apps/admin/package.json apps/admin/
COPY packages/design-tokens/package.json packages/design-tokens/
COPY packages/api-client/package.json packages/api-client/
COPY packages/flow-sim/package.json packages/flow-sim/
COPY tests/e2e/package.json tests/e2e/
RUN pnpm install --frozen-lockfile --filter "admin..."
COPY packages/design-tokens packages/design-tokens
COPY packages/api-client packages/api-client
COPY packages/flow-sim packages/flow-sim
# The closed list of renderers of the flow simulation, shared with the api (packages/flow-sim reads it).
COPY contracts/flow/renderers.json contracts/flow/renderers.json
COPY apps/admin apps/admin
RUN pnpm --filter ./apps/admin run build

# mainline, not stable: stable-alpine is still nginx 1.30.6 and lacks the fix (1.30.7) for four CRITICAL findings; mainline has it (1.31.x).
# Go back to stable-alpine once it carries nginx 1.30.7 or newer.
FROM nginxinc/nginx-unprivileged:mainline-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e
LABEL io.portfolio.project="portfolio"
# The base image is a few days behind the Alpine security fixes; take the one that exists now.
USER root
RUN apk upgrade --no-cache brotli-libs
COPY deploy/admin/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 deploy/admin/40-runtime-config.sh /docker-entrypoint.d/
COPY --from=build /repo/apps/admin/dist /usr/share/nginx/html
USER 101
EXPOSE 8080
