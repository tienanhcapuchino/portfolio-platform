# Observability Design – u4-admin-shell

Đầu vào: `observability-requirements.md` (U4 NFR Requirements), `security-design.md` (cùng Unit), `RequestSummaryMiddleware`.

## 1. Log xác minh Turnstile (NFR2.12)

`TurnstileVerifier` ghi một dòng có cấu trúc mỗi lần không `Passed`, với hai thuộc tính: `kind` (`rejected` hoặc `unavailable`) và `result` (mã của Cloudflare như `invalid-input-response`, hoặc `timeout`, `network`, `capacity` khi không có mã). Mức: `missing-input-secret` và `invalid-input-secret` là `Error` (khóa cấu hình sai, chủ site cần sửa); `invalid-input-response` và `timeout-or-duplicate` là `Information`; `timeout`, `network`, `capacity` là `Warning`. Không có token, khóa bí mật, IP hay email trong dòng; test dùng giá trị đánh dấu để khẳng định không rò.

## 2. Tóm tắt request (NFR2.13)

`403 turnstile_failed` đi qua dòng tóm tắt hiện có (method, đường dẫn, mã, thời gian). `RequestEvent.Set(http, "login_turnstile_failed")` đặt loại sự kiện cho dòng đó, như các nhánh khác của `LoginAsync`; không thêm trường nào.

## 3. Phía trình duyệt (NFR2.14)

Admin không gửi sự kiện, không gọi dịch vụ phân tích, không ghi `console` có email, mã hay token. Chỉ có hai nơi gọi ra ngoài: API của chính nó và Cloudflare (`api.js` và iframe). Test Vitest kiểm không có `console.log` nào chứa giá trị đánh dấu. Lỗi mạng của lần kiểm nền không ghi log.

## 4. Cách chủ site phát hiện cấu hình sai (NFR2.15)

Dòng log mức `Error` ở mục 1 hiện trong Seq; thiếu khóa ở production làm API không khởi động nên `docker compose logs api` và smoke test cho thấy ngay. `deploy/README.md` (Code Generation) ghi cách tra: tìm `kind` và `result` trong Seq.

## Assumptions & Open Questions

### Assumptions

- Không đặt ngưỡng cảnh báo cho số lần Turnstile từ chối: một người dùng, chủ site tự kiểm khi cần. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/nfr-requirements/observability-requirements.md`
- `construction/u4-admin-shell/nfr-design/security-design.md`
