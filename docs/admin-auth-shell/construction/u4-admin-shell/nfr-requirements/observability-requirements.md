# Observability Requirements – u4-admin-shell

Đầu vào: `functional-spec.md` và `rules.md` (U4), `requirements.md` (NFR2).

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR2.12 | Lỗi xác minh Turnstile ghi log có cấu trúc (Serilog/Seq) với loại lỗi và mã kết quả của Cloudflare, tách theo mức: cấu hình sai (`missing-input-secret`, `invalid-input-secret`) ở mức lỗi; `invalid-input-response` và `timeout-or-duplicate` ở mức thông tin; hết hạn gọi hoặc lỗi mạng ở mức cảnh báo. Không ghi token, khóa bí mật, IP hay email (BR32.3). | Test log với giá trị đánh dấu |
| NFR2.13 | Phản hồi `403 turnstile_failed` xuất hiện trong dòng tóm tắt request hiện có (`RequestSummaryMiddleware`) và U4 không thêm trường nào. | Test log |
| NFR2.14 | Khung admin không thêm theo dõi phía trình duyệt: không gửi sự kiện, không gọi dịch vụ phân tích, không ghi `console` chứa email hay mã; lỗi mạng của lần kiểm nền không ghi log ồn. | Test Vitest kiểm không có lời gọi ngoài ngoài API và Cloudflare |
| NFR2.15 | Chủ site biết Turnstile cấu hình sai nhờ dòng log mức lỗi (NFR2.12) và nhờ lỗi khởi động khi thiếu khóa ở production; cách tra ghi vào `deploy/README.md` ở Code Generation. U4 không thêm cảnh báo hay bảng điều khiển. | Review `deploy/README.md` |

## Assumptions & Open Questions

### Assumptions

- Không đặt ngưỡng cảnh báo cho số lần Turnstile từ chối: một người dùng và chủ site tự kiểm khi cần. [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/functional-design/rules.md` (BR32.3)
- `inception/requirements-analysis/requirements.md`
