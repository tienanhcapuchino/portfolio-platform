# Scalability Requirements – u6-admin-content

Đầu vào: `functional-design/entities.md` và `rules.md`, `requirements.md`, `nfr-requirements-questions.md` ([Q3]). U6 chạy trên một VPS dùng chung, một bản API, một quản trị viên; mở rộng ở đây nghĩa là chịu được lượng dữ liệu và đồng thời đã chọn, không phải mở rộng ngang.

| ID | Yêu cầu | Mục tiêu | Cách kiểm tra | Nguồn |
|---|---|---|---|---|
| NFR17.9 | Quy mô dữ liệu thiết kế cho | Tối đa 1.000 Dự án (kể cả thùng rác), 1.000 Kỹ năng, 100 Kinh nghiệm, 50 trang chính sách, 1 Hồ sơ, 1 quản trị viên | Dữ liệu hạt giống ở mức này trong test hiệu năng | [Q3] |
| NFR17.10 | Danh sách Dự án và Kỹ năng phân trang 20 dòng có chỉ mục theo thứ tự sắp xếp (ngày cập nhật mới nhất và id; displayOrder) để thời gian không tăng theo số mục | Truy vấn trang đọc nhiều nhất 20 dòng và dùng chỉ mục; có tổng số mục | Kiểm tra kế hoạch truy vấn hoặc đo thời gian ở 1.000 dòng | [Q3], BR13.1 |
| NFR18.2 | Số yêu cầu ghi hoặc xem trước đồng thời thiết kế cho | Tối đa 5 yêu cầu xử lý cùng lúc (giá trị thiết kế của lượt NFR này cho một quản trị viên; lựa chọn Q3 = B chỉ đổi quy mô dữ liệu); yêu cầu thứ 6 đợi tối đa 2 giây rồi nhận 429, không làm sập API | Test đồng thời | [Q3] |
| NFR17.11 | Kích thước nội dung lớn nhất được lưu mỗi mục | 100.000 ký tự mỗi trường mỗi ngôn ngữ; 1.000 Dự án đầy nội dung tối đa vẫn trong dung lượng cơ sở dữ liệu hiện có (ước tính dưới 1 GiB) | Tính toán trong tài liệu thiết kế | NFR17 |
| NFR17.12 | Ảnh trong nội dung: số dòng chỗ dùng ảnh mỗi mục không giới hạn cứng nhưng tập ảnh của một lần lưu được rút từ nội dung tối đa 1 MiB | Việc đồng bộ chỗ dùng ảnh một lần lưu hoàn tất trong NFR17.5 | Test lưu với nội dung có 200 ảnh | BR10.1 |
| NFR18.3 | Đổi thứ tự Kinh nghiệm gửi và ghi cả danh sách trong một giao dịch | 100 mục trong ≤ 500 ms | Test tích hợp | BR6.4 |

## Cách tăng khi vượt quy mô

- Vượt 1.000 mục: dùng phân trang theo con trỏ thay cho số trang; đây là thay đổi hợp đồng, nằm ngoài U6.
- Tải đồng thời cao hơn: tách bộ dựng Markdown thành tiến trình riêng; ngoài U6.

## Sources

- `inception/requirements-analysis/requirements.md` (NFR17, NFR18)
- `construction/u6-admin-content/functional-design/entities.md`, `rules.md` (BR6.4, BR10.1, BR13.1)
- `nfr-requirements-questions.md` ([Q3])

## Assumptions & Open Questions

None.
