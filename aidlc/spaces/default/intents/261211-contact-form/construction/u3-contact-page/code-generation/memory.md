<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-11T13:05:00Z — "Nút vô hiệu" khi đang gửi được làm bằng aria-disabled (nút giữ focus, nhãn "Đang gửi…" vẫn đọc được, bấm thêm bị bỏ qua); khi chưa sẵn sàng dùng thuộc tính disabled thật.
- 2026-12-11T13:05:00Z — Ba ô chỉ đọc cả trước khi trang tương tác được, để không có chữ nào form không biết (tránh lệch giữa DOM và trạng thái khi hydrate).
- 2026-12-11T13:05:00Z — Toast về xác minh (chưa xác minh xong, không tải được) được gỡ khi token đến; toast kết quả gửi thì không.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-11T13:10:00Z — E2E chạy trên một PostgreSQL dùng một lần (container riêng, chỉ loopback, env file trong test-results/ bị git bỏ qua) vì máy không có deploy/.env; không đụng database dev của chủ dự án.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-11T14:10:00Z — E2E màn hẹp của hộp thư admin (u2) tràn ngang 28px ở 360px; giả thuyết là huy hiệu chưa đọc trong nút menu của header. Cần chủ dự án quyết sửa ở u2.
- 2026-12-11T14:10:00Z — `SeedSampleTests.Existing_records_are_never_overwritten...` trượt một lần trong lượt verify đầy đủ, qua khi chạy riêng lớp test (19/19); nghi chập chờn, chưa rõ nguyên nhân.
