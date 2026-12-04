<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-02T08:38:16Z — Chủ dự án chọn thử đăng nhập vào mọi database kể cả Odoo (chỉ kết nối): kiểm chứng chắc hơn, đổi lại phép thử có chạm tới cổng đăng nhập của database Odoo.
- 2026-12-02T08:38:16Z — CSP chặn từ U1 dùng nonce; xung đột tiềm tàng với ISR ở U3, ghi thành open question.
- 2026-12-02T08:38:16Z — Không circuit breaker: một instance, dựa vào thời gian chờ và trần pool.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
