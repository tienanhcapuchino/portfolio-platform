# Intent Backlog – U6 `u6-admin-content`

## Sources

- [Q1] `scope-definition-questions.md` Q1: cả năm loại nội dung.
- [Q2] `scope-definition-questions.md` Q2: tất cả khả năng đều bắt buộc.
- [Q3] `scope-definition-questions.md` Q3: khóa phiên bản cho cả năm loại nằm trong U6.
- [Q4] `scope-definition-questions.md` Q4: dependency-first.
- [Q3-ic] `intent-capture-questions.md` Q3: số đo thành công.
- [Q7-ic] `intent-capture-questions.md` Q7: các điều bản đầu không làm.

## Prioritized Backlog

Chủ dự án chọn không hoãn khả năng nào, nên mọi mục là Must (MoSCoW). Thứ tự dưới đây là thứ tự làm theo dependency-first, không phải thứ tự cắt. [Q2] [Q4]

| # | Khả năng | MoSCoW | Nguồn |
|---|----------|--------|-------|
| 1 | Lưu nội dung song ngữ cho cả năm loại, có nháp và đã xuất bản | Must | [Q1] |
| 2 | Từ chối lưu bản cũ đè bản mới cho cả năm loại | Must | [Q3] [Q3-ic] |
| 3 | Nội dung đã xuất bản hiện trên site trong tối đa 10 giây sau khi lưu | Must | [Q3-ic] |
| 4 | Xuất bản chỉ một ngôn ngữ kèm cảnh báo | Must | [Q2] |
| 5 | Xóa mềm và khôi phục Dự án | Must | [Q2] |
| 6 | Đăng ký và hủy đăng ký ảnh đang dùng với thư viện ảnh | Must | [Q7-ic] |
| 7 | Màn hình danh sách và màn hình soạn, soạn Markdown/MDX có xem trước | Must | [Q1] [Q2] |
| 8 | Kéo thả sắp xếp thứ tự Kinh nghiệm | Must | [Q2] |
| 9 | Giữ bản nháp chưa lưu khi hết phiên và xử lý xung đột phiên bản ở giao diện | Must | [Q3-ic] |

## Won't Have (bản đầu)

- Blog, lịch xuất bản, RSS (U7). [Q7-ic]
- Làm lại thư viện ảnh. [Q7-ic]
- Nhiều biên tập viên và phân quyền. [Q7-ic]

## Value Stream

- Chủ site sửa nội dung trong admin → lưu an toàn, không mất và không ghi đè → xuất bản → nội dung hiện trên site trong tối đa 10 giây. [Q3-ic]

## Assumptions & Open Questions

None.
