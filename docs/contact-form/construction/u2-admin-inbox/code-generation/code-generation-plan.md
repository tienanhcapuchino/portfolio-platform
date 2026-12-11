# Code Generation Plan – u2-admin-inbox

## Summary

- Builds: endpoint admin của inbox (danh sách, chi tiết, đánh dấu đọc, xóa, đếm chưa đọc), màn Tin nhắn trong admin với huy hiệu, chỉ mục cho tin chưa đọc và tin mẫu cho E2E
- Touches: `src/Portfolio.{Application,Infrastructure,Api}` (phần Contact và seed), migration mới, `apps/admin/src`, `packages/api-client`, `tests/`
- Tests: khoảng 60 test: xUnit đơn vị và tích hợp, Vitest cho màn hình, 1 spec Playwright kèm axe

## Quyết định thiết kế bám mã hiện có

- Endpoint inbox nằm trong nhóm `/api/admin` hiện có (`RequireAdmin`, `AdminRequestFilter`).
- Chỉ mục một phần phải đặt **tên riêng** (`ix_contact_messages_unread`, trên `received_at`, lọc `read_at IS NULL`). Khai báo không tên trên cùng cột sẽ biến chỉ mục `received_at` hiện có thành chỉ mục một phần.
- `ContactSchemaTests` đang đòi đúng hai chỉ mục, cần cập nhật. Test sidebar đang đếm số mục mờ, cần cập nhật.
- `ExecuteUpdate` không chạy interceptor, nên đặt `updated_at` tường minh khi đổi `read_at`.
- Tin mẫu: mở rộng lệnh `seed-sample` (đã từ chối chạy ngoài Development, Testing, E2E).

## Các bước thực hiện

- [x] **Step 1** – Kiểm tra bộ chạy test hiện có và các lệnh trong `unit-test-instructions.md`.
- [x] **Step 2** – Dữ liệu: thêm chỉ mục `ix_contact_messages_unread` (NFR5.2, Q1 của NFR Design) trong `ContactModelConfiguration`; migration chỉ cộng thêm.
- [x] **Step 3** – Test schema: chỉ mục mới có bộ lọc, chỉ mục `received_at` vẫn đầy đủ (NFR7.1).
- [x] **Step 4** – Repository: truy vấn danh sách (BR2.1, BR2.3), tổng, đếm chưa đọc, chi tiết, đánh dấu (BR3.2), xóa (BR4.2) trong `Contact`; không đọc `ip_hash`, `ip_salt` (NFR1.4).
- [x] **Step 5** – Test tích hợp repository, gồm 10 000 tin có `ANALYZE` trước khi xem kế hoạch truy vấn (NFR5.2, NFR5.3).
- [x] **Step 6** – Application: dịch vụ inbox, cắt trích đoạn (gộp khoảng trắng, 120 ký tự, không cắt đôi ký tự), kiểm tra `page` (gồm số quá lớn).
- [x] **Step 7** – Test đơn vị dịch vụ inbox.
- [x] **Step 8** – API: 6 endpoint theo hợp đồng C2; `page` sai kiểu trả 422; lỗi DB trả 503 `storage_unavailable`; log xóa chỉ có mã tin (NFR1.9); cập nhật hợp đồng bằng `scripts/update-contract.ps1`.
- [x] **Step 9** – Test API: 401, thiếu bảo vệ CSRF, 404, 422, 503, hình dạng phản hồi, log không có dữ liệu cá nhân (BR1.1–BR1.3, BR6.2).
- [x] **Step 10** – `seed-sample`: tạo hơn 20 tin giả (có chưa đọc, có chuỗi giống HTML); test lệnh bị từ chối ở production (NFR1.7).
- [x] **Step 11** – Admin, nền: route danh sách và chi tiết (`/messages?page=n`, `/messages/:id?page=n`), liên kết sidebar, đóng ngăn khi chọn, bộ giữ số chưa đọc và `UnreadBadge` (BR7.1, BR7.2); lối công khai để kết thúc phiên khi 401, an toàn khi nhiều 401 cùng lúc; Toast không tự ẩn.
- [x] **Step 12** – Admin, màn Tin nhắn: `MessageList`, `MessageDetail`, `DeleteMessageDialog` (phần tử `dialog`, Esc chỉ đóng hộp), hai bố cục theo 1024 px, các trạng thái, tin không còn (BR3–BR5, BR6.1), chọn lại tin đang mở tính là mở lại (BR3.3); chữ vi và en.
- [x] **Step 13** – Test thành phần (Vitest, MSW) cho Step 11 và 12.
- [x] **Step 14** – E2E `tests/e2e/specs/admin-u5-inbox.spec.ts` (đọc, đánh dấu, xóa, hai bố cục, axe) và sửa các spec admin bị ảnh hưởng.
- [x] **Step 15** – Tài liệu `deploy/README.md` (phần seed), `source-manifest.json`, `code-summary.md`, `traceability.json`; chạy `pwsh -File scripts/verify.ps1` đến khi xanh.

