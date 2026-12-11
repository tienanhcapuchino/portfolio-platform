# Code Generation Plan – u3-contact-page

## Summary

- Builds: trang liên hệ `/contact` (vi, en) với form, Turnstile, thông báo, nút vào từ trang chủ và CV, sitemap và CSP theo cờ bật
- Touches: `apps/web/src` (trang, thành phần, cấu hình, CSP, sitemap, chuỗi), `deploy/` (Compose, E2E, Lighthouse, README), `tests/e2e`
- Tests: khoảng 45 test Vitest, 1 spec Playwright kèm axe, tạo lại ảnh chuẩn E2E của trang công khai

## Quyết định thiết kế bám mã hiện có

- `features().contact` trả `true` chỉ khi `FEATURE_CONTACT` bật **và** `TURNSTILE_SITE_KEY` khớp `^[0-9A-Za-z_-]+$`. Header, dock, trang chủ, sitemap đang đọc `features()` nên theo cùng một giá trị, không sửa riêng từng nơi. Lỗi cấu hình được ghi một lần lúc khởi động, chỉ nêu tên biến.
- Trang gọi `POST /api/public/contact` bằng `fetch`, chỉ `import type` từ `@portfolio/api-client`. Không thêm phụ thuộc.
- Form chạy ở trình duyệt; tiêu đề, mô tả, ghi chú quyền riêng tư dựng ở máy chủ. Chuỗi đã dịch truyền qua props.
- Khi tắt, chuỗi CSP giữ y như hiện nay.

## Chỉnh so với thiết kế đã duyệt (từ review NFR Design)

- **Đồng hồ 10 giây của Turnstile** chỉ tính đến lúc script tải xong và widget được dựng. Sau đó không hẹn giờ, vì widget có thể đang chờ người xem bấm xác minh. Bấm Gửi khi chưa có token chỉ báo "chưa xác minh xong". Token đến muộn thì gỡ thông báo lỗi.
- **Liên kết quyền riêng tư** theo `security-design.md`: câu ghi chú luôn hiện, liên kết chỉ hiện khi trang `privacy` tồn tại. Lỗi API khi hỏi trang đó bị bắt, form vẫn dùng được. (`frontend-components.md` ghi "luôn hiện" liên kết; bản này thay chỗ đó.)

## Các bước thực hiện

- [x] **Step 1** – Kiểm tra bộ chạy test web hiện có và các lệnh trong `unit-test-instructions.md`.
- [x] **Step 2** – Logic: `lib/config.ts` (bật theo cờ và site key, hàm đọc site key), lỗi khởi động trong `lib/startup.ts` và `instrumentation.ts`; `lib/security-headers.ts` và `proxy.ts` thêm `https://challenges.cloudflare.com` vào `script-src` và `frame-src` khi bật; `lib/sitemap.ts` thêm `/contact`.
- [x] **Step 3** – Logic: `lib/contact/` gồm kiểm tra hợp lệ (cùng quy tắc `ContactRequestValidator`: cắt trắng, đếm code point, ký tự điều khiển) và hàm gửi, đổi mọi phản hồi (202, 422, 429 kèm `Retry-After`, mã khác, mất mạng, quá 20 giây) thành một kết quả.
- [x] **Step 4** – Test Step 2 và 3: bốn tổ hợp cờ/khóa, so cả chuỗi CSP khi tắt, sitemap, giá trị biên, mọi nhánh phản hồi (NFR1.3, NFR3.1, NFR6.1).
- [x] **Step 5** – Giao diện: `components/contact/` gồm `ContactForm`, `TurnstileField`, `HoneypotField`, `CharacterCounter`, `ContactToast`; `data-testid` cho phần tương tác; ba ô chỉ đọc khi đang gửi; `method="post"`, nút Gửi vô hiệu tới khi sẵn sàng, `noscript`; tải Turnstile lần đầu khi giá trị một ô thay đổi hoặc khi bấm Gửi; khung widget cao tối thiểu 65px; làm mới khi hết hạn, sau mỗi lần gọi API và khi đổi sáng/tối (theo lớp trên `<html>`); không `console.*`.
- [x] **Step 6** – Trang `app/[locale]/contact/page.tsx` (404 khi tắt, metadata, ghi chú quyền riêng tư); nút "Liên hệ với tôi" ở trang CV; đổi nhãn tiếng Việt ở trang chủ; chuỗi vi/en; CSS.
- [x] **Step 7** – Test thành phần cho Step 5 và 6: từng nhánh kết quả, giữ nội dung, bấm đúp, thời điểm tải và vòng đời Turnstile với script giả, honeypot, trợ năng của lỗi (NFR3.2, NFR3.3, NFR4.2, NFR5.3).
- [x] **Step 8** – Cập nhật test cũ đang bật `FEATURE_CONTACT` để đặt thêm site key.
- [x] **Step 9** – Cấu hình: `deploy/docker-compose.yml` (web nhận `TURNSTILE_SITE_KEY`; thêm `/contact` và `/vi/contact` vào `LIGHTHOUSE_URLS`), `docker-compose.e2e.yml` (api: `Contact__Enabled`, `Contact__PermitLimit: '1000'`, `Contact__ExpectedHostname: ''`; web: `FEATURE_CONTACT`, khóa thử công khai), `.env.example`.
- [x] **Step 10** – E2E `tests/e2e/specs/u8-contact.spec.ts`: gửi thành công (chỉ một lần mỗi lượt chạy), lỗi trường, thông báo lỗi, cookie, localStorage, axe sáng/tối, vị trí nút Gửi (NFR1.1, NFR4.1, NFR5.4). Sửa `admin-u5-inbox.spec.ts` để không phụ thuộc tin mẫu nằm ở trang 1 sau khi có tin mới.
- [x] **Step 11** – Chạy E2E bằng `scripts/e2e.ps1` (lần đầu chạy cả spec hộp thư của u2) và tạo lại ảnh chuẩn của trang công khai bị đổi.
- [x] **Step 12** – Tài liệu `deploy/README.md` (biến mới, cách bật, kiểm nội dung trang `/privacy` trước khi bật), `source-manifest.json`, `code-summary.md`, `traceability.json`; chạy `pwsh -File scripts/verify.ps1` đến khi xanh.

Unit này không đổi dữ liệu và không đổi API, nên các tầng Data model, Repository, API của Testing Contract không áp dụng. Trong mỗi tầng: cài đặt trước, rồi viết và chạy test của tầng đó.

## Truy vết story tới bước

| Story | Bước |
|---|---|
| US1.1 | 2, 5, 6, 7, 10 |
| US1.2 | 3, 5, 7, 10 |
| US1.3 | 3, 5, 7, 10 |
| US1.4 | 3, 5, 7 |
| US2.2 | 5, 7, 10 |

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
