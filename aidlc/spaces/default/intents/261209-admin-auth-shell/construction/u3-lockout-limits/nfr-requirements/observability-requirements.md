# Observability Requirements – u3-lockout-limits

Đầu vào: `functional-spec.md` và `rules.md` (U3), `requirements.md` (NFR2).

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR2.8 | Mỗi lần khóa ghi một dòng log có cấu trúc (Serilog/Seq) loại `account_locked` kèm id tài khoản và mã tương quan, cùng nội dung với SecurityEvent; không IP, email, số lần sai hay bí mật (BR23.2). | Test log với giá trị đánh dấu |
| NFR2.9 | Phản hồi 423 và 429 xuất hiện trong dòng tóm tắt request hiện có (`RequestSummaryMiddleware`: method, đường dẫn, mã trạng thái, thời gian) và U3 không thêm trường nào; không ghi IP đang bị giới hạn. | Test log |
| NFR2.10 | Seed và đặt lại 2FA ghi log cùng loại sự kiện (`admin_seeded`, `two_factor_reset`) và SecurityEvent; lệnh in dòng cố định, không email hay mật khẩu (BR25.1, BR25.2). | Test lệnh và log |
| NFR2.11 | Chủ site tra lần khóa bằng truy vấn Seq theo loại sự kiện hoặc bằng bảng `security_events`; U3 không thêm cảnh báo hay bảng điều khiển (một người dùng; hiển thị trong admin thuộc U4); cách tra ghi vào `deploy/README.md` ở Code Generation. | Review `deploy/README.md` |

## Assumptions & Open Questions

### Assumptions

- Không đặt ngưỡng cảnh báo cho số lần khóa: sự kiện hiếm và chủ site tự kiểm khi cần. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/functional-design/rules.md`
- `inception/requirements-analysis/requirements.md`
