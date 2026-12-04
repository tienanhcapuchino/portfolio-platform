# Reliability Design – u1-skeleton

Đầu vào: `reliability-requirements.md`, `performance-requirements.md`, `scalability-requirements.md`, `security-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md` và [Q3] trong `nfr-design-questions.md`.

## Thời gian chờ (NFR3.6)

| Lời gọi | Giới hạn |
|---|---|
| web → api (readiness) | 2 giây |
| Toàn bộ một lần kiểm tra readiness | 1,5 giây |
| api → database: mở kết nối | 3 giây |
| api → database: lệnh | 10 giây |
| Gửi log tới Seq | 5 giây, bất đồng bộ |

## Thử lại, không circuit breaker [Q3]

- Chỉ thử lại lệnh đọc khi lỗi kết nối tạm thời: tối đa 2 lần, giãn khoảng 100 ms rồi 300 ms, có jitter.
- Hết giờ chờ lấy kết nối từ pool và hết giờ mở kết nối **không** được thử lại, nên request đọc không chờ quá 3 giây để có kết nối (NFR9.5). Không bắt đầu lần thử mới khi đã quá 3 giây kể từ lần đầu.
- Chính sách thử lại đặt ở đường truy vấn chỉ đọc của tầng Infrastructure; không bật thử lại toàn cục, nên lệnh ghi, migrator và kiểm tra readiness không bị ảnh hưởng.
- Lệnh ghi và migration không tự thử lại. web không thử lại readiness trong cùng request.
- Không có circuit breaker: một instance, một database; thời gian chờ và trần pool đã giới hạn thiệt hại. Hệ quả chấp nhận: khi database treo, request đọc có thể chờ tới hết thời gian chờ trước khi lỗi.

## Health, khởi động và suy giảm

| NFR | Thiết kế |
|---|---|
| NFR3.1 | `/health` chỉ phản ánh tiến trình; `/health/ready` kiểm database, migration và thuộc tính vai trò; web `/api/health`, admin `/healthz`, seq healthcheck |
| NFR3.2 | Service chạy lâu dài đặt chính sách khởi động lại trừ khi bị dừng tay; migrator không khởi động lại tự động |
| NFR3.3 | web coi mọi lỗi, quá giờ hay mã khác 200 là "unavailable" và vẫn trả 200 |
| NFR3.4 | Sink log bất đồng bộ, hàng đợi có trần, đầy thì bỏ bản ghi gửi Seq; console vẫn đủ |
| NFR3.5 | Không giữ kết nối hỏng; lần kiểm tra readiness sau khi hết cache dùng kết nối mới |
| NFR12.1 | Readiness chỉ đòi các migration mà bản build biết; migration lạ bị bỏ qua. Thay đổi phá vỡ schema phải chia hai lần phát hành (thêm trước, bỏ sau) |
| NFR12.2 | Compose cho api chờ migrator kết thúc thành công; migrator dùng bảng lịch sử migration nên chạy lại an toàn |

## Khôi phục

U1 không có dữ liệu nghiệp vụ. Rollback là deploy lại SHA trước; backup thuộc Operation.

## Assumptions & Open Questions

### Assumptions

- Số lần và khoảng thử lại, chính sách khởi động lại là đề xuất của bước này. [assumption]

### Open questions

None.
