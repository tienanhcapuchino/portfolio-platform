# How this project is built: a lean AI-DLC

Updated 25 December 2026. Vietnamese working version: [workflow.vi.md](workflow.vi.md).

I build this platform alone with Claude Code as the AI pair. The AI plans, writes code and tests, and records decisions; **I approve every plan, run the full verification and merge every change**. The process is my own lean variant of the AI-Driven Development Life Cycle (AI-DLC) from [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows).

## The loop

```mermaid
flowchart LR
    A["Request"] --> B{"Size?"}
    B -->|S: small fix| C["Plan in chat"]
    B -->|M / L| D["/plan<br/>work file in docs/work/"]
    D --> G1(["Gate 1: I approve the plan"])
    G1 --> E["/build<br/>code, tests, changelog, roadmap;<br/>quick.ps1 and single tests until green"]
    C --> E
    E --> V["I run verify + e2e;<br/>the AI reads the summary"]
    V -->|red| E
    V -->|green| G2(["Gate 2: I review the diff,<br/>commit, open the PR"])
    G2 --> S["/ship<br/>I deploy; the AI records the result"]
```

| Size | When | Record | Human gates |
| --- | --- | --- | --- |
| S | A bug fix or small change in one area | Plan in chat, CHANGELOG line | Diff review |
| M | One feature inside one unit of work | One work file in [docs/work/](work/) | Plan, result |
| L | A new area, several units, or an architecture change | Work file with goals and design, plus an ADR | Goals and design, plan, result |

## What the human owns

- **Decisions.** Stack, security model and architecture are mine; each one is an [ADR](adr/README.md). The AI proposes, I choose.
- **Plans.** No code is written for M or L work until I approve its work file: current state with file and line references, acceptance criteria, tasks, open questions.
- **Verification.** Three tiers, so that my full run happens once per hand-over and passes. The AI runs the fast tier itself before it hands anything over: `scripts/quick.ps1` checks only the files the branch changed (prettier, eslint, type-check, the vitest tests that import them, build, `dotnet format`, unit tests) in a few minutes, and when it fixes a failure it reruns that one test first. I run the full gate: `scripts/verify.ps1` (build, format, lint, type-check, secret scan, unit, integration and UI tests), the end-to-end and accessibility suite and Lighthouse; the AI must not run those (`CLAUDE.md`, and `.claude/settings.json` refuses the common forms). Each run writes a short summary of every failure, which the AI reads itself, fixes in one pass, and answers with the shortest rerun (`-Only` the failed steps, `-LastFailed`).
- **Reviews.** Any change to authentication, database migrations, secrets or infrastructure gets a review pass by a separate reviewer agent before it reaches me, with the findings recorded in the work file.
- **Commits and releases.** The AI does not commit or push on its own: it does so only when I tell it to, every `git commit` and `git push` asks for my confirmation, and such a commit carries a `Co-Authored-By` trailer. I open the pull request and approve the production deploy in GitHub Actions.

## Rules the AI works under

[CLAUDE.md](../CLAUDE.md) holds the standing rules, among them: no AWS services, no published ports in Docker Compose, no secrets in the repository, no passwords, TOTP codes or session cookies in logs, and no change that can affect the other services on the shared VPS. When I correct the AI in a lasting way, it proposes one new rule line, and it is added only after I agree.

## Why lean: what full AI-DLC cost

The project started on the full `feature` plan of AI-DLC: 33 stages in five phases, an approval gate per stage, reviewer agents and automatic sensors. It delivered U1 to U6, U8 and U11 to production between 2 and 19 December 2026, and its records are kept at the git tag `aidlc-archive-2026-12`. Measured on that history:

| | Full AI-DLC (measured at commit b548a4b) | Lean loop (target, to be measured) |
| --- | --- | --- |
| Framework files in the repo | 388 under `.claude/`, 17 hook registrations | 12 files, no hooks |
| Context loaded into every session | About 58 KB of method text (two `CLAUDE.md` files, the AI-DLC rules and memory) | One `CLAUDE.md` of about 5 KB |
| Unit U11 (logo, theme, copyright) | 68 record files, about 37,000 words, 3 days from intent to code | One work file |
| Human approvals per feature | About 15 to 20 | 2 (M) or 3 (L) |

Each unit re-ran ideation and inception even when the parent plan had already designed it, and every approved document was copied from `aidlc/` to `docs/`. Two review-fix rounds done outside the framework on 19 and 20 December (for example [the second round](hotfix-portfolio-review-2/README.md): 16 review items in one branch and one pull request) kept verification, review and documentation, and showed the same quality bar without the ceremony.

The decision itself is recorded as [ADR-0043](adr/0043-lean-workflow.md).

## What was kept from AI-DLC, and what was cut

| Kept | Cut or merged |
| --- | --- |
| Plan first, then human approval before code | Ideation stages (market research, feasibility, team formation): done once, no longer change |
| Units of work and their order: [roadmap.md](roadmap.md) | Separate requirements, user stories, functional, NFR and infrastructure design stages: merged into one work file |
| Decisions as ADRs | Per-stage reviewer agents: one optional review of the diff for risky work |
| Contracts in `contracts/` (OpenAPI), changed in the same pull request | Sensors, audit log, state engine: git history and the work file are the record |
| One verification command, the same on Windows and CI | Moving documents between `aidlc/` and `docs/`: the work file is written in `docs/` |

## Where to look

- Work files: [docs/work/](work/), one per feature, with plan, decisions and results.
- Roadmap of units: [docs/roadmap.md](roadmap.md).
- Decisions: [docs/adr/](adr/README.md); new ones as `docs/adr/NNNN-<slug>.md`.
- AI rules and blocked commands: [CLAUDE.md](../CLAUDE.md), [.claude/settings.json](../.claude/settings.json).
- Commands: `/plan`, `/build`, `/review`, `/ship` in [.claude/skills/](../.claude/skills/) and [.claude/agents/reviewer.md](../.claude/agents/reviewer.md).
