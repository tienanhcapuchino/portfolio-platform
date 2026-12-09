# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-09
- Commit: 1a13922ebe28a1e80133df504bf5343e0717da30

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: admin-auth-shell
fingerprint: f434b07b0804cd9b9d5393fe4814278a153ca6b9
analyzed:
  paths:
    - ./
  components:
    - Portfolio.Api
    - Portfolio.Application
    - Portfolio.Domain
    - Portfolio.Infrastructure
    - Portfolio.DbTools
    - web
    - admin
    - "@portfolio/api-client"
    - "@portfolio/design-tokens"
    - Deployment stack
    - Quality gate and CI
    - Test suites
shallow:
  paths:
    - apps/web/src/
    - packages/design-tokens/
    - tests/e2e/
    - tests/Portfolio.UnitTests/
    - tests/Portfolio.IntegrationTests/
    - extras/odoo-school/
```
