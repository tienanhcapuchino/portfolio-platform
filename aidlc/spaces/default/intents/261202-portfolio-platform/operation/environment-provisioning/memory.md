<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-08T04:00:00Z — The stage text is written for AWS (VPC, Secrets Manager, cross-account). Mapped each item to its equivalent here (Compose network + UFW + pg_hba, GitHub Environment secrets and shared/.env) and dropped the rest. [Q1]

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-08T04:00:00Z — Nothing was provisioned and the AWS knowledge files of the lead persona were not used: every real step touches the shared VPS, Cloudflare or GitHub and belongs to the owner. The validation report lists what was checked in the repo and read-only commands for the rest. [Q2]

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
