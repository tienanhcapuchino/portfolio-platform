<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-10T00:00:00Z — Cập nhật thêm `scripts/tests/u3-public-site.tests.ps1` (không có trong kế hoạch) vì Lighthouse đổi sang URL theo tên dịch vụ và thêm trang đăng nhập admin.
- 2026-12-10T00:00:00Z — Test preflight cần file mode 600 bị bỏ qua trên Windows (kiểm tay `check_turnstile_keys`); chạy trên Linux.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-10T00:00:00Z — Các spec E2E cũ không đổi: nút đăng nhập tự chờ widget (auto-wait enabled), nên chỉ cần mạng tới Cloudflare, được kiểm ở `scripts/e2e.ps1`.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-10T00:00:00Z — Các spec E2E u4 chưa chạy thật (cần Docker và mạng); chạy ở Build and Test.
