# Functional Design – Câu hỏi (U11 `u11-site-branding`)

Đầu vào: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md` (FR21–FR27), `components.md` và `decisions.md` (ADR-U11-001 đến ADR-U11-007), `contract-summary.md` (C11, C12, C8b, C9b, C13) và mockups S1–S6. Các câu dưới chốt các điểm mở dành cho Functional Design (OQ-U11-1, 2, 3, 5, 7). Phần còn lại đã rõ từ các stage trước nên không hỏi lại: một bản ghi `SiteSettings` có số phiên bản, lưu cả bản hoặc không lưu gì, năm theme cố định, giá trị mặc định bằng giao diện hiện tại, logo riêng thắng logo chung, `siteName` rỗng thì dùng tên trong Hồ sơ. Giá trị mặc định của bản quyền là mẫu hiện có `© {year} {name}` (`footer.copyright`, năm tính theo UTC như footer hiện nay).

## Q1. [Nghiệp vụ] Chỗ chèn trong chuỗi bản quyền hoạt động thế nào? (OQ-U11-5)

- A. Dùng đúng cú pháp hiện có của `footer.copyright`: `{year}` là năm hiện tại (UTC, tính lúc xem trang) và `{name}` là tên site; chuỗi `{...}` khác được hiển thị nguyên chữ; chủ site xóa chỗ chèn thì chữ vẫn lưu và hiển thị như đã gõ (không báo lỗi)
- B. Như A nhưng báo lỗi lúc lưu khi có `{...}` lạ (coi là gõ sai)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: B

## Q2. [Nghiệp vụ] Giới hạn độ dài các chuỗi? (OQ-U11-3)

- A. Tên site tối đa 80 ký tự; bản quyền tối đa 200 ký tự (một dòng thoải mái, đủ cho câu bản quyền thông thường)
- B. Tên site tối đa 120 ký tự; bản quyền tối đa 500 ký tự (rộng hơn, dễ làm vỡ footer và thanh bên)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: B

## Q3. [Nghiệp vụ] Ảnh favicon tối thiểu bao nhiêu? (OQ-U11-2)

Ảnh phải vuông (rộng bằng cao). Media chuyển ảnh sang WebP, cạnh dài tối đa 2000 px.

- A. Tối thiểu 256 × 256 px (đủ nét cho tab và màn hình chính, vẫn dễ chuẩn bị)
- B. Tối thiểu 512 × 512 px (nét hơn, đòi ảnh lớn hơn)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q4. [Thiết kế] Ô "Tên site" đặt ở đâu trong màn hình Cài đặt? (OQ-U11-7)

Ô này chưa có trong mockups S1 đã duyệt (nhóm hiện có: Logo, Favicon, Theme, Bản quyền). Để trống thì dùng tên trong Hồ sơ.

- A. Trong nhóm Bản quyền, đổi tên nhóm thành "Tên site và bản quyền" (vẫn bốn nhóm như FR26.2; ô tên ngay trên ô bản quyền vì `{name}` lấy từ đó)
- B. Một nhóm riêng "Tên site" ở đầu màn hình (năm nhóm; FR26.2 nói bốn nhóm nên phải sửa lời, mỗi nhóm vẫn có nút khôi phục riêng)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q5. [Thiết kế] Hộp xung đột phiên bản cho thấy gì? (OQ-U11-1)

Mockups S5 chỉ có thông báo "Cài đặt đã đổi ở nơi khác" và hai nút. Máy chủ trả bản hiện tại trong `current`.

- A. Chỉ thông báo như mockup đã duyệt, không nêu khác biệt
- B. Thông báo kèm danh sách tên nhóm đã khác giữa giá trị đang soạn và bản mới (ví dụ "Khác nhau ở: Theme, Bản quyền"), không hiển thị giá trị chi tiết; so sánh làm ở trình duyệt
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: `{year}` (năm UTC lúc xem trang) và `{name}` (tên site) là hai chỗ chèn; chuỗi `{...}` khác bị từ chối lúc lưu bằng lỗi hợp lệ (`unknown_placeholder`); xóa chỗ chèn thì vẫn lưu.
- Q2: Tên site tối đa 120 ký tự, bản quyền tối đa 500 ký tự.
- Q3: Favicon phải vuông và tối thiểu 256 × 256 px.
- Q4: Ô "Tên site" nằm trong nhóm "Tên site và bản quyền" (vẫn bốn nhóm).
- Q5: Hộp xung đột chỉ thông báo như mockup S5, không nêu khác biệt.

- Looks correct
- Request changes

[Answer]: Looks correct
