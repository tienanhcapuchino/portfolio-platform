# Reliability Design – u1-password-login

Đầu vào: `reliability-requirements.md`, `functional-spec.md`, `rules.md`, `team.md` (Deployment).

## Mẫu chịu lỗi

| Mẫu | Thiết kế | Yêu cầu |
|---|---|---|
| Migration tương thích ngược | Chỉ thêm hai bảng (`AdminAccount`, `AdminSession`); image của SHA trước không đọc chúng nên chạy được trên schema mới; rollback chỉ cần deploy lại SHA cũ (bảng thừa vô hại). Migration chạy bằng migrator trước khi API mới khởi động | NFR8.1 |
| Phiên bền | Phiên nằm trong PostgreSQL, không trong bộ nhớ; khởi động lại API, deploy hay rollback không làm mất phiên hợp lệ | NFR8.2 |
| Sức khỏe | Dùng `/health/ready` của API đã có (kiểm kết nối CSDL); smoke test của `deploy.yml` giữ nguyên; không SLO riêng cho đăng nhập | NFR8.3 |
| Dọn phiên không chí mạng | Lệnh DELETE sau khi phiên mới đã lưu, bọc try/catch; lỗi chỉ ghi cảnh báo (loại lỗi, không dữ liệu) và đăng nhập vẫn thành công | NFR8.4 |
| Seed nguyên tử | Đổi hash và hủy phiên trong một giao dịch; lỗi thì hoàn tác cả hai. Hai seed song song: khóa duy nhất cố định, bên thua đọc lại và xử lý theo BR1.2 hoặc BR1.4. Lỗi hạ tầng thoát mã 1 và không in bí mật | NFR8.5 |
| Lỗi hạ tầng khi đăng nhập | CSDL không kết nối hoặc lỗi truy vấn: bộ xử lý lỗi chuẩn trả `500` ProblemDetails không có chi tiết; không tạo phiên khi INSERT thất bại; L1 hiện lỗi chung và nút Thử lại (BR5.2) | NFR8.6 |
| Không phụ thuộc đĩa | Container API `read_only` chạy được: không ghi tệp, chỉ `/tmp` (đã có) | NFR3.2 |

## Không dùng

Circuit breaker, retry tự động và failover: một API, một CSDL, và thử lại đăng nhập tự động còn tính thêm lần sai ở U3. Việc sao lưu cơ sở dữ liệu thuộc quy trình sao lưu đã có của PostgreSQL trên VPS, không đổi ở U1.

## Bảng theo dõi

| Yêu cầu | Giải pháp thiết kế |
|---|---|
| NFR8.1 | Migration chỉ thêm bảng, rollback bằng SHA cũ |
| NFR8.2 | Phiên trong PostgreSQL |
| NFR8.3 | `/health/ready` và smoke test hiện có |
| NFR8.4 | Dọn phiên bọc try/catch sau khi lưu phiên mới |
| NFR8.5 | Giao dịch, khóa duy nhất cố định, mã thoát 1 |
| NFR8.6 | Lỗi 500 chuẩn, không tạo phiên, L1 Thử lại |
| NFR3.2 | Không ghi tệp |

## Assumptions & Open Questions

### Assumptions

- Sao lưu PostgreSQL đã có sẵn trên VPS và bao cả hai bảng mới. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/nfr-requirements/reliability-requirements.md`
- `construction/u1-password-login/functional-design/functional-spec.md`
- `construction/u1-password-login/functional-design/rules.md`
- `aidlc/spaces/default/memory/team.md` (Deployment)
