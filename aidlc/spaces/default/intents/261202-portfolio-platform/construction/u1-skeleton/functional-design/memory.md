<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-02T08:09:41Z — U1 không sở hữu component hay thực thể nghiệp vụ; Functional Design tập trung vào hành vi nền (health, lỗi chuẩn, khung giới hạn tần suất, migrator, token). Chỉ hỏi 5 chỗ tài liệu thượng nguồn còn hở.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-02T08:15:44Z — Chủ dự án chọn không publish port ở bất kỳ file compose nào: giữ quy tắc tuyệt đối, đổi lại không mở được stack Compose bằng trình duyệt trên Windows; kiểm chứng bằng container smoke.
- 2026-12-02T08:15:44Z — Chủ dự án chọn để U3 làm song ngữ, nên FR1.1 (song ngữ từ bolt đầu) chưa đạt sau U1; ghi thành open question.
- 2026-12-02T08:15:44Z — PostgreSQL cài trên Windows (dev) và PostgreSQL của runner (E2E) thay vì container postgres: gần production hơn, đổi lại có điều kiện chuẩn bị máy và runner.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
