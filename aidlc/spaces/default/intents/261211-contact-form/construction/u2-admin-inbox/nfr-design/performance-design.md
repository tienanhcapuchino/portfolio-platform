# Performance Design – u2-admin-inbox

Đầu vào: `performance-requirements.md`, `nfr-design-questions.md` Q1.

| Thao tác | Thiết kế | Yêu cầu |
|---|---|---|
| Danh sách một trang | Sắp theo thời điểm nhận giảm dần rồi mã, dùng chỉ mục thời điểm nhận hiện có; lấy đúng 20 dòng, chỉ các cột cần; trích nội dung từ phần đầu của body của 20 dòng đó | NFR5.2 |
| Tổng số tin | Một phép đếm riêng | NFR5.3 |
| Số chưa đọc | Chỉ mục một phần trên các tin có thời điểm đọc rỗng (Q1), thêm bằng migration | NFR5.2, NFR5.3 |
| Gói admin | Không thêm thư viện; hộp thoại dựng trên phần tử của trình duyệt | NFR5.1 |

Không dùng cache: một người dùng và dữ liệu cần mới.

## Sources

- `performance-requirements.md`; Q1.

## Assumptions & Open Questions

None.
