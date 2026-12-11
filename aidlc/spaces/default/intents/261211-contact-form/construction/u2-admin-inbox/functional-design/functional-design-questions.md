# Functional Design – Câu hỏi (u2-admin-inbox)

Căn cứ: `unit-of-work.md` (U2), `requirements.md` (FR4, NFR1, NFR4), `stories.md` (US3.1–US3.4), `contract-summary.md` (C2, C3), `mockups.md` (A4), `interaction-spec.md`. Phần lớn đã được chốt ở các bước trước; chỉ hỏi những điểm còn thiếu.

## Q1. [Chủ sản phẩm] Địa chỉ (URL) của tin đang mở và trang danh sách

Quyết định này ảnh hưởng tới việc tải lại trang và nút Back của trình duyệt, nhất là bố cục hai bước dưới 1024 px.

- A. URL giữ số trang và tin đang mở: tải lại vẫn đúng chỗ, nút Back từ chi tiết quay về danh sách
- B. URL không đổi: tải lại quay về trang 1, chỉ quay về danh sách bằng nút trong màn hình
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Chủ sản phẩm] Khi nào số tin chưa đọc được cập nhật

Hợp đồng đã chốt: cập nhật khi mở màn Tin nhắn hoặc đổi trạng thái đọc. Còn thiếu trường hợp bạn đang ở màn khác của trang admin.

- A. Thêm một lần tải khi trang admin được mở (sau đăng nhập hoặc tải lại), không tự làm mới theo giờ
- B. Như A, và tự làm mới mỗi vài phút khi tab đang mở
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Chủ sản phẩm] Thao tác trên tin đã không còn (xóa ở tab khác hoặc đã quá 6 tháng)

API trả "không tìm thấy" khi mở, đánh dấu hoặc xóa một tin như vậy.

- A. Báo "Tin này không còn nữa", tải lại danh sách và đóng khung chi tiết
- B. Hiện thông báo lỗi chung và giữ nguyên màn hình
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- URL của màn Tin nhắn giữ số trang và tin đang mở; tải lại vẫn đúng chỗ, nút Back từ chi tiết quay về danh sách.
- Số tin chưa đọc được tải thêm một lần khi mở trang admin (sau đăng nhập hoặc tải lại), ngoài lúc mở màn Tin nhắn và đổi trạng thái đọc; không tự làm mới theo giờ.
- Mở, đánh dấu hoặc xóa một tin đã không còn: báo "Tin này không còn nữa", tải lại danh sách và đóng khung chi tiết.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
