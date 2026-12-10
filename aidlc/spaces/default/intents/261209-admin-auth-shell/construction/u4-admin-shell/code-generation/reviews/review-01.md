## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-10T15:20:55Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/code-generation/code-generation-plan.md > Step 26 (đã đánh dấu `[x]`) | Step 26 nói `tests/e2e/support/` thêm trợ giúp vượt widget bằng khóa test và các spec `admin-u1-password-login`, `admin-u2-*`, `admin-u3-*` được cập nhật theo token Turnstile. Thực tế `git status` và `source-manifest.json` chỉ có bốn spec mới `admin-u4-*`; `support/admin-lockout.ts`, `support/admin-two-factor.ts` và `admin-u1-password-login.spec.ts` vẫn bấm `login-submit` như cũ. Overlay E2E đặt `TURNSTILE_SITE_KEY` nên widget luôn hiện và nút đăng nhập bị khóa tới khi có token, và token chỉ dùng được một lần (sau mỗi lần đăng nhập sai widget được đặt lại, ví dụ 5 lần sai của luồng khóa tài khoản). Các spec cũ chỉ chạy được nhờ Playwright tự chờ nút bật lại, điều đó chưa được ghi nhận hay kiểm chứng ở đâu; `code-summary.md` cũng không nói spec cũ chưa sửa. E2E đăng nhập là bắt buộc theo Testing Posture, và Playwright sẽ chỉ chạy ở Build and Test. | Hoặc thêm trợ giúp chờ token (một hàm trong `support/` mà các spec và `admin-lockout.ts`/`admin-two-factor.ts` dùng sau khi điền form và sau mỗi lần sai), hoặc sửa Step 26 và `code-summary.md` để nói rõ spec cũ dựa vào việc tự chờ của Playwright, kèm timeout đủ cho widget được giải lại sau mỗi lần sai. Ghi nó là rủi ro cần chú ý khi chạy E2E ở Build and Test. | New |
| R-02 | Minor | scripts/tests/deployment-pipeline.tests.ps1 > các case preflight Turnstile (`if ($canMode) { ... }`, dòng 581 trở đi) và `deploy/remote/release.sh` > `check_turnstile_keys` | Các case kiểm `check_turnstile_keys` (thiếu khóa bí mật, thiếu khóa site, `TURNSTILE_ENABLED=false`, ký tự lạ, rollback về SHA trước U4 không bị chặn) bị bỏ qua trên máy Windows vì cần file mode 600. Lần chạy `deployment-pipeline.tests.ps1` của tôi báo `37 run, 0 failed` nhưng không có lần chạy nào của nhánh bash này; `code-summary.md` có nói điều này. Nhánh rollback là điều kiện chính của hạn chế "không chặn rollback" nên đáng có một lần chạy thật. | Chạy các case này trên Linux (WSL hoặc `test.yml` trước khi merge PR) và ghi kết quả vào `unit-test-instructions.md` hoặc Build and Test. | New |
| R-03 | Minor | deploy/remote/release.sh > `check_turnstile_keys` (so sánh `ADMIN_AUTH_ENABLED` với `'true'`) | Giá trị `True` hoặc `TRUE` trong `.env` làm .NET bật đăng nhập admin (parse bool không phân biệt hoa thường) nhưng preflight bỏ qua kiểm khóa Turnstile; lỗi chỉ lộ ở bước `up` sau khi `migrate` đã chạy. API vẫn từ chối khởi động nên là fail-safe, không phải lỗ hổng. | So sánh không phân biệt hoa thường (`${value,,}`), đồng bộ với `warn_missing_admin_key`. | New |
| R-04 | Minor | scripts/tests/u3-public-site.tests.ps1 (không có trong plan) | Plan không liệt kê tệp này nhưng nó phải đổi vì Step 23 đổi URL Lighthouse sang `http://web:3000/...` và thêm `http://admin:8080/login`. Thay đổi hợp lý, chỉ đổi biểu thức URL và thêm một Assert; không hạ ngưỡng nào. `code-summary.md` đã ghi rõ. | Thêm tệp vào danh sách của Step 23 trong plan cho khớp với thực tế (không cần sửa code). | New |
| R-05 | Minor | deploy/.env.example, deploy/remote/release.sh > `TURNSTILE_EXPECTED_HOSTNAME` | Khi không đặt `TURNSTILE_EXPECTED_HOSTNAME` thì bước kiểm hostname bị bỏ qua (đúng theo thiết kế: tùy chọn) và preflight không cảnh báo. Với khóa bí mật thật, token từ widget của cùng site key đặt ở hostname khác vẫn được nhận. | Thêm cảnh báo (không chặn) trong preflight hoặc nhấn mạnh trong `deploy/README.md` mục 1.10 rằng nên đặt biến này ở production. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| dotnet test Portfolio.UnitTests --filter Portfolio.UnitTests.Admin | PASS: Passed 187, Failed 0 | Gồm 18 test của `TurnstileVerifier` (giới hạn 20 đồng thời, trả chỗ khi lỗi, timeout, hostname, khóa test, log không chứa token/khóa/địa chỉ) và test `TurnstileSettings`; có assert hành vi thật. |
| dotnet test Portfolio.IntegrationTests --filter Portfolio.IntegrationTests.Admin | PASS: Passed 160, Failed 0 (1 m 28 s) | Gồm 403 `turnstile_failed` không cộng bộ đếm, thứ tự sau 400/422 và trước 423/băm, token 2048 và 2049 ký tự, thân 16 KB đúng mức và 16 KB cộng 1 byte (413), endpoint khác giữ 4 KB, Production không khởi động khi thiếu khóa. |
| pnpm vitest (auth, shell, theme, components, lib, i18n, u1) | PASS: 19 files, 200 tests | Gồm recheck (không timer, chặn chồng, bỏ câu trả lời trễ sau logout), theme, toast, ngăn kéo, i18n VI/EN. |
| pwsh scripts/tests/u1-repo-rules.tests.ps1 | PASS: 51 run, 0 failed (và node test 0 fail) | Quy tắc Compose, ngoại lệ khóa test và luật `lighthouse` mới được kiểm. |
| pwsh scripts/tests/deployment-pipeline.tests.ps1 | PASS: 37 run, 0 failed | Nhánh preflight Turnstile của `release.sh` bị bỏ qua trên Windows (xem Minor ở trên). |
| pwsh -File scripts/verify.ps1 | KHÔNG CHẠY theo yêu cầu của điều phối viên (đang chạy song song) | Sàn 80% và 90% cho module đăng nhập chưa được tôi xác nhận bằng lần chạy; không hạ ngưỡng nào trong diff (`vitest.config`, `coverage.ps1` không đổi). Playwright E2E cũng chưa chạy (đúng kế hoạch, ở Build and Test). |

### Summary

Không thấy lỗi nghiêm trọng về kiến trúc hay bảo mật: kiểm Turnstile đúng thứ tự (sau 400/422, trước 423 và băm), fail-closed không cộng bộ đếm, semaphore được trả đúng trong `finally`, token/khóa không vào log, CSP đúng thiết kế (không `unsafe-inline` cho script, không `connect-src`), `release.sh` không chặn rollback về SHA trước U4, và hành vi SPA (BR26-BR31) khớp với test. Điểm đáng xem xét trước khi duyệt là Step 26 đánh dấu xong nhưng các spec/trợ giúp E2E cũ chưa được cập nhật theo token Turnstile (một Major, dưới ngưỡng chặn), cùng vài điểm Minor.
