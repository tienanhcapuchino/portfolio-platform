<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-08T03:10:20Z — `skip_tests` implemented as `run_tests: false` of `test.yml`; the stage prose says build/Trivy/push happen "inside deploy.yml" for a hotfix, but one reusable workflow gives the same behaviour (build, scan, push still run) without a second copy of the build.
- 2026-12-08T03:10:20Z — Stage template questions mention CloudWatch Evidently/AppConfig feature flags; treated as not applicable (AWS is forbidden and `cicd-pipeline.md` says there are no flags).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-08T03:10:20Z — `mode: prepare` copies the release and stops before the pull (cicd-pipeline.md says prepare stops "at" the pull step). GHCR packages exist only after the first push and start private, so a pull in prepare would always fail on the first run; infrastructure-specification.md's first-deploy order (prepare, make packages public, then deploy) agrees.
- 2026-12-08T03:10:20Z — `current` and `previous` are text files holding a SHA, not symlinks: symlinks cannot be created on the owner's Windows machine (no developer mode), so the logic could not be tested here. `.env.cloudflared` in a release is still a symlink (Compose reads `env_file` relative to the Compose file).
- 2026-12-08T03:10:20Z — Changed existing tests: the "every action is pinned" check now accepts local `./` workflows and actions and also scans `.github/actions`. `scripts/e2e.ps1` and `scripts/lighthouse.ps1` got `-NoBuild`.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-08T03:10:20Z — Remote steps live in one `bash` script copied to `/opt/portfolio/bin/release.sh` and called once per SSH command, instead of piping the script into `bash -s`: a command that reads stdin (docker compose run) would otherwise swallow the rest of the script. [Q3]
- 2026-12-08T03:10:20Z — PostgreSQL for the stack tests is started with `docker run` and a generated, masked password instead of a job `services:` block: the secret scan (gitleaks) rejects a literal password in a workflow.
- 2026-12-08T03:10:20Z — `concurrency: production` is on the release job, not the whole workflow, so a long test run cannot block an urgent rollback.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-08T03:10:20Z — Nothing in test.yml, deploy.yml, rollback.yml or the SSH/Cloudflare Access path has run on a real runner or the real VPS; only the shell script (with a fake docker) and the helper functions are tested locally.
- 2026-12-08T03:10:20Z — Docker Compose version on the VPS is unknown: `up --wait` with the one-shot `migrator`, and `--pull never`, need checking at the first deploy.
- 2026-12-08T03:10:20Z — The drift warning about Intent Capture & Framing was shown; the owner has not answered, so the stage carries on with it as it is.
