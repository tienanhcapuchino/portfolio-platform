# Reliability Requirements – u6-admin-content

Đầu vào: `functional-design/functional-spec.md` và `rules.md`, `requirements.md`, `components.md` (U6-ADR-001 đến U6-ADR-005), `nfr-requirements-questions.md` ([Q5]). Site chạy một môi trường production trên VPS dùng chung; không có SLA cam kết bên ngoài, các mục tiêu dưới đây là mục tiêu thiết kế.

| ID | Yêu cầu | Mục tiêu | Cách kiểm tra | Nguồn |
|---|---|---|---|---|
| NFR12.1 | Migration của U6 chỉ cộng thêm và có thể rollback: cột trạng thái xuất bản theo ngôn ngữ, cột role và loại sitepage, profile của chỗ dùng ảnh | Image bản trước chạy đúng trên schema mới | Test migration chạy bản trước trên schema mới | NFR12, BR14.6 |
| NFR12.2 | Rollback an toàn nhờ ghi kép trạng thái chung cũ (BR2.8) và code bản trước chỉ động dòng role cover | Sau rollback trang công khai hiện đúng các ngôn ngữ đang xuất bản | Test hiển thị với image bản trước | BR2.8, BR10.1 |
| NFR12.3 | Rủi ro chấp nhận khi rollback: bản trước chỉ có một trạng thái chung nên một ngôn ngữ còn nháp của mục có ngôn ngữ kia đã xuất bản có thể hiện ra ở bản trước. Chủ dự án ghi nhận rủi ro này khi quyết định rollback | Ghi trong runbook rollback | Mục trong tài liệu hạ tầng | R-N01 của lượt review thứ hai |
| NFR12.4 | Sau migration, tập (nội dung, ngôn ngữ) đang hiện trên site không đổi | Kiểm tra trước và sau migration so khớp 100% | Kiểm tra trong quy trình triển khai | BR14.6 |
| NFR12.5 | Client TypeScript sinh lại từ OpenAPI không có khác biệt ngoài ý muốn | `git diff` sạch sau sinh lại | Bước hợp đồng của `verify.ps1` | NFR12, BR14.7 |
| NFR18.1 | Mọi ghi nội dung cùng đăng ký ảnh trong một giao dịch; đường ghi ảnh bìa của U5 và form Dự án cùng thứ tự khóa (Dự án trước, rồi chỗ dùng ảnh) | Không bế tắc, không dòng chỗ dùng ảnh mồ côi hay thiếu | Test đồng thời hai đường ghi | NFR18, BR10.1, BR10.3 |
| NFR2.3 | Làm mới site thử tối đa 3 lần; thất bại thì không mất nội dung đã lưu, ghi cảnh báo vào nhật ký và giao diện admin không hiện lỗi riêng | Lưu vẫn thành công khi site không trả lời | Test với site giả lỗi | BR12.2 |
| NFR2.4 | Mất tín hiệu làm mới (API khởi động lại giữa lúc lưu và làm mới) chấp nhận được; trang công khai tự đúng lại trong tối đa 5 phút nhờ NFR2.2; không có hàng đợi bền | Bản cũ không tồn tại quá 5 phút | Test cấu hình bộ nhớ đệm | [Q5], OQ-U6-7, U6-ADR-004 |
| NFR12.6 | Dữ liệu cũ vượt giới hạn mới (tiêu đề 120, tóm tắt 300) và Hồ sơ, Kinh nghiệm, Kỹ năng chỉ có một ngôn ngữ vẫn hiển thị bình thường; chỉ bị chặn ở lần lưu kế tiếp; mục đang Published thiếu tóm tắt không lưu được (BR2.7) cho đến khi bổ sung tóm tắt hoặc gỡ xuất bản | Không có trang công khai nào lỗi do dữ liệu cũ | Test với dữ liệu hạt giống cũ | BR1.2, BR5.2, BR2.7, R-N02 của lượt review thứ hai |
| NFR19.2 | Mất phiên khi soạn không mất chữ: lưu trả 401 thì chữ được giữ ở trình duyệt tối đa 7 ngày | Chữ khôi phục được sau đăng nhập lại | Test giao diện | NFR19, BR11.1 |

## Sao lưu và khôi phục

U6 không thêm kho dữ liệu mới: nội dung nằm trong PostgreSQL và ảnh trong RustFS đã có sao lưu của hạ tầng hiện tại; không có yêu cầu sao lưu riêng.

## Sources

- `inception/requirements-analysis/requirements.md` (NFR2, NFR12, NFR18, NFR19)
- `inception/domain-design/components.md` (U6-ADR-004)
- `construction/u6-admin-content/functional-design/rules.md` (BR2.7, BR2.8, BR10.1, BR12.2, BR14.6)
- `nfr-requirements-questions.md` ([Q5])
- `construction/u6-admin-content/functional-design/reviews/review-02.md` (hai phát hiện nhỏ N-01, N-02)

## Assumptions & Open Questions

None.
