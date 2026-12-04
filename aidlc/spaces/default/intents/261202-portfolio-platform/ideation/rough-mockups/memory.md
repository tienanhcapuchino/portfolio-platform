<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-02T04:10:00Z — chủ site thêm yêu cầu chống bot + rate limit cho mọi trang public, tải CV và form liên hệ (Q1, Q8); vẽ trạng thái vượt giới hạn trên CV và Contact.
- 2026-12-02T04:10:00Z — "song ngữ bắt buộc khi xuất bản" diễn giải thành: nút Xuất bản bị chặn khi một tab ngôn ngữ chưa điền đủ.
- 2026-12-02T04:10:00Z — WCAG để sau nhưng giữ Lighthouse Accessibility ≥ 95 (Q9); ghi chú trợ năng mỗi màn hình vẫn ghi heading/landmark/điểm vào bàn phím như stage yêu cầu.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
