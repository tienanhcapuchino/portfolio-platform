# Functional Design – u2-home-and-cards – Câu hỏi

Bối cảnh từ code: `HomeSections.tsx` đã có `MetricsStrip`, `ProductionSystem`, `FeaturedProjects`, `ExperienceTimeline`, `SkillGroups` (đều trả `null` khi rỗng, mỗi khối là `<section aria-labelledby>`); `ProjectCard.tsx` chỉ vẽ `<img>` khi có `cover`, còn không thì không có gì. U1 đã tạo `MediaPlaceholder` (có biến thể `cover`), class `.reveal`, theme và nút `.button`. U2 không đổi dữ liệu, logic lấy dữ liệu, testid hiện có hay khóa i18n hiện có. Các điểm đã chốt ở stage trước (ẩn khối rỗng, tối đa 3 số liệu trên thẻ, nút case study chỉ hiện khi dự án tồn tại, `.reveal` cho mỗi khối cấp h2 và mỗi thẻ) không hỏi lại.

## Q1. [Thiết kế] `.reveal` gắn vào đâu?

- A. Gắn class `reveal` thẳng lên phần tử gốc đã có: mỗi `<section>` cấp h2 và mỗi `<article class="project-card">`; không thêm thẻ bọc, không đổi cây DOM hay testid
- B. Thêm một `<div class="reveal">` bọc quanh mỗi khối
- X. Other (please specify)

[Answer]: A

## Q2. [Thiết kế] Thẻ dự án không có ảnh bìa hiển thị thế nào?

- A. Dùng `MediaPlaceholder` biến thể `cover` (khung 16:9 gradient nhạt) để mọi thẻ cùng chiều cao phần ảnh; có ảnh thì ảnh đầu tiên `eager`, các ảnh sau `lazy` như hiện nay; U3 tái dùng thẻ này ở trang danh sách
- B. Không vẽ gì khi thiếu ảnh (giữ hành vi hiện tại), thẻ thấp hơn thẻ có ảnh
- X. Other (please specify)

[Answer]: A

## Q3. [Thiết kế] Thanh số liệu bố cục thế nào khi số lượng số liệu thay đổi?

- A. Lưới CSS `auto-fit` với cột tối thiểu cố định (2 cột ở 360 px, tối đa 4 cột ở ≥ 768 px); không phụ thuộc số số liệu, nhãn dài tự xuống dòng, giá trị dùng chữ monospace; liên kết nguồn giữ như hiện có
- B. Cố định 4 cột, số liệu thiếu để trống
- X. Other (please specify)

[Answer]: A

## Q4. [Thiết kế] Chấm trạng thái ở khối production có ý nghĩa gì?

- A. Chỉ trang trí (`aria-hidden`, CSS thuần), không đọc dữ liệu uptime thật và không khẳng định trạng thái nào; dòng uptime hiện có (`home.production.uptime`) giữ nguyên là nguồn chữ; sơ đồ SVG giữ 4 hộp, lấy màu từ token và co theo chiều ngang
- B. Chấm lấy từ `/health` của API để hiện trạng thái thật (thêm lời gọi dữ liệu mới)
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
