# Scalability Design – u6-admin-content

Đầu vào: `nfr-requirements/scalability-requirements.md`, `functional-design/entities.md` và `rules.md`, `contract-summary.md`. U6 chạy một bản API trên một VPS; không có mở rộng ngang. Thiết kế bảo đảm quy mô dữ liệu và độ đồng thời đã chọn.

| ID | Giải pháp | Đáp ứng | Lý do |
|---|---|---|---|
| D-C1 | Kiến trúc không trạng thái ở API: mọi trạng thái nằm trong PostgreSQL; hạn mức và bộ giới hạn đồng thời nằm trong bộ nhớ tiến trình (đúng cho một bản API) | NFR18.2, NFR17.9 | Đơn giản, đủ cho một quản trị viên |
| D-C2 | Phân trang theo số trang, 20 dòng, `OFFSET`/`LIMIT` kèm tổng số; với 1.000 dòng thì chi phí của offset không đáng kể; khi vượt quy mô thì chuyển sang con trỏ (đổi hợp đồng, ngoài U6) | NFR17.10 | Phù hợp quy mô và AC11.1.3 sau khi đổi |
| D-C3 | Chỉ mục: Dự án (trạng thái xóa, ngày cập nhật giảm dần, id); slug duy nhất kể cả thùng rác; Kỹ năng (displayOrder, id); Kinh nghiệm không cần chỉ mục thêm; chỗ dùng ảnh (mediaId) và (usedByKind, usedById, role) | NFR17.10 | Truy vấn trang và đồng bộ chỗ dùng ảnh dùng chỉ mục |
| D-C4 | Giới hạn đồng thời: bộ giới hạn đồng thời 5 cho nhóm ghi và xem trước; yêu cầu thứ 6 đợi tối đa 2 giây rồi trả 429 với `Retry-After`; không đặt hàng đợi dài | NFR18.2 | Bảo vệ bộ nhớ của container |
| D-C5 | Dung lượng: 1.000 Dự án đầy 2 ngôn ngữ × 100.000 ký tự × vài trường ≈ vài trăm MiB trong trường hợp xấu nhất; chấp nhận trong ổ đĩa cơ sở dữ liệu hiện có; giám sát dung lượng bảng ở quy trình vận hành | NFR17.11 | Ước tính thận trọng |
| D-C6 | Đồng bộ chỗ dùng ảnh trong một lần lưu: rút tập id ảnh từ nội dung hai ngôn ngữ, so với dòng role body đang có, thêm và xóa theo hiệu; một lần cho mỗi mục, không tính lại mọi mục; không đặt giới hạn cứng số ảnh (khớp NFR17.12; chi phí bị chặn bởi nội dung tối đa 1 MiB) | NFR17.12 | Giữ thời gian lưu |
| D-C7 | Đổi thứ tự Kinh nghiệm: một giao dịch cập nhật toàn bộ vị trí và version bằng một câu lệnh theo lô, kiểm tra version từng mục trong cùng giao dịch, tối đa 100 mục | NFR18.3 | Nguyên tử và nhanh |

## Cách tăng khi vượt quy mô

- Vượt 1.000 mục: phân trang theo con trỏ; ngoài U6.
- Vượt 5 yêu cầu đồng thời: tách bộ dựng Markdown thành tiến trình riêng; ngoài U6.

## Sources

- `nfr-requirements/scalability-requirements.md`
- `functional-design/entities.md`, `rules.md` (BR6.4, BR10.1, BR13.1)
- `nfr-requirements-questions.md` ([Q3])

## Assumptions & Open Questions

None.
