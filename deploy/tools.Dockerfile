# syntax=docker/dockerfile:1
# Build context: the repository root. Small image of the verification scripts that run inside the
# Compose network: the smoke test, the Seq retention step and the load generators.
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33
LABEL io.portfolio.project="portfolio"
WORKDIR /app
COPY deploy/smoke/smoke.mjs smoke/smoke.mjs
COPY deploy/seq/init-retention.mjs seq/init-retention.mjs
COPY deploy/load/read-load.mjs load/read-load.mjs
COPY deploy/load/web-load.mjs load/web-load.mjs
USER node
CMD ["node", "smoke/smoke.mjs"]
