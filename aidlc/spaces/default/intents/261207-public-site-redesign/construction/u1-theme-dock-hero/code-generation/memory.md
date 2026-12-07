<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
2026-12-07 — Home entry của dock mang testid `brand` (không còn `nav-home`), nên ca "marks the current page" trong components.test.tsx dùng `brand`; `aria-label` của LanguageSwitch thêm hậu tố `: EN`/`: VI` để qua axe `label-content-name-mismatch` (WCAG 2.5.3) khi dock hẹp chỉ hiện mã ngôn ngữ; mã `EN`/`VI` hiện dưới 1024 px (spec ghi 640 px) để dock không tràn ở 640-1024 px.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
