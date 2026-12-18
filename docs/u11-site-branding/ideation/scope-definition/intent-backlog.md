# Intent Backlog – U11 `u11-site-branding`

## Sources

- [Q1] `scope-definition-questions.md` Q1: chỉ logo dark mode có thể hoãn.
- [Q2] `scope-definition-questions.md` Q2: bản quyền có chỗ chèn năm và tên site.
- [Q3] `scope-definition-questions.md` Q3: dependency-first.
- [Q5] `scope-definition-questions.md` Q5: 5 theme dựng sẵn.
- [Q6] `scope-definition-questions.md` Q6: Lighthouse và a11y chỉ đo trên Public site.
- [Q1-ic] `intent-capture-questions.md` Q1: lý do làm.
- [Q3-ic] `intent-capture-questions.md` Q3: logo, favicon, dark mode.
- [Q4-ic] `intent-capture-questions.md` Q4: theme dựng sẵn.
- [Q5-ic] `intent-capture-questions.md` Q5: theme độc lập cho hai site.
- [Q6-ic] `intent-capture-questions.md` Q6: bản quyền một chuỗi.
- [Q7-ic] `intent-capture-questions.md` Q7: số đo thành công.
- [Q8-ic] `intent-capture-questions.md` Q8: các điều bản đầu không làm.
- [Q10-ic] `intent-capture-questions.md` Q10: logo chung và logo riêng.

## Prioritized Backlog

Mọi mục là Must (MoSCoW), trừ logo dark mode là Should vì chủ dự án chấp nhận hoãn nó khi quá tải. Thứ tự dưới đây là thứ tự làm theo dependency-first, không phải thứ tự cắt. [Q1] [Q3]

| # | Khả năng | MoSCoW | Nguồn |
|---|----------|--------|-------|
| 1 | Lưu và đọc cài đặt giao diện (một bản ghi, đọc công khai cho Public site, ghi chỉ cho admin), mặc định bằng giao diện hiện tại | Must | [Q7-ic] [Q3] |
| 2 | Đổi cài đặt trong Admin thì Public site hiện thay đổi trong vòng 10 giây, không cần deploy | Must | [Q7-ic] |
| 3 | Logo chọn từ Media, mặc định dùng chung, đặt riêng được cho từng site | Must | [Q3-ic] [Q10-ic] |
| 4 | Favicon | Must | [Q3-ic] [Q1] |
| 5 | Dòng bản quyền một chuỗi cho cả hai ngôn ngữ, có chỗ chèn năm tự cập nhật và tên site | Must | [Q6-ic] [Q2] |
| 6 | 5 theme dựng sẵn (gồm theme hiện tại) cho Public site, chọn một lần bấm | Must | [Q4-ic] [Q5] |
| 7 | Theme riêng cho Admin, chọn độc lập với Public site | Must | [Q5-ic] [Q1] |
| 8 | Màn hình Cài đặt trong Admin cho logo, favicon, theme, bản quyền | Must | [Q1-ic] [Q3] |
| 9 | Kiểm tra Lighthouse ≥ 95, Accessibility ≥ 95 và a11y trên Public site với mọi theme dựng sẵn | Must | [Q7-ic] [Q6] |
| 10 | Bản logo cho giao diện tối (dark mode) | Should | [Q3-ic] [Q1] |

## Won't Have (bản đầu)

- Theme tự đổi theo lịch hoặc theo ngày. [Q8-ic]
- Nhập CSS tùy ý hoặc tải phông chữ riêng. [Q8-ic]
- Branding khác nhau theo từng trang hoặc từng ngôn ngữ. [Q8-ic]

## Value Stream

- Chủ site đổi logo, theme hoặc bản quyền trong Admin → cài đặt được lưu và đọc công khai → Public site hiện thay đổi trong vòng 10 giây mà không cần deploy. [Q7-ic]

## Assumptions & Open Questions

None.
