# Scope Document – U6 `u6-admin-content`

## Sources

- [Q1] `scope-definition-questions.md` Q1: bản đầu gồm cả năm loại nội dung.
- [Q2] `scope-definition-questions.md` Q2: không hoãn khả năng nào, tất cả bắt buộc.
- [Q3] `scope-definition-questions.md` Q3: khóa phiên bản cho Hồ sơ, Kinh nghiệm, Kỹ năng nằm trong U6.
- [Q4] `scope-definition-questions.md` Q4: làm theo thứ tự dependency-first.
- [Q5] `scope-definition-questions.md` Q5: không có mốc thời gian cứng.
- [Q3-ic] `intent-capture-questions.md` Q3: số đo thành công.
- [Q7-ic] `intent-capture-questions.md` Q7: các điều bản đầu không làm.

## Upstream

- Phạm vi dưới đây dựa trên intent-statement (`ideation/intent-capture/intent-statement.md`): vấn đề, số đo thành công và các điều bản đầu không làm.

## In Scope

- Chủ site tự tạo và sửa nội dung song ngữ (vi/en) cho cả năm loại: Hồ sơ, Kinh nghiệm, Kỹ năng, Dự án và trang chính sách. [Q1]
- Mỗi nội dung có trạng thái nháp và đã xuất bản. Có thể xuất bản chỉ một ngôn ngữ, kèm cảnh báo cho chủ site. [Q2]
- Lưu một bản cũ đè lên bản mới hơn luôn bị từ chối, áp dụng cho cả năm loại, kể cả Hồ sơ, Kinh nghiệm và Kỹ năng. [Q3] [Q3-ic]
- Dự án có thể xóa mềm và khôi phục (thùng rác). [Q2]
- Kinh nghiệm sắp xếp được thứ tự bằng kéo thả. [Q2]
- Soạn nội dung Markdown/MDX có xem trước. [Q2]
- Bản nháp chưa lưu được giữ lại khi phiên đăng nhập hết hạn. [Q3-ic]
- Nội dung đã xuất bản hiện trên site công khai trong tối đa 10 giây sau khi lưu. [Q3-ic]
- Ảnh dùng trong nội dung được đăng ký và hủy đăng ký với thư viện ảnh của U5. [Q7-ic]

## Out of Scope

- Blog: bài viết, lịch xuất bản, RSS (thuộc U7). [Q7-ic]
- Làm lại thư viện ảnh: U6 chỉ dùng lại phần đăng ký ảnh đang dùng của U5. [Q7-ic]
- Nhiều biên tập viên và phân quyền: chỉ có một quản trị viên. [Q7-ic]

## Minimum Viable Scope

- Chủ dự án chọn không hoãn khả năng nào, nên phạm vi tối thiểu của bản đầu bằng toàn bộ phạm vi ở mục In Scope. [Q2]
- Khi quá tải, việc cắt khả năng sẽ phải chủ dự án quyết định lại ở thời điểm đó; ở bước này chưa có khả năng nào được đánh dấu có thể cắt. [Q2]

## Sequencing and Dependencies

- Thứ tự làm: dependency-first, tức phần lưu dữ liệu an toàn (ghi, phiên bản, xuất bản, làm mới nội dung trên site) trước, màn hình soạn sau. [Q4]
- Phụ thuộc vào U5 (đã xong): điểm đăng ký và hủy đăng ký ảnh đang dùng. [Q7-ic]
- Chủ dự án chưa chốt cách làm khóa phiên bản cho Hồ sơ, Kinh nghiệm, Kỹ năng; việc này chốt ở Functional Design. [Q3]

## Timeline Constraints

- Không có mốc thời gian cứng gắn với khả năng nào của U6. [Q5]

## Assumptions & Open Questions

None.
