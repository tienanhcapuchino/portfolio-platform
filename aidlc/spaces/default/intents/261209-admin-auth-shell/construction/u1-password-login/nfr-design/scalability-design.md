# Scalability Design – u1-password-login

Đầu vào: `scalability-requirements.md`, `functional-spec.md`, `entities.md`.

## Mô hình

Một API container, một PostgreSQL, một chủ site: không cần mở rộng ngang. API không giữ trạng thái trong bộ nhớ (phiên nằm trong PostgreSQL), nên nếu sau này có nhiều replica thì không cần đổi thiết kế.

| Vấn đề | Thiết kế | Yêu cầu |
|---|---|---|
| Tải thiết kế | Vài chục request đăng nhập mỗi ngày, vài phiên; không cache, không hàng đợi, không replica | NFR9.3 |
| Bảng phiên không tăng vô hạn | Mỗi lần tạo phiên xóa tối đa 100 phiên hết hạn, idle quá 8 giờ hoặc đã hủy, bằng một lệnh DELETE riêng có giới hạn (theo chỉ mục `expiresAt` và `revokedAt`); số hàng ổn định ở vài hàng | NFR9.4 |
| CPU của băm | PBKDF2 chạy trên luồng của request; hai đăng nhập đồng thời vẫn trong p95 nhờ nhiều lõi của VPS; request không băm (session, logout) không phải chờ băm | NFR9.5 |
| Không thêm dịch vụ | Dùng lại ảnh `api`, `admin` và PostgreSQL; không port mới | NFR9.6 |

## Ngưỡng cần xem lại

- Nếu có nhiều hơn một người dùng, thiết kế một tài khoản duy nhất phải được xem lại (thuộc phạm vi khác).
- Nếu số phiên vượt vài trăm hàng, thêm chỉ mục và dọn theo lịch; chưa cần ở U1.

Không có tự mở rộng, cân bằng tải hay phân vùng dữ liệu.

## Bảng theo dõi

| Yêu cầu | Giải pháp thiết kế |
|---|---|
| NFR9.3 | Không mở rộng, một tài khoản và vài phiên |
| NFR9.4 | Dọn có giới hạn khi tạo phiên |
| NFR9.5 | Băm trong luồng request, request khác không bị chặn |
| NFR9.6 | Dùng lại hạ tầng, không dịch vụ mới |

## Assumptions & Open Questions

### Assumptions

- VPS có nhiều hơn một lõi CPU. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/nfr-requirements/scalability-requirements.md`
- `construction/u1-password-login/functional-design/functional-spec.md`
- `construction/u1-password-login/functional-design/entities.md`
