# Reliability Requirements – u3-lockout-limits

Đầu vào: `functional-spec.md` và `rules.md` (U3), `requirements.md` (NFR8), `contract-summary.md`.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR8.14 | Migration của U3 chỉ thêm: hai cột `failed_attempts` (`NOT NULL DEFAULT 0` ở mức SQL) và `locked_until` (rỗng được) cho `admin_account`, và bảng `security_events`; `Down` chạy được; image của SHA trước (U2) vẫn chạy đúng trên schema mới (bỏ qua các cột thêm). | Test migration lên và xuống; test chèn và cập nhật `admin_account` bằng câu lệnh kiểu U2 (không nêu hai cột mới) trên schema mới |
| NFR8.15 | Khóa là fail-closed: lỗi đọc hoặc ghi trạng thái khóa trả 500, không bao giờ cho đăng nhập đi tiếp khi không chắc tài khoản có khóa (BR23.4). | Test tích hợp với CSDL lỗi |
| NFR8.16 | Giao dịch khóa (đặt `locked_until`, xóa vé, ghi SecurityEvent) là một giao dịch: hoặc đủ ba việc, hoặc không việc nào (BR23.3, BR23.4). | Test tích hợp ép lỗi giữa chừng |
| NFR8.17 | Deadlock giữa giao dịch khóa và giao dịch tạo phiên không xảy ra nhờ thứ tự khóa hàng cố định; nếu CSDL vẫn báo deadlock thì thử lại giao dịch đúng một lần rồi trả 500 (BR21.8). | Test song song lặp; test ép deadlock |
| NFR8.18 | Lần sai ghi trong giao dịch riêng, không dùng token hủy của request và commit trước khi phản hồi (BR21.5). | Test hủy request giữa chừng |
| NFR8.19 | Khóa tự hết bằng so sánh thời gian ở lần thử kế tiếp, không cần tác vụ nền; mọi so sánh `locked_until` dùng thời điểm từ `TimeProvider` truyền vào câu lệnh làm tham số, không dùng `now()` của PostgreSQL (để test đồng hồ giả điều khiển được); khởi động lại API giữa lúc khóa không làm mất khóa (nằm ở CSDL) nhưng đặt lại bộ đếm giới hạn tần suất (BR20.6, BR22.2). | Test với đồng hồ giả; test khởi động lại |
| NFR8.20 | Rollback an toàn: sau khi bật U3, quay về image U2 vẫn chạy được nhưng không còn thực thi khóa tài khoản và giới hạn tần suất (cột `locked_until` còn trong bảng nhưng bị bỏ qua); `deploy/README.md` (cập nhật ở Code Generation) ghi rõ không rollback về U2 khi đang chịu tấn công. | Review `deploy/README.md` |

## Assumptions & Open Questions

### Assumptions

- Thử lại deadlock một lần là đủ vì giao dịch ngắn và số request đồng thời nhỏ. [assumption]
- Test dùng `TimeProvider` giả đã có trong dự án để kiểm khóa hết hạn mà không chờ 60 phút. [assumption]

### Open questions

None.

## Sources

- `construction/u3-lockout-limits/functional-design/rules.md`
- `construction/u2-two-factor/nfr-requirements/reliability-requirements.md`
- `inception/requirements-analysis/requirements.md`
