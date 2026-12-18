<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
2026-12-18T00:00:00Z — loop-back 1: test NFR23.13/NFR22.15 lộ thiếu sót của mã: log lưu của `BrandingService` chỉ có kết quả, một version và nhóm; không có version trước, thời gian xử lý, `field` và mã lỗi. Đã sửa nhỏ, chỉ phần log (`Finish`, thêm `Stopwatch`); không đổi kết quả trả về.
2026-12-18T00:00:00Z — loop-back 1: test NFR2.11 lộ thiếu sót: `HttpRevalidationNotifier` không ghi gì khi thành công và cảnh báo không có thẻ. Đã thêm một dòng mức thông tin (thẻ, số lần thử) và thẻ vào cảnh báo; hành vi gọi web không đổi. Lệnh test cũ `RevalidationNotifierTests` vẫn đúng (không có cảnh báo khi thành công).
2026-12-18T00:00:00Z — loop-back 1: NFR22.15 yêu cầu 413 ghi mức thông tin và 429 ghi riêng kèm số đếm; mã dùng chung (`AdminGroupFilters`, `RateLimitingRegistration`) ghi mức cảnh báo qua `RequestSummaryMiddleware` (413 có `EventCode=body_too_large`, 429 không có mã riêng và không có bộ đếm). Không sửa vì thuộc hạ tầng dùng chung nhiều Unit; đề xuất: thêm `RequestEvent.Set(http, "rate_limited")` và bộ đếm trong `OnRejected` ở một Unit/giai đoạn observability-setup. Test chỉ khẳng định phần đang có.
2026-12-18T00:00:00Z — loop-back 1: test quét log trong E2E đọc Seq qua mạng của stack (`SEQ_URL`, mặc định `http://seq`); chưa chắc cổng 80 của Seq truy cập được từ container e2e. Nếu không đọc được, test tự dừng (skip) kèm thông báo thay vì báo xanh.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
