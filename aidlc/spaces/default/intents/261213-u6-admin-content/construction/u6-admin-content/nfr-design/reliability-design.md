# Reliability Design – u6-admin-content

Đầu vào: `nfr-requirements/reliability-requirements.md`, `functional-design/rules.md` (BR2.7, BR2.8, BR10.1, BR12.2, BR14.6), `components.md` (U6-ADR-004), `nfr-requirements-questions.md` ([Q5]); mã hiện có `HttpRevalidationNotifier` (3 lần thử, chờ 200 và 500 ms).

| ID | Giải pháp | Đáp ứng | Lý do |
|---|---|---|---|
| D-R1 | Migration tách bước, chỉ cộng thêm: (1) thêm cột `vi_visible`, `en_visible`, `vi_first_published_at`, `en_first_published_at` cho dự án và trang chính sách, (2) thêm cột `role` có giá trị mặc định `cover`, mở rộng ràng buộc loại sang `sitepage`, `profile`; thay chỉ mục duy nhất từng phần cũ (một dòng cho mỗi Dự án) bằng chỉ mục duy nhất từng phần chỉ cho `role = 'cover'`; thay một chỉ mục không xóa dữ liệu, và bản trước chỉ ghi dòng cover nên vẫn thỏa chỉ mục mới; việc đưa lại chỉ mục cũ khi rollback migration chỉ chạy được nếu chưa có dòng body của Dự án, nên rollback migration (khác với rollback image) cần xóa dòng body trước và được ghi trong runbook, (3) lấp dữ liệu theo BR14.6 trong cùng migration, (4) không xóa cột cũ | NFR12.1 | Rollback chạy được |
| D-R2 | Ghi kép trong cùng giao dịch: mỗi lần xuất bản hoặc gỡ ghi cả trạng thái theo ngôn ngữ và trạng thái chung cũ (`Status` Published khi có ngôn ngữ Published; `PublishedAt` là thời điểm sớm nhất); mọi truy vấn công khai đọc trạng thái theo ngôn ngữ | NFR12.2 | Image bản trước vẫn hiển thị đúng |
| D-R3 | Quay lại rồi triển khai lại U6: bản trước chỉ ghi trạng thái chung cũ nên cột theo ngôn ngữ có thể lệch; mỗi lần khởi động U6 chạy một bước đồng bộ một chiều cho các mục có trạng thái chung khác với suy ra từ cột theo ngôn ngữ (đặt lại các cột theo ngôn ngữ từ trạng thái chung và dữ liệu có đủ tiêu đề, nội dung), ghi một cảnh báo kèm số mục đã sửa, rồi D-R4 chạy lại. Rủi ro rollback được ghi rõ vào runbook: ở bản trước, trạng thái chung chỉ có một giá trị nên ngôn ngữ nháp của mục đã xuất bản một ngôn ngữ có thể hiện ra; chủ dự án quyết định rollback có chấp nhận hay không; kiểm tra thủ công ngay sau rollback | NFR12.3 | Minh bạch về rủi ro |
| D-R4 | Kiểm tra trước và sau migration: một truy vấn liệt kê tập (nội dung, ngôn ngữ) đang hiện qua đường cũ và đường mới, so khớp 100%; sai khác thì dừng triển khai | NFR12.4 | Chặn lỗi chuyển dữ liệu |
| D-R5 | Sinh lại client TypeScript từ OpenAPI trong `verify.ps1` rồi `git diff --exit-code`; thay đổi hợp đồng có chủ đích được commit cùng | NFR12.5 | Chống lệch hợp đồng |
| D-R6 | Thứ tự khóa thống nhất: luôn khóa dòng nội dung trước (cập nhật có điều kiện theo version), rồi mới ghi chỗ dùng ảnh; đường ảnh bìa của U5 sửa cho cùng thứ tự và chỉ động dòng role cover; mọi thứ trong một giao dịch của một `DbContext` | NFR18.1 | Không bế tắc, không lệch |
| D-R7 | Thử lại làm mới: giữ 3 lần (200 ms, 500 ms) của `HttpRevalidationNotifier`; thất bại cuối thì ghi cảnh báo kèm loại nội dung và slug, không ném lỗi; tín hiệu gửi sau commit nên lỗi không hoàn tác lưu | NFR2.3 | Theo đúng cơ chế hiện có |
| D-R8 | Mất tín hiệu: chấp nhận; lưới an toàn 60 giây của web làm trang tự đúng lại; không có hàng đợi bền (ADR-004 giữ) | NFR2.4 | Theo [Q5] |
| D-R9 | Dữ liệu cũ vượt giới hạn mới hoặc thiếu ngôn ngữ vẫn đọc và hiển thị bình thường; kiểm tra độ dài và điều kiện bắt buộc chỉ chạy ở đường ghi; mục Published thiếu tóm tắt cần bổ sung tóm tắt hoặc gỡ xuất bản trước khi lưu (BR2.7) và giao diện nói rõ điều này | NFR12.6 | Không làm hỏng trang cũ |
| D-R10 | Mất phiên khi soạn: lưu trả 401 thì giao diện ghi bản giữ vào trình duyệt trước khi chuyển tới đăng nhập; bản giữ hết hạn sau 7 ngày | NFR19.2 | Không mất chữ |

## Sao lưu

Không thêm kho dữ liệu; sao lưu PostgreSQL và RustFS hiện có bao phủ U6.

## Sources

- `nfr-requirements/reliability-requirements.md`
- `functional-design/rules.md` (BR2.7, BR2.8, BR10.1, BR12.2, BR14.6)
- `inception/domain-design/components.md` (U6-ADR-004)
- Mã hiện có: `src/Portfolio.Infrastructure/Revalidation/HttpRevalidationNotifier.cs`

## Assumptions & Open Questions

None.