Trong mỗi tầng: cài đặt trước, rồi viết và chạy test của tầng đó.

## Truy vết story tới bước

| Story | Bước |
|---|---|
| US3.1 (AC3.1.1–AC3.1.4) | 4–9, 11–14 |
| US3.2 (AC3.2.1–AC3.2.3) | 4, 8, 11–14 |
| US3.3 (AC3.3.1–AC3.3.3) | 4, 8, 9, 12–14 |
| US3.4 (AC3.4.1–AC3.4.5) | 6, 8, 9, 12–14 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: Chủ dự án chọn Q4 = A (\"Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework\"); khớp với `scripts/verify.ps1` chạy test sau build và với mặc định của org.md. Lịch sử git và cây test hiện tại (test xUnit/Vitest đi cùng từng Unit) không mâu thuẫn với lựa chọn này.\n- **Ordering**: Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.\n- Độ phủ: sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web + admin), và **tối thiểu 90% cho các module đăng nhập** (tài khoản, TOTP, mã khôi phục, khóa tài khoản sau lần sai, phiên). Các ngưỡng này không được hạ ở bước Build and Test để cho một bước qua; `scripts/checks/coverage.ps1` kiểm tra sàn 80% trong `verify.ps1`.\n- Cho công việc đăng nhập admin: E2E Playwright cho các luồng đăng nhập (mật khẩu, TOTP, mã khôi phục, khóa tài khoản sau 5 lần sai) là **bắt buộc**, dùng khóa bí mật (seed) TOTP cố định trong môi trường test (môi trường test không có Cloudflare Access); kèm test bảo mật ở mức API (khóa tài khoản, giới hạn tốc độ, cờ của cookie).\n- Trước khi đề nghị duyệt bất kỳ thay đổi nào: `pwsh -File scripts/verify.ps1` phải xanh. Nó gồm: kiểm tra Compose, quét secret, build `-warnaserror`, kiểm tra hợp đồng API, test backend, test script PowerShell, `pnpm lint`, kiểm tra format (`dotnet format`, Prettier), `typecheck`, test UI có coverage, sàn coverage, và giới hạn dung lượng bundle.\n- Trước khi merge PR của mỗi Unit: chạy workflow `test.yml` (chạy tay hoặc được gọi; test đầy đủ, E2E, Trivy, Lighthouse, smoke) và nó phải xanh.\n- `ci.yml` chạy tự động trên mỗi PR vào `main`, không chạy test: gồm kiểm tra Compose và quét secret trên các commit của PR, cùng build/format/lint/typecheck theo bộ lọc đường dẫn (backend, web, admin, contract); lỗi thì chặn merge qua check `ci-gate`.\n- Công cụ: backend xUnit + Testcontainers (cần Docker đang chạy); UI Vitest + React Testing Library + MSW; E2E Playwright (+ `@axe-core/playwright`, `toHaveScreenshot()`); contract test bằng sinh lại client từ OpenAPI rồi `git diff`/`tsc`; Lighthouse CI.\n- E2E chạy trên chính Docker image sẽ deploy (`docker-compose.e2e.yml`), dữ liệu seed cố định, Turnstile test key, tài khoản admin seed + `storageState`; môi trường test không có Cloudflare Access.\n- Ngưỡng chất lượng khác: Lighthouse ≥ 95 (gồm Accessibility ≥ 95); không có lỗi a11y nghiêm trọng (axe)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:0e02bc979432411a20d779e8206a7228018e3fee93c841bae9a63279a5d52db0",
  "contract_sha256": "sha256:275eb501ba03310507850714c39b0d58d03947d25165c766b095ba547b5c6b75"
}
```
