<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-02T03:14:35Z — gom các điểm đã có trong vision/technical-environment/guideline/runbook thành một câu Q1 để xác nhận; người dùng yêu cầu dùng quyết định đã chốt thay vì hỏi lại từ đầu, nên chỉ hỏi những điểm tài liệu không nói (lý do, mốc ra mắt, định lượng "vài giây", ngôn ngữ, site cũ, bên liên quan Odoo, báo cáo).
- 2026-12-02T03:14:35Z — `yourname.dev` trong technical-environment.md/guideline coi là placeholder; domain thật lấy từ vision.md (`tienanh2709.id.vn`). Người dùng xác nhận qua Q1.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-02T03:14:35Z — mâu thuẫn: Q1 xác nhận "song ngữ để sau" nhưng Q5 "làm song ngữ luôn"; hỏi thêm Q9 để chốt mức độ song ngữ ở bản đầu.
- 2026-12-02T03:14:35Z — Q6 "chưa sử dụng site này, nên không sao": chưa rõ portfolio lấy apex ngay hay qua subdomain tạm; hỏi thêm Q10.
