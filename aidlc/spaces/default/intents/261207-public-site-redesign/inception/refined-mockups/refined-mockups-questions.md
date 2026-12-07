# Refined Mockups – Câu hỏi: làm lại giao diện public site kiểu Magic UI

Bối cảnh đã chốt, không hỏi lại: hero căn giữa với ảnh tròn, dock nổi ở cạnh dưới, thẻ dự án có tag, ba hiệu ứng (blur-fade, dock tự ẩn, nền trang trí), màu nhấn xanh dương, blur-fade bằng CSS thuần, Lighthouse ≥ 95, kiểm chứng bằng ảnh chụp Playwright (requirements.md; decision-log.md).

## Q1. [Thiết kế] Dock hiển thị mục thế nào trên màn hình hẹp (360 px)?

- A. Dạng viên thuốc nổi giữa cạnh dưới; mỗi mục là biểu tượng kèm nhãn chữ ngắn dưới biểu tượng; vùng chạm tối thiểu 44 px; mục tên site rút thành biểu tượng/chữ viết tắt trên màn hình hẹp
- B. Như A nhưng chỉ có biểu tượng, nhãn chữ chỉ có ở tooltip và `aria-label`
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q2. [Thiết kế] Nền trang trí chọn kiểu nào? (R-03 của Rough Mockups)

- A. Lưới chấm mờ ở hero, mờ dần xuống dưới (CSS thuần)
- B. Gradient xanh dương rất nhạt ở hero (CSS thuần)
- C. Không có nền trang trí ngoài màu nền trung tính
- D. Để thiết kế chọn, miễn đạt tương phản chữ ≥ 4.5:1
- X. Other (please specify)

[Answer]: A

## Q3. [Thiết kế] Khi dự án không có ảnh bìa hoặc không có ảnh đại diện, khung giữ chỗ trông thế nào?

- A. Ảnh bìa: khung cùng tỉ lệ với gradient nhạt theo màu nhấn; ảnh đại diện: vòng tròn chứa chữ cái đầu của tên
- B. Ẩn hẳn khung ảnh khi không có ảnh (thẻ không có ảnh bìa)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q4. [Thiết kế] Cách áp dụng màu nhấn xanh dương chỉ cho `apps/web`, không đổi admin (R-05; Open questions của requirements)

- A. Ghi đè các biến `--pf-*` cần thiết trong CSS của `apps/web`; gói `@portfolio/design-tokens` giữ nguyên nên admin không đổi
- B. Thêm token màu nhấn mới vào gói dùng chung, admin tiếp tục dùng token cũ
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q5. [Chất lượng] "Xong" cho từng hạng mục restyle được xác nhận bằng tiêu chí nào? (R-01 của Requirements)

- A. Mỗi màn hình có checklist đạt/không đạt trong `mockups.md` (bố cục ở 360/768/1280 px, trạng thái dữ liệu thiếu, sáng/tối) cộng ngưỡng đo được: Lighthouse ≥ 95, không cuộn ngang, ảnh chụp so sánh
- B. Chỉ ngưỡng đo được (Lighthouse, ảnh chụp), không có checklist theo màn hình
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q6. [Thiết kế] Điểm ngắt responsive và độ rộng nội dung

- A. Ba điểm kiểm chứng 360, 768, 1280 px; nội dung tối đa khoảng 1100 px căn giữa; lưới dự án 1 cột (< 640 px), 2 cột (≥ 640 px), 3 cột (≥ 1024 px)
- B. Như A nhưng lưới dự án tối đa 2 cột
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q7. [Thiết kế] Mục Liên hệ và Blog trong dock khi route chưa tồn tại (R-03/R-04)

- A. Liên hệ chỉ hiện khi `FEATURE_CONTACT` bật (trỏ `/contact` như hiện nay); Blog không hiển thị trong bản này vì chưa có route blog
- B. Ẩn cả hai trong dock, chỉ giữ liên kết GitHub/LinkedIn ở footer
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
