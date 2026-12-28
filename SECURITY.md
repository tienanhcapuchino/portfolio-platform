# Security Policy

## Supported versions

This repository runs a single live deployment. Only the latest commit on `main`
(the version deployed to production) receives security fixes.

| Version              | Supported |
| -------------------- | --------- |
| `main` (deployed)    | ✅        |
| Older commits / tags | ❌        |

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report privately through GitHub:
**Security → Report a vulnerability** on this repository
(private vulnerability reporting).

Please include:

- what is affected (public site, admin, API) and the URL or endpoint
- steps to reproduce, or a proof of concept
- the impact you expect

What to expect:

- I acknowledge reports within **3 working days**.
- I send an update at least **once a week** until the report is closed.
- If the report is accepted, I fix it on `main`, deploy, and credit you in the
  advisory if you want. If it is declined, I explain why.

## Scope

In scope: this repository's code and the sites it deploys.

Out of scope: denial-of-service or load testing, social engineering, physical
attacks, and issues in third-party services (Cloudflare, GitHub, hosting
provider) that are not caused by this project's configuration.

Please test only against your own data, and do not access, change or delete
other people's data or messages.
