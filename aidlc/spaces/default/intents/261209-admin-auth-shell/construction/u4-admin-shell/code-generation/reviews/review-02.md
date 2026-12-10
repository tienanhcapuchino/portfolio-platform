## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-10T16:05:58Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/code-generation/code-generation-plan.md > Step 26 (đã đánh dấu `[x]`) | Step 26 nói `tests/e2e/support/` thêm trợ giúp vượt widget bằng khóa test và các spec `admin-u1-password-login`, `admin-u2-*`, `admin-u3-*` được cập nhật theo token Turnstile. Thực tế `git status` và `source-manifest.json` chỉ có bốn spec mới `admin-u4-*`; `support/admin-lockout.ts`, `support/admin-two-factor.ts` và `admin-u1-password-login.spec.ts` vẫn bấm `login-submit` như cũ. Overlay E2E đặt `TURNSTILE_SITE_KEY` nên widget luôn hiện và nút đăng nhập bị khóa tới khi có token, và token chỉ dùng được một lần (sau mỗi lần đăng nhập sai widget được đặt lại, ví dụ 5 lần sai của luồng khóa tài khoản). Các spec cũ chỉ chạy được nhờ Playwright tự chờ nút bật lại, điều đó chưa được ghi nhận hay kiểm chứng ở đâu; `code-summary.md` cũng không nói spec cũ chưa sửa. E2E đăng nhập là bắt buộc theo Testing Posture, và Playwright sẽ chỉ chạy ở Build and Test. | Hoặc thêm trợ giúp chờ token (một hàm trong `support/` mà các spec và `admin-lockout.ts`/`admin-two-factor.ts` dùng sau khi điền form và sau mỗi lần sai), hoặc sửa Step 26 và `code-summary.md` để nói rõ spec cũ dựa vào việc tự chờ của Playwright, kèm timeout đủ cho widget được giải lại sau mỗi lần sai. Ghi nó là rủi ro cần chú ý khi chạy E2E ở Build and Test. | Resolved (reviewer) |
| R-02 | Minor | scripts/tests/deployment-pipeline.tests.ps1 > các case preflight Turnstile (`if ($canMode) { ... }`, dòng 581 trở đi) và `deploy/remote/release.sh` > `check_turnstile_keys` | Các case kiểm `check_turnstile_keys` (thiếu khóa bí mật, thiếu khóa site, `TURNSTILE_ENABLED=false`, ký tự lạ, rollback về SHA trước U4 không bị chặn) bị bỏ qua trên máy Windows vì cần file mode 600. Lần chạy `deployment-pipeline.tests.ps1` của tôi báo `37 run, 0 failed` nhưng không có lần chạy nào của nhánh bash này; `code-summary.md` có nói điều này. Nhánh rollback là điều kiện chính của hạn chế "không chặn rollback" nên đáng có một lần chạy thật. | Chạy các case này trên Linux (WSL hoặc `test.yml` trước khi merge PR) và ghi kết quả vào `unit-test-instructions.md` hoặc Build and Test. | Resolved (reviewer) |
| R-03 | Minor | deploy/remote/release.sh > `check_turnstile_keys` (so sánh `ADMIN_AUTH_ENABLED` với `'true'`) | Giá trị `True` hoặc `TRUE` trong `.env` làm .NET bật đăng nhập admin (parse bool không phân biệt hoa thường) nhưng preflight bỏ qua kiểm khóa Turnstile; lỗi chỉ lộ ở bước `up` sau khi `migrate` đã chạy. API vẫn từ chối khởi động nên là fail-safe, không phải lỗ hổng. | So sánh không phân biệt hoa thường (`${value,,}`), đồng bộ với `warn_missing_admin_key`. | Resolved (reviewer) |
| R-04 | Minor | scripts/tests/u3-public-site.tests.ps1 (không có trong plan) | Plan không liệt kê tệp này nhưng nó phải đổi vì Step 23 đổi URL Lighthouse sang `http://web:3000/...` và thêm `http://admin:8080/login`. Thay đổi hợp lý, chỉ đổi biểu thức URL và thêm một Assert; không hạ ngưỡng nào. `code-summary.md` đã ghi rõ. | Thêm tệp vào danh sách của Step 23 trong plan cho khớp với thực tế (không cần sửa code). | Resolved (reviewer) |
| R-05 | Minor | deploy/.env.example, deploy/remote/release.sh > `TURNSTILE_EXPECTED_HOSTNAME` | Khi không đặt `TURNSTILE_EXPECTED_HOSTNAME` thì bước kiểm hostname bị bỏ qua (đúng theo thiết kế: tùy chọn) và preflight không cảnh báo. Với khóa bí mật thật, token từ widget của cùng site key đặt ở hostname khác vẫn được nhận. | Thêm cảnh báo (không chặn) trong preflight hoặc nhấn mạnh trong `deploy/README.md` mục 1.10 rằng nên đặt biến này ở production. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261209-admin-auth-shell/construction/u4-admin-shell/code-generation/unit-test-instructions.md > mục "Test script PowerShell" | Mục này liệt kê preflight `release.sh` trong `deployment-pipeline.tests.ps1` nhưng không nói các ca cần file mode 600 (gồm ca Turnstile và `gen-admin-key`) bị bỏ qua trên Windows và chỉ chạy được trên Linux; người chạy lại trên Windows thấy "0 failed" có thể tưởng nhánh bash đã được phủ. | Thêm một câu vào mục này rằng các ca đó chỉ chạy trên Linux/WSL hoặc `test.yml`, và Build and Test phải xác nhận chúng chạy (không còn dòng `[note] file modes are not enforced`). | New |

