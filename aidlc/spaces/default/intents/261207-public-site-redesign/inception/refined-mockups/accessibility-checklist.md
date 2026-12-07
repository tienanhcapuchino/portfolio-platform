# Accessibility Checklist – Giao diện public site

Mục tiêu: Lighthouse Accessibility ≥ 95, dùng được bằng bàn phím, tôn trọng `prefers-reduced-motion`; WCAG đầy đủ để sau (NFR3). Mỗi dòng đạt/không đạt được kiểm ở Build and Test.

| # | Hạng mục | Tiêu chí | Màn hình |
|---|---|---|---|
| A1 | Cấu trúc | Mỗi trang đúng một `h1`; thứ tự tiêu đề không nhảy cấp (h1 → h2 → h3) | Tất cả |
| A2 | Landmark | Có `main`, `nav` (dock, có `aria-label`), `footer`; ngoại lệ có chủ ý: `app/not-found.tsx` gốc (ngoài cây ngôn ngữ) chỉ có `main` | Tất cả |
| A3 | Bỏ qua tới nội dung | Liên kết đầu trang, hiện khi focus | Tất cả |
| A4 | Bàn phím | Mọi mục tương tác dùng được bằng Tab/Enter; thứ tự Tab theo nội dung rồi tới dock; không bẫy focus | Tất cả |
| A5 | Focus | Vòng focus 2 px thấy rõ ở sáng và tối, không bị dock che (đệm cuộn bằng chiều cao dock) | Tất cả |
| A6 | Tương phản | Chữ thường ≥ 4.5:1, chữ lớn và thành phần giao diện ≥ 3:1, ở sáng và tối, gồm chữ trên nền lưới chấm và trên khung giữ chỗ | Tất cả |
| A7 | Không chỉ dùng màu | Chip lọc đã chọn có dấu tích; mục hiện tại trong dock có `aria-current` | Dự án, dock |
| A8 | Vùng chạm | Mục dock, nút, chip ≥ 44 × 44 px | Tất cả |
| A9 | Chuyển động | Blur-fade, hover nâng, dock tự ẩn đều tắt khi `prefers-reduced-motion: reduce`; dock luôn hiện | Tất cả |
| A10 | Không JavaScript | Nội dung và dock hiển thị đầy đủ; không phần tử nào ẩn vĩnh viễn | Tất cả |
| A11 | Ảnh | Ảnh bìa và ảnh đại diện có `alt` từ dữ liệu; vòng chữ cái đầu `aria-hidden`; ảnh trang trí `alt=""` | Trang chủ, dự án |
| A12 | Nút/ liên kết | Tên có thể truy cập: nút chỉ biểu tượng có `aria-label`; liên kết ngoài mở đúng `rel` | Tất cả |
| A13 | Ngôn ngữ | `lang` đúng EN/VI; chuyển ngôn ngữ có nhãn rõ | Tất cả |
| A14 | Phóng to | Ở 200% và 360 px không cuộn ngang, không mất nội dung | Tất cả |
| A15 | Dock không che nội dung | Đệm dưới ≥ chiều cao dock + 24 px đặt lên phần tử bao gồm cả footer; liên kết cuối footer (Chính sách riêng tư) thấy và bấm được khi cuộn hết trang ở 360 px | Tất cả |
| A16 | axe | `@axe-core/playwright` không báo lỗi nghiêm trọng/nghiêm trọng cao trên 5 màn hình, sáng và tối, chạy với `reducedMotion: 'reduce'` để khối `.reveal` không bị mờ khi đo; tương phản A6 đo trong cùng điều kiện | Tất cả |
| A17 | Dock tự ẩn | Dock đang ẩn không nhận Tab và không bị đọc; `focusin`, `reducedMotion` và tắt JavaScript đều giữ dock hiện | Tất cả |
| A18 | h1 dự phòng | Khi `profile` null vẫn có đúng một h1 (tên site), không có h1 rỗng | Trang chủ |

## Sources

- [Q1] Dock cố định, vùng chạm 44 px.
- [Q5] Checklist theo màn hình cộng ngưỡng đo được.
- [scope] Workflow-selected scope: feature.
- [Q2] Nền lưới chấm: tương phản chữ trên nền được kiểm (A6).

## Assumptions & Open Questions

None.
