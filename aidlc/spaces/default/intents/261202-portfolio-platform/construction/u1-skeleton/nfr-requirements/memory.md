<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-02T08:26:55Z — U1 không có dữ liệu nghiệp vụ nên NFR2 và NFR4 ghi N/A; stack đã chốt nên tech-stack-decisions chỉ ghi lại và nêu mục còn mở.
- 2026-12-02T08:26:55Z — Dùng NFR Requirements để làm rõ vài điểm nhỏ còn lại của Functional Design (kiểm tra quyền database ở readiness, môi trường và proxy cục bộ, xác thực Seq cục bộ).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
