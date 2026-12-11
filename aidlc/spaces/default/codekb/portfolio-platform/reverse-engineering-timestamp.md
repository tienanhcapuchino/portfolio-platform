# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-11
- Commit: 62b6da4d461710fd06802f5e6b8705673f7c2838

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: contact-form
fingerprint: 2890f423b7e0385318a8bc442397886992279654
analyzed:
  paths:
    - src/
    - apps/admin/src/
    - apps/web/src/
    - packages/api-client/
    - deploy/
    - tests/
  components:
    - Portfolio.Api
    - Portfolio.Application
    - Portfolio.Domain
    - Portfolio.Infrastructure
    - web
    - admin
    - "@portfolio/api-client"
    - Deployment stack
    - Test suites
shallow:
  paths:
    - ./
    - src/Portfolio.DbTools/
    - packages/design-tokens/
    - extras/odoo-school/
```
