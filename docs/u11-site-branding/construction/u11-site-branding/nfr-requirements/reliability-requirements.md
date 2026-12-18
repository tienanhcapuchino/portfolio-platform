# Reliability Requirements – u11-site-branding

Đầu vào: `functional-design/functional-spec.md` và `rules.md`, `requirements.md` (NFR2, NFR22, NFR25), `components.md` (ADR-U11-004, ADR-U11-006), `nfr-requirements-questions.md` ([Q1], [Q2], [Q3]). Site chạy một môi trường production trên VPS dùng chung; không có SLA cam kết với bên ngoài, nên mục tiêu dưới đây là mục tiêu thiết kế, không phải cam kết.

| ID | Yêu cầu | Mục tiêu | Cách kiểm tra | Nguồn |
|---|---|---|---|---|
| NFR22.9 | Cài đặt không đọc được (API lỗi, chậm, 5xx, phản hồi không phải JSON) không làm lỗi Public site | Trang trả 200 với giao diện mặc định; không 5xx; không chặn dựng trang | Test với API giả lỗi, chậm và trả HTML | NFR22, BR27.2, BR27.3 |
| NFR22.10 | Kết quả mặc định do lỗi tạo ra không được lưu cache dưới thẻ `branding` | Lần đọc thành công kế tiếp thay được kết quả mặc định, không phải chờ hết hạn 5 phút | Test cache: lỗi rồi thành công | ADR-U11-004, BR27.2 |
| NFR22.11 | Trang đăng nhập Admin khi đọc công khai lỗi, quá hạn hoặc nhận HTML (ví dụ route Tunnel thiếu) | Dùng giao diện mặc định; đăng nhập không bị chặn hay chậm hơn | Test giao diện | [Q2], FR27.2 |
| NFR2.9 | Làm mới site thử tối đa 3 lần; thất bại thì không mất cài đặt đã lưu, ghi cảnh báo vào nhật ký và giao diện admin không hiện lỗi riêng | Lưu vẫn thành công khi site không trả lời | Test với site giả không trả lời | NFR2, BR21.6, NFR2.3 |
| NFR2.10 | Mất tín hiệu làm mới (API khởi động lại giữa lúc lưu và làm mới) chấp nhận được; Public site tự đúng lại trong tối đa 5 phút nhờ NFR2.8; không có hàng đợi bền | Bản cũ không tồn tại quá 5 phút | Test cấu hình thời gian sống | NFR2.4, U6-ADR-002 |
| NFR25.1 | Migration của U11 chỉ cộng thêm và có thể rollback: bảng `SiteSettings` mới; nới ràng buộc kiểm tra loại và vai trò của chỗ dùng ảnh nếu có | Image bản trước chạy đúng trên schema mới (bỏ qua bảng và giá trị mới) | Test migration với image bản trước | NFR25, team.md |
| NFR25.2 | Rollback an toàn: bản trước không biết `SiteSettings` nên giao diện về mặc định; ảnh đã đăng ký là đang dùng vẫn không xóa được vì ràng buộc ở cơ sở dữ liệu giữ nguyên | Sau rollback site hiện giao diện trước U11; ảnh đang dùng vẫn được bảo vệ | Test hiển thị và kiểm tra ràng buộc | NFR25, BR22.5 |
| NFR25.3 | Client TypeScript sinh lại từ OpenAPI không có khác biệt ngoài ý muốn | `git diff` sạch sau sinh lại | Bước hợp đồng của `verify.ps1` | NFR25 |
| NFR22.12 | Lưu cài đặt và đăng ký ảnh trong cùng một giao dịch; thứ tự khóa nhất quán với Media | Không bế tắc; không dòng đăng ký mồ côi hay thiếu | Test song song với thao tác Media | BR22.5, ADR-U11-006 |
| NFR22.13 | Triển khai: web phát hành thẻ `branding` trong `STATIC_TAGS` cùng lần deploy với API; route 4 của Tunnel mở rộng trước hoặc cùng lúc | Kiểm tra bước xác nhận route khi deploy; kiểm thử hợp đồng so khớp tập thẻ hai phía | Danh sách kiểm tra deploy (Operation) | C8b, external-dependency-map |

Ghi chú về ID: các ID NFR2.x, NFR5.x và NFR8 ở các tệp của stage này (NFR2.7 đến NFR2.12, NFR5.3, NFR5.4) là ID mới của U11, nối tiếp phần của U6 dưới cùng tiền tố; chúng thuộc các NFR kế thừa (NFR2, NFR5, NFR8) không nằm trong `upstream_ids` của Unit này nên không có dòng truy vết riêng.

## Sao lưu và khôi phục

U11 không thêm kho dữ liệu mới: cài đặt nằm trong PostgreSQL đã có sao lưu của hạ tầng hiện tại, ảnh nằm trong RustFS; không có yêu cầu sao lưu riêng.

## Sources

- `inception/requirements-analysis/requirements.md` (NFR2, NFR22, NFR25)
- `inception/domain-design/decisions.md` (ADR-U11-004, ADR-U11-006); `contract-design/contract-summary.md` (C8b)
- `functional-design/rules.md` (BR21.6, BR22.5, BR27.2, BR27.3)
- `nfr-requirements-questions.md` ([Q1], [Q2], [Q3])

## Assumptions & Open Questions

None.
