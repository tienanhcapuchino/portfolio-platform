# Code Generation Plan – u1-contact-api

## Summary

- Builds: endpoint công khai `POST /api/public/contact` (cờ, giới hạn body, bộ đếm tần suất riêng, honeypot, kiểm tra hợp lệ, Turnstile, lưu tin), thực thể `ContactMessage` kèm migration và tác vụ xóa tin quá 6 tháng
- Touches: `src/Portfolio.Domain/Contact`, `src/Portfolio.Application/Contact`, `src/Portfolio.Infrastructure/Contact` và `Persistence/Migrations`, `src/Portfolio.Api/Endpoints/ContactEndpoints.cs`, `Program.cs`, `ErrorCodes.cs`, `TurnstileVerifier`, `deploy/docker-compose.yml`, hợp đồng `packages/api-client`
- Tests: khoảng 60 test xUnit (đơn vị và tích hợp với Testcontainers) cho Domain, Application, Infrastructure và Api; không có test giao diện (Unit không có UI)

Căn cứ: `functional-spec.md`, `rules.md` (BR1.1–BR9.3), `nfr-requirements/*`, `nfr-design/*` của u1; câu chuyện US1.2–US1.4, US2.1–US2.4, US4.1 (phần máy chủ); hợp đồng C1, C3–C7. Phương pháp test: test-after theo từng tầng (Domain, Application, Infrastructure/dữ liệu, Api); Testing Contract do engine hiển thị.

## Quyết định thiết kế bám mã hiện có (từ khảo sát)

- **Cờ tính năng API:** khóa cấu hình `Contact:Enabled` (biến `Contact__Enabled`), nối với `FEATURE_CONTACT` trong `deploy/docker-compose.yml`; phía web đã có `FEATURE_CONTACT`. Route luôn được ánh xạ; cờ tắt thì handler trả 404 `not_found` trước mọi xử lý (BR1.1).
- **IP tin cậy (BR2.1):** dùng `ClientAddress.Resolve` và `TrustedProxies` hiện có. Yêu cầu bị coi là không có IP tin cậy (400 `untrusted_client`) khi kết quả là `ClientAddress.Unknown`, hoặc khi kết nối đến từ một proxy tin cậy nhưng header `CF-Connecting-IP` thiếu hoặc không hợp lệ (nếu không, mọi người dùng thật sẽ chung IP của proxy). IPv6 được gộp theo /64.
- **Bộ đếm tần suất (BR2.2, NFR5.7, NFR8.2):** thành phần riêng trong Application, KHÔNG dùng `AddPortfolioRateLimiting` (middleware chạy trước handler).
- **Turnstile (BR5.x, NFR5.5, NFR8.4):** thêm giá trị `Capacity` vào `TurnstileResult` của `TurnstileVerifier` hiện có (khi hết 20 chỗ dùng chung) và một cổng riêng của endpoint liên hệ (mặc định 10 chỗ); endpoint truyền `remoteIp` rỗng. Đăng nhập admin coi `Capacity` như lỗi như hiện nay.
- **Body 32 KB (BR1.2):** handler tự đọc body có giới hạn (theo mẫu `ReadBodyAsync` của admin) rồi phân tích bằng System.Text.Json; Content-Length lớn hơn 32 KB bị từ chối trước khi đọc.
- **Tác vụ nền (BR9.x, NFR8.3):** `BackgroundService` đăng ký bằng `AddHostedService` (API chưa có tác vụ nền nào), dùng `TimeProvider`.
- **Log (BR7.1, NFR1.6):** dùng `RequestEvent.Set(http, "<outcome>")` hiện có; không thêm bộ ghi log mới.

## Các bước thực hiện

