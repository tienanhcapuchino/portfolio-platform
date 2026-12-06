# syntax=docker/dockerfile:1
# Build context: the repository root. Small image of the verification scripts that run inside the
# Compose network: the smoke test, the Seq retention step and the load generators.
FROM node:24-alpine@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c
LABEL io.portfolio.project="portfolio"
WORKDIR /app
COPY deploy/smoke/smoke.mjs smoke/smoke.mjs
COPY deploy/seq/init-retention.mjs seq/init-retention.mjs
COPY deploy/load/read-load.mjs load/read-load.mjs
COPY deploy/load/web-load.mjs load/web-load.mjs
USER node
CMD ["node", "smoke/smoke.mjs"]
