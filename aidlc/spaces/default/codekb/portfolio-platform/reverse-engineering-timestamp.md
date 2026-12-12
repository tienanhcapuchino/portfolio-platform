# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-12
- Commit: 4bb3c4a0b21e011196f8a29adf6979a6bd955560

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: u5-media
fingerprint: d70a3b8f8244e3684db09585a6cd5ea05fbaa9e0
analyzed:
  paths:
    - src/
    - apps/admin/src/
    - apps/web/src/
    - packages/api-client/
    - deploy/
    - scripts/
  components:
    - Portfolio.Api
    - Portfolio.Application
    - Portfolio.Domain
    - Portfolio.Infrastructure
    - web
    - admin
    - "@portfolio/api-client"
    - Deployment stack
    - Quality gate and CI
shallow:
  paths:
    - ./
    - tests/
    - src/Portfolio.DbTools/
    - packages/design-tokens/
    - extras/odoo-school/
```