- [x] **Step 1: Khung dự án và cấu hình sản xuất** – tạo thư mục `Contact` ở các tầng; thêm `ContactSettings` (khóa `Contact:Enabled`, `Contact:PermitLimit` mặc định 3, `Contact:Window` mặc định 1 giờ, `Contact:MaxTrackedClients` mặc định 100000, `Contact:TurnstileConcurrency` mặc định 10) có `Load` kiểm tra: ở production, `PermitLimit` phải bằng 3 và `Window` bằng 1 giờ, và khi `Enabled` bật phải có `Turnstile:SecretKey`, nếu sai thì ném `ConfigurationException` chỉ nêu tên biến (BR2.3, BR5.2, NFR2.3). (US2.1 AC2.1.5)
- [x] **Step 2: Xác nhận test runner và ghi lệnh theo Unit** – dùng `tests/Portfolio.UnitTests` và `tests/Portfolio.IntegrationTests` có sẵn (xUnit, Testcontainers); lệnh theo Unit ghi trong `unit-test-instructions.md`.
- [x] **Step 3: Mô hình dữ liệu – cài đặt** – thực thể `ContactMessage` (`src/Portfolio.Domain/Contact/ContactMessage.cs`; `Entity` + `IAuditable`; thuộc tính `Name`, `Email`, `Body`, `IpHash`, `IpSalt`, `ReceivedAt`, `ReadAt`; factory `Create`) theo entities.md; `ContactModelConfiguration` (`src/Portfolio.Infrastructure/Contact/`, `ApplyContactModel`, bảng `contact_messages`, độ dài tối đa cột, chỉ mục `received_at`) gọi trong `PortfolioDbContext.OnModelCreating`; `DbSet<ContactMessage>`; migration `AddContactMessages` chỉ thêm bảng (NFR7.1, BR6.4). (US1.2 AC1.2.1, AC1.2.6; US2.3 AC2.3.1)
- [x] **Step 4: Mô hình dữ liệu – viết và chạy test** – test Domain `ContactMessage.Create` (hợp lệ, trường rỗng, quá dài), test tích hợp migration (bảng và chỉ mục có mặt, không có cột IP thô, `Down` chạy được) và quy ước mô hình (snake_case, Guid v7, timestamp).
- [x] **Step 5: Truy cập dữ liệu – cài đặt** – `IContactMessageStore` (Application) và `ContactMessageStore` (Infrastructure): thêm một tin, xóa các tin có `received_at` nhỏ hơn cutoff theo lô tối đa 1 000 (BR9.1, NFR8.3), lỗi lưu ném ngoại lệ có kiểm soát; đăng ký trong `ContactRegistration`/`AddPortfolioContact`. (BR6.1, BR6.2, BR9.1)
- [x] **Step 6: Truy cập dữ liệu – viết và chạy test** – test tích hợp với Testcontainers: thêm tin, xóa theo cutoff (tin cũ hơn bị xóa, tin mới hơn còn, đường biên 6 tháng, cuối tháng), xóa theo lô, lỗi cơ sở dữ liệu.
- [x] **Step 7: Logic nghiệp vụ – cài đặt** – trong `src/Portfolio.Application/Contact/`: `ContactRequestValidator` (cắt khoảng trắng, độ dài theo điểm mã Unicode, `turnstileToken` tối đa 2048, `EmailRule` đúng BR4.2); `IpHasher` (SHA-256 của salt nối IP chuẩn hóa, salt ngẫu nhiên riêng, dạng thập lục phân); `ContactRateLimiter` (cửa sổ cố định theo IP, bắt đầu ở yêu cầu đầu, kiểm tra và tăng nguyên tử, `Retry-After` làm tròn lên ≥ 1, mã thế hệ cho hoàn lượt, trần khóa với hàng đợi theo thời điểm bắt đầu, một khóa loại trừ lẫn nhau, `TimeProvider`); `ContactSubmissionService` điều phối honeypot, kiểm tra hợp lệ, cổng đồng thời Turnstile, xác minh, lưu và trả kết quả có `outcome` (BR2.2–BR6.3). (US1.3, US2.1, US2.2, US2.3)
- [x] **Step 8: Logic nghiệp vụ – viết và chạy test** – test đơn vị: validator (ca email `a@b.co`, `a@b`, `a b@c.co`, `@c.co`; biên 100/254/10/5000 ký tự, tiếng Việt có dấu), `IpHasher` (hai tin cùng IP khác hash, không chứa IP thô), `ContactRateLimiter` (3 lượt rồi 429, `Retry-After`, cửa sổ hết hạn, trần khóa với 150 000 IP, hoàn lượt đúng thế hệ, đồng thời), `ContactSubmissionService` (thứ tự FR2.4a với phụ thuộc giả: honeypot trước hợp lệ, không gọi Turnstile khi từ chối sớm, hoàn lượt khi hết chỗ, 503 mapping).
- [x] **Step 9: Xác minh Turnstile và tác vụ nền – cài đặt** – thêm `TurnstileResult.Capacity` vào `TurnstileVerifier` (và cập nhật các nơi dùng enum, giữ hành vi đăng nhập admin); `ContactPurgeService : BackgroundService` (`src/Portfolio.Infrastructure/Contact/`): chạy lúc 18:00 UTC mỗi ngày, không chạy khi khởi động, thử lại 1 giờ một lần tối đa 6 lần trong ngày khi lỗi, hủy êm trong 10 giây, chỉ log số tin đã xóa hoặc mã lỗi. (NFR8.3, NFR10.4, BR9.1–BR9.3, AC4.1.x)
- [x] **Step 10: Xác minh Turnstile và tác vụ nền – viết và chạy test** – test `TurnstileVerifier` trả `Capacity` khi hết chỗ; test `ContactPurgeService` với đồng hồ giả (không chạy lúc khởi động, chạy đúng 18:00 UTC, lỗi rồi thử lại, hủy êm, log chỉ có số lượng).
- [x] **Step 11: Api/endpoint – cài đặt** – `src/Portfolio.Api/Endpoints/ContactEndpoints.cs` (`IEndpointModule`, `MapPost("/api/public/contact")`, `.Accepts<ContactRequest>`, các `.Produces` 202/400/403/404/413/422/429/503, tên `submitContact`, `ProblemWriter` cho lỗi, `RequestEvent.Set` cho `outcome`); thêm mã lỗi `untrusted_client`, `verification_unavailable`, `storage_unavailable` vào `ErrorCodes` và `ErrorCodes.All`; đăng ký `AddPortfolioContact` và `ContactEndpoints` trong `Program.cs` (kể cả khi sinh tài liệu OpenAPI); chạy `pwsh -File scripts/update-contract.ps1` để sinh lại `portfolio-api.json` và `schema.d.ts`. (US1.2–1.4, US2.1–US2.4, FR2.8)
- [x] **Step 12: Api/endpoint – viết và chạy test** – test tích hợp `WebApplicationFactory` + Testcontainers (mẫu `CvApiTests`, `ApiFactory`, `FakeTurnstileVerifier`): 202 và có dòng trong bảng; mọi mã phản hồi của functional-spec (404 cờ tắt, 413, 400 JSON sai, 400 không IP tin cậy kể cả proxy thiếu header, 429 + `Retry-After`, 202 honeypot kể cả dữ liệu sai, 422 theo trường, 403, 503 Turnstile, 503 lưu); thứ tự FR2.4a (cờ tắt, 413 và JSON sai không tăng bộ đếm; yêu cầu thứ 4 hợp lệ nhận 429); không PII trong log (tên, email, nội dung, IP); không `remoteip` gửi tới Turnstile; cô lập đăng nhập admin khi form liên hệ bị tràn; khởi động production sai cấu hình bị từ chối; bản ghi không có IP thô và hai tin cùng IP khác hash; kiểm tra tính nhất quán hợp đồng và `ErrorCodes`.
- [x] **Step 13: Cấu hình môi trường và build** – `deploy/docker-compose.yml`: thêm `Contact__Enabled: ${FEATURE_CONTACT:-false}` cho dịch vụ api (không publish port, không biến mới ngoài `FEATURE_CONTACT` đã phân loại trong `scripts/lib/compose-rules.ps1`); cập nhật `deploy/.env.example` và `deploy/README.md` mô tả `Contact__*`; chạy `scripts/checks/compose-rules.ps1`. Giá trị E2E (hạn mức cao, nguồn IP giả lập) thuộc Unit u3.
- [x] **Step 14: Tài liệu và truy vết** – ghi `code-summary.md` (file đã tạo hoặc sửa, cách chạy, quyết định), `source-manifest.json` và `traceability.json` của stage; chạy `pwsh -File scripts/verify.ps1` và để nó xanh trước khi đề nghị duyệt.

## Truy vết story tới bước

| Story | Bước |
|---|---|
| US1.2 (AC1.2.1, AC1.2.3, AC1.2.6) | 3, 5, 7, 11, 12 |
| US1.3 (AC1.3.1–AC1.3.3, AC1.3.5) | 7, 8, 12 |
| US1.4 (AC1.4.5) | 9, 11, 12 |
| US2.1 (AC2.1.1–AC2.1.6) | 1, 7, 8, 11, 12 |
| US2.2 (AC2.2.1, AC2.2.3) | 7, 8, 12 |
| US2.3 (AC2.3.1–AC2.3.3) | 3, 7, 8, 12 |
| US2.4 (AC2.4.1–AC2.4.3) | 11, 12 |
| US4.1 (AC4.1.1–AC4.1.5) | 5, 6, 9, 10 |

## Assumptions

- Khóa cấu hình `Contact:*` và nối `Contact__Enabled` với `FEATURE_CONTACT` là lựa chọn của bước này (Step 1, Step 13); thiết kế chỉ yêu cầu "cấu hình được qua biến môi trường".
- Kích thước lô xóa 1 000 tin, thời gian chờ hủy 10 giây và cổng riêng 10 chỗ lấy từ NFR Design.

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
