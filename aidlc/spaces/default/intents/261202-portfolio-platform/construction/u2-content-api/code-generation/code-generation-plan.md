# Kế hoạch sinh mã – u2-content-api

## Summary

- Builds: mô hình dữ liệu nội dung song ngữ, sáu API chỉ đọc cho public, lệnh nạp dữ liệu mẫu và phép đo tốc độ đọc.
- Touches: `src/` (Domain, Application, Infrastructure, Api), `tests/`, `deploy/`, `scripts/`, `packages/api-client/`.
- Tests: khoảng 80 test: unit, integration với PostgreSQL thật (Testcontainers) và test script PowerShell.

Story: **US1.6** (dữ liệu và API xem case study) và **US3.13** (nháp và chưa tới lịch không lộ ra). Không có việc giao diện ở Unit này, nên tầng "Frontend behavior" được bỏ.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: Chủ dự án chọn Q4 = A (\"Viết code xong mới viết test cho từng lớp (test-after) – mặc định của framework\"); khớp với `scripts/verify.ps1` chạy test sau build và với mặc định của org.md.\n- **Ordering**: Với mỗi tầng có thể test (Domain, Application, API của backend; logic và component của UI), chúng tôi cài đặt tầng đó trước, rồi viết và chạy test của chính tầng đó trước khi chuyển sang tầng kế tiếp.\n- Độ phủ: sàn **80% line coverage cho toàn bộ backend và toàn bộ UI** (web + admin). Ngưỡng này không được hạ ở bước Build and Test để cho một bước qua.\n- Trước khi đề nghị duyệt bất kỳ thay đổi nào: `pwsh -File scripts/verify.ps1` (gồm build `-warnaserror`, `dotnet test`, `pnpm -r lint`, `typecheck`, `pnpm test`) phải xanh.\n- Trước khi merge PR của mỗi Unit: chạy workflow `test.yml` (test đầy đủ, E2E, Trivy, Lighthouse) và nó phải xanh.\n- `ci.yml` chạy tự động trên mỗi PR: build + lint/format/typecheck; lỗi thì chặn merge.\n- Công cụ: backend xUnit + Testcontainers (cần Docker đang chạy); UI Vitest + React Testing Library + MSW; E2E Playwright (+ `@axe-core/playwright`, `toHaveScreenshot()`); contract test bằng sinh lại client từ OpenAPI rồi `git diff`/`tsc`; Lighthouse CI.\n- E2E chạy trên chính Docker image sẽ deploy (`docker-compose.e2e.yml`), dữ liệu seed cố định, Turnstile test key, tài khoản admin seed + `storageState`; môi trường test không có Cloudflare Access.\n- Ngưỡng chất lượng khác: Lighthouse ≥ 95 (gồm Accessibility ≥ 95); không có lỗi a11y nghiêm trọng (axe)."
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
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
  "input_sha256": "sha256:dc73bd24304346a13a176b64b4bbb8a33113fda148673e0adb71865fc30b4d81",
  "contract_sha256": "sha256:7991bdef1687b67d3ad08ee1d318be28c17cb464ff94d61199dcb021bbfb59ca"
}
```

## Các bước

- [x] **Step 1 – Khung và cấu hình.** Thư mục `Content` trong bốn project của `src/`. Thêm `src/Portfolio.Api/appsettings.json` chứa chính sách `RateLimiting:Policies:public-read` (`PermitLimit` 120, `Window` 00:01:00, `Scope` `Shared`, `Subjects` `TrustedProxyOnly`). Không thêm package mới. (US1.6; NFR6.20, NFR11.2)

- [x] **Step 2 – Bộ chạy test.** Thư mục `Content` trong `tests/Portfolio.UnitTests` và `tests/Portfolio.IntegrationTests`; file `scripts/tests/u2-content-api.tests.ps1` và thêm nó vào bước `script tests` của `scripts/verify.ps1`. Chạy ba lệnh trong `unit-test-instructions.md` để xác nhận chạy được trước test đầu tiên. (NFR5.4)

- [x] **Step 3 – Mô hình dữ liệu và schema.** (US1.6, US3.13; `entities.md`, BR2.1, BR3.1, BR5.1, NFR12.9, NFR12.11)
  - Domain: `LocalizedText`, `Tag`, `ProfileLink`, `ProjectMetric`, `ProductionSystemBlock`, `Profile`, `Experience`, `Skill`, `Project`, `Post`, `SitePage`, trạng thái `draft`, `scheduled`, `published`; chuỗi trống lưu `null`; kiểm slug, giới hạn độ dài, giao thức đường dẫn, `endMonth` không trước `startMonth`.
  - Một migration `AddContentTables`, chỉ thêm. Cột chung của mọi bảng: `id` (Guid v7), `version`, `created_at`, `updated_at`.
  - `profile`: `full_name_vi/en`, `headline_vi/en`, `summary_vi/en`, `links` (jsonb), `avatar_media_id`; tối đa một bản ghi.
  - `experiences`: `kind`, `organization_vi/en`, `role_vi/en`, `start_month`, `end_month`, `description_vi/en`, `achievements` (jsonb), `display_order`.
  - `skills`: `name_vi/en`, `group_vi/en`, `display_order`.
  - `projects`: `slug`, `status`, `scheduled_at`, `published_at`, `title_vi/en`, `summary_vi/en`, `body_vi/en`, `scale_vi/en`, `architecture_vi/en`, `trade_offs_vi/en`, `measured_results_vi/en`, `metrics` (jsonb), `tags` (jsonb), `featured`, `repository_url`, `demo_url`, `cover_media_id`, `deleted_at`.
  - `posts`: `slug`, `status`, `scheduled_at`, `published_at`, `title_vi/en`, `excerpt_vi/en`, `body_vi/en`, `tags` (jsonb), `cover_media_id`, `deleted_at`.
  - `site_pages`: `slug`, `status`, `scheduled_at`, `published_at`, `title_vi/en`, `body_vi/en`.
  - Ràng buộc: slug duy nhất mỗi bảng, so theo byte; `status` đúng giá trị; `scheduled` cần `scheduled_at`; `published` cần `published_at`; cột song ngữ không chứa chuỗi trống.

- [x] **Step 4 – Test mô hình và schema.** Unit test quy tắc Domain; integration test migration trên PostgreSQL 17 (áp dụng từ baseline, các ràng buộc, xóa mềm, `created_at`, `updated_at`). Chạy xanh. (BR2.1, BR3.1, BR5.1)

- [x] **Step 5 – Truy cập dữ liệu.** Giao diện đọc ở Application; hiện thực ở Infrastructure: điều kiện công khai viết một chỗ, ngày xuất bản hiệu lực, thứ tự, một truy vấn cho mỗi danh sách và chi tiết, ba truy vấn cho profile, danh sách không tải thân bài; hạn chót 1,5 giây qua chính sách thử lại; kết nối của api đặt `Cancellation Timeout` 200 ms, migrator giữ mặc định. (US1.6, US3.13; BR1.1, BR1.3, BR4.1, BR4.3, NFR1.7, NFR1.8, NFR3.8)

- [x] **Step 6 – Test truy cập dữ liệu.** Ma trận trạng thái (nháp, tới lịch, chưa tới lịch, thùng rác, thiếu ngôn ngữ) với đồng hồ giả; thứ tự và trùng ngày; số truy vấn không đổi theo số mục; database tạm dừng thì lỗi trong 2 giây. Chạy xanh. (BR1.1, BR1.3, BR4.1, NFR3.7, NFR3.8)

- [x] **Step 7 – Logic nghiệp vụ.** Kiểu phản hồi public theo "Hình dạng phản hồi"; để `null` bản ngôn ngữ thiếu; khối hệ thống đang chạy; kiểm `lang`; quy tắc khóa slug và cố định ngày xuất bản (BR3.2) ở Domain cho U6, U7 dùng. (BR2.2–BR2.5, BR3.2, BR4.2, BR4.4, NFR6.18)

- [x] **Step 8 – Test logic nghiệp vụ.** Unit test cho từng quy tắc ở Step 7. Chạy xanh.

- [x] **Step 9 – API.** (US1.6, US3.13)
  - Sáu endpoint GET dưới `/api/public`; slug sai định dạng, không công khai hoặc không tồn tại trả cùng 404; `lang` sai trả 422. (BR1.2, BR2.3, NFR6.16, NFR6.19)
  - `ETag` mạnh bằng SHA-256 của thân; `If-None-Match` so yếu, nhận danh sách và `*`, trả 304; `Cache-Control: no-cache` cho 200 và 304, `no-store` cho mọi phản hồi lỗi gồm 429 và 500. (BR4.5, NFR1.9, NFR2.1)
  - JSON giữ chữ tiếng Việt dạng UTF-8; khai kiểu và status 200, 304, 404, 422, 429, 500 cho OpenAPI. (NFR6.22, NFR12.12)
  - Mở rộng khung giới hạn tần suất với `Scope` (`PerEndpoint` mặc định, `Shared`) và `Subjects` (`All` mặc định, `TrustedProxyOnly`); giá trị lạ làm khởi động lỗi; bước sinh OpenAPI không đòi cấu hình. (NFR6.20, NFR6.21, NFR9.13)
  - Log lỗi database ghi loại lỗi và mã SqlState, không ghi thông điệp có địa chỉ máy chủ; hạ log lỗi trùng của EF Core; quá hạn là 500 có log. (NFR10.9, NFR10.10)

- [x] **Step 10 – Test API và cập nhật hợp đồng.** Integration test: hình dạng phản hồi, 404 giống nhau, 422, `ETag`/304, 429 tính chung qua proxy tin cậy và không đếm lời gọi trực tiếp, chính sách U1 không đổi, database tắt, nội dung log. Chạy `pwsh -File scripts/update-contract.ps1` để cập nhật tài liệu OpenAPI và `packages/api-client`. Ghi điểm lệch với C1 vào `code-summary.md`.

- [x] **Step 11 – Lệnh nạp dữ liệu mẫu.** Đối số `seed-sample` (tùy chọn `--scale`) xử lý trước khi dựng web host; chỉ chạy khi `ASPNETCORE_ENVIRONMENT` khai rõ `Development`, `Testing`, `E2E`; một giao dịch; bỏ qua khóa đã có; bộ mẫu theo BR6.3; bộ quy mô theo `performance-design.md`; log số tạo và bỏ qua, mã thoát. (BR6.1–BR6.3, NFR6.24, NFR9.10, NFR10.11, NFR12.10)

- [x] **Step 12 – Test lệnh nạp.** Từng môi trường được phép và bị từ chối; chạy hai lần không nhân đôi; lỗi giữa chừng không để lại gì; bộ mẫu bao đủ trường hợp và hiện đúng qua API. Chạy xanh.

- [x] **Step 13 – Môi trường và build.** (NFR1.6, NFR6.21, NFR9.10–NFR9.12)
  - `scripts/lib/stack-guard.ps1`: chốt an toàn dạng danh sách cho phép theo `infrastructure-specification.md`.
  - `scripts/e2e.ps1`: gọi chốt trước `up`, nạp dữ liệu mẫu sau khi stack healthy.
  - `deploy/docker-compose.load.yml` (`loaddb`, `loadgen`, bật cả `seq` khi đo), `deploy/load/init-loaddb.sql`, `deploy/load/read-load.mjs`, thêm vào `deploy/tools.Dockerfile`.
  - `scripts/measure-read-latency.ps1` theo các bước của stack đo.
  - `scripts/checks/compose-rules.ps1`, `scripts/lib/compose-rules.ps1`: file mới, profile `load`, kiểm địa chỉ `cloudflared` khớp danh sách proxy tin cậy.

- [x] **Step 14 – Test script.** Từng trường hợp chốt từ chối và được phép (không đụng container thật), luật Compose mới. Chạy xanh.

- [x] **Step 15 – Kiểm chứng, tài liệu, truy vết.** Chạy `pwsh -File scripts/verify.ps1` tới xanh; chạy `scripts/e2e.ps1` và `scripts/measure-read-latency.ps1` trên máy dev nếu đủ điều kiện, ghi số đo, không đạt thì báo, không hạ ngưỡng; thêm mục nạp dữ liệu mẫu và đo vào `deploy/README.md`; viết `code-summary.md`, `source-manifest.json`, `traceability.json`. Không commit, không push, không đụng VPS.