> R-01 Reviewer note: Đã có `tests/e2e/support/turnstile.ts` với `submitLogin` (chờ nút `login-submit` enabled tối đa 60 giây rồi mới bấm), dùng ở `admin-u1-password-login.spec.ts` (hàm `signIn`, gồm cả ca sai mật khẩu hai lần liên tiếp và ca trường rỗng), `support/admin-two-factor.ts` và `support/admin-lockout.ts`. Quét `tests/e2e`: không còn spec admin cũ nào bấm `login-submit` trực tiếp (chỉ `admin-u4-turnstile.spec.ts`, đã tự chờ enabled). Các spec u2/u3 đi qua hai helper trên nên được phủ. `pnpm --filter ./tests/e2e lint` và `typecheck` sạch. Step 26 và `code-summary.md` nay khớp thực tế.

> R-02 Reviewer note: Không thể chạy nhánh bash trên Windows (ca bị `$canMode` bỏ qua), nhưng ghi nhận trung thực: `code-summary.md` ghi "Chưa chạy ... các test preflight cần file mode 600 (chỉ chạy trên Linux)" và `memory.md` ghi cùng ý. Tôi tự chạy thủ công hàm `check_turnstile_keys` bằng Git Bash trên file env giả: `True` với secret rỗng bị chặn, `TRUE` với khóa đủ qua kèm cảnh báo hostname, `false` qua, compose chỉ có dòng chú thích `# TURNSTILE_` (release trước U4) không bị chặn; `bash -n deploy/remote/release.sh` ổn. Còn lại là việc của `test.yml` trên Linux trước khi merge (xem phần tóm tắt); `unit-test-instructions.md` chưa nhắc điều này nhưng không chặn.

> R-03 Reviewer note: `release.sh` nay so sánh `${auth,,}` với `true`; đã kiểm bằng chạy thật `True` và `TRUE` đều vào nhánh kiểm khóa.

> R-04 Reviewer note: Plan Step 23 nay liệt kê `scripts/tests/u3-public-site.tests.ps1` và lý do; `source-manifest.json` có file này.

> R-05 Reviewer note: `check_turnstile_keys` in cảnh báo không chặn `TURNSTILE_EXPECTED_HOSTNAME is empty` ra stderr (xác nhận bằng chạy thật); không còn bỏ qua im lặng.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| dotnet test UnitTests (filter Admin) | PASS: 187 passed, 0 failed | Backend đơn vị của phần Admin xanh. |
| dotnet test IntegrationTests (filter Admin) | PASS: 160 passed, 0 failed (1 m 9 s, có Docker) | Tích hợp `login` với Turnstile, giới hạn thân, khởi động Production xanh. |
| vitest admin (auth, shell, theme, components, lib, i18n, u1) | PASS: 19 files, 200 tests | UI xanh. |
| scripts/tests/u1-repo-rules.tests.ps1 | PASS: 51 run, 0 failed | Quy tắc Compose/repo xanh. |
| scripts/tests/deployment-pipeline.tests.ps1 | PASS: 37 run, 0 failed (các ca cần mode 600 bị bỏ qua trên Windows) | Xanh trong phạm vi chạy được trên Windows; nhánh bash chưa được chạy bằng bộ test. |
| pnpm --filter ./tests/e2e lint và typecheck | PASS, không cảnh báo | Import, thứ tự và kiểu của `turnstile.ts` và ba nơi dùng nó ổn. |
| bash -n deploy/remote/release.sh và chạy thủ công `check_turnstile_keys` | PASS | Quoting đúng; hành vi hoa/thường, release cũ, cảnh báo hostname đúng như mô tả. |
| scripts/verify.ps1 | PASS: "verify passed", trạng thái `git status` trước và sau giống hệt | Lệnh xác minh Construction xanh và không để lại thay đổi nguồn. |

### Summary

Cả năm phát hiện trước đã được xử lý: helper `submitLogin` phủ mọi đường đăng nhập của E2E admin cũ, `release.sh` so sánh cờ không phân biệt hoa/thường và cảnh báo khi thiếu hostname, kế hoạch và manifest đã khớp. Chỉ còn một điểm Minor: ghi rõ trong `unit-test-instructions.md` rằng nhánh preflight bash phải được xác nhận trên Linux (`test.yml`) ở Build and Test; Playwright E2E chưa chạy là đúng kế hoạch.
