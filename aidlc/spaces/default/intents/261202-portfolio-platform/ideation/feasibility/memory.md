<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-02T03:43:01Z — bỏ câu hỏi "AWS services đang dùng" trong stage prose vì dự án cấm AWS; không chuyển cho AWS platform agent đánh giá.
- 2026-12-02T03:43:01Z — hai sai lệch so với docs đã chốt: VPS 4 vCPU/8 GB (không phải 2/4) và dùng PostgreSQL host thay container riêng; ghi vào Issues trong raid-log để cập nhật docs.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
