# Rough Mockups – Câu hỏi làm rõ

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/scope-definition/scope-document.md`, `ideation/scope-definition/intent-backlog.md`, và các tài liệu đã chốt trong `docs/`.

## Q1. What your documents already answer

- **Giao diện public** – Giữ nguyên giao diện template Magic UI Portfolio (`dillionverma/portfolio`), chỉ thay lớp dữ liệu; component gần như không sửa. (01-guideline-ky-thuat.md, mục 4)
- **Trang public** – `/` (hero, giới thiệu, kinh nghiệm, kỹ năng, dự án nổi bật, bài viết mới), `/projects` (lọc theo tag), `/projects/[slug]` (bối cảnh, quy mô, kiến trúc, trade-off, kết quả), `/blog` (tag; tìm kiếm toàn văn để sau ra mắt), `/blog/[slug]` (mục lục, thời gian đọc), `/cv` (nút tải PDF ở đầu trang), `/contact` (form + Turnstile). (01-guideline-ky-thuat.md, mục 4 và 14; scope-document.md)
- **Admin** – Layout shadcn-admin (sidebar, data table, form, chart, dark mode), bỏ các trang demo; module: Dashboard, Profile, Kinh nghiệm & học vấn (kéo thả), Kỹ năng, Dự án (nháp/xuất bản, nổi bật), Blog (editor MDX có preview, lịch xuất bản), Media (thư viện, copy URL), Tin nhắn (đánh dấu đã đọc, xóa spam). (01-guideline-ky-thuat.md, mục 5; scope-document.md)
- **Đăng nhập admin** – Qua Cloudflare Access rồi đăng nhập có mã 2FA. (01-guideline-ky-thuat.md, mục 9)
- **Hiệu năng giao diện** – Tôn trọng `prefers-reduced-motion`; Lighthouse ≥ 95 cả Accessibility. (01-guideline-ky-thuat.md, mục 14; intent-statement.md)

A. All correct
B. Some need changing (say which and how)
C. Not yet defined
X. Other (please specify)

[Answer]: X. thêm một vấn đề nữa là dùng CloudFlare verify bot để chống spam và rate limit cho public site, nhất là việc submit form, và các trang quan trọng

## Q2. [Chủ sản phẩm] Thứ tự nội dung trang chủ

Ở Market Research bạn để "điểm khác biệt chính" chưa rõ. Trang chủ cần một thứ tự cụ thể để vẽ wireframe; có thể đổi lại sau.

A. Theo template: Hero → Giới thiệu → Kinh nghiệm → Học vấn → Kỹ năng → Dự án nổi bật → Bài viết mới → Liên hệ
B. Case study lên trước: Hero → Dự án nổi bật (có số liệu) → Kinh nghiệm → Kỹ năng → Bài viết mới → Liên hệ
C. Như B, thêm một khối "Site này là hệ thống production" (sơ đồ kiến trúc, uptime) ngay sau Dự án nổi bật
D. Not yet defined – vẽ theo A, chốt lại sau
X. Other (please specify)

[Answer]: C. Như B, thêm một khối "Site này là hệ thống production" (sơ đồ kiến trúc, uptime) ngay sau Dự án nổi bật

## Q3. [Chủ sản phẩm] Chuyển ngôn ngữ

Song ngữ đầy đủ cần quy ước đường dẫn và ngôn ngữ mặc định khi mở `tienanh2709.id.vn`.

A. Mặc định tiếng Anh ở `/`, tiếng Việt ở `/vi/...`; nút chuyển ngôn ngữ trên header
B. Mặc định tiếng Việt ở `/`, tiếng Anh ở `/en/...`; nút chuyển ngôn ngữ trên header
C. Mỗi ngôn ngữ có tiền tố (`/en/...`, `/vi/...`); `/` chọn theo ngôn ngữ trình duyệt; nút chuyển trên header
D. Not yet defined
X. Other (please specify)

[Answer]: A. Mặc định tiếng Anh ở `/`, tiếng Việt ở `/vi/...`; nút chuyển ngôn ngữ trên header

## Q4. [Chủ sản phẩm] Tải CV PDF song ngữ

Trang CV có nút tải PDF; với song ngữ cần quyết định file nào được tải.

A. Hai bản PDF; nút tải bản theo ngôn ngữ đang xem, kèm link nhỏ tải bản còn lại
B. Một bản PDF duy nhất (tiếng Anh)
C. Not yet defined
X. Other (please specify)

[Answer]: A. Hai bản PDF; nút tải bản theo ngôn ngữ đang xem, kèm link nhỏ tải bản còn lại

## Q5. [Thiết kế] Thiết bị hỗ trợ

A. Public: mọi kích thước (mobile trước); Admin: ưu tiên desktop, dùng được trên tablet
B. Cả public và admin đều đầy đủ trên mobile
C. Not yet defined
X. Other (please specify)

[Answer]: A. Public: mọi kích thước (mobile trước); Admin: ưu tiên desktop, dùng được trên tablet

## Q6. [Thiết kế] Mức chuẩn trợ năng

Lighthouse Accessibility ≥ 95 là tiêu chí đo tự động; cần một chuẩn để thiết kế theo.

A. WCAG 2.1 AA (bàn phím, tương phản, nhãn form, skip link) cho public; admin dùng được bằng bàn phím
B. WCAG 2.2 AA cho cả public và admin
C. Not yet defined
X. Other (please specify)

[Answer]: X. chưa cần hỗ trợ, để vào mục làm sau để xem xét có làm hay không

## Q7. [Thiết kế] Giao diện sáng/tối

Template có sẵn dark mode.

A. Có cả sáng và tối; mặc định theo hệ điều hành; có nút chuyển
B. Chỉ một giao diện
C. Not yet defined
X. Other (please specify)

[Answer]: A. Có cả sáng và tối; mặc định theo hệ điều hành; có nút chuyển

## Q8. [Bảo mật] Chống bot và giới hạn tần suất trên public site

Ở Q1 bạn thêm yêu cầu dùng xác minh bot của Cloudflare và rate limit cho public site, nhất là khi gửi form và ở "các trang quan trọng". Tài liệu đã có Turnstile cho form liên hệ, Bot Fight Mode, rate limit cho gửi form liên hệ và đăng nhập. Cần chốt "trang quan trọng" gồm những gì để vẽ trạng thái chặn/thử lại trên wireframe (select all that apply).

A. Tải CV PDF (rate limit theo IP, không bắt người xem giải thử thách)
B. Gửi form liên hệ (Turnstile + rate limit, đã có trong tài liệu)
C. Mọi trang public: Bot Fight Mode + rate limit chung theo IP, không có thử thách hiển thị với người xem bình thường
D. Not yet defined
X. Other (please specify)

[Answer]: A, B, C

## Q9. [Chủ sản phẩm] Chuẩn trợ năng để sau, còn tiêu chí Lighthouse Accessibility ≥ 95

Ở Q6 bạn để chuẩn trợ năng (WCAG) sang mục làm sau. Nhưng tiêu chí thành công đã chốt ở Intent Capture (và xác nhận lại ở Q1 bước này) có Lighthouse ≥ 95 cho cả hạng mục Accessibility. Hai điều này cần khớp nhau.

A. Giữ Lighthouse Accessibility ≥ 95 khi ra mắt (chỉ các kiểm tra tự động: alt ảnh, tương phản, nhãn form, thứ tự heading); cam kết WCAG đầy đủ (bàn phím, screen reader) để sau
B. Bỏ Accessibility khỏi tiêu chí Lighthouse ở bản đầu; chỉ giữ Performance, Best Practices, SEO ≥ 95
C. Not yet defined
X. Other (please specify)

[Answer]: A. Giữ Lighthouse Accessibility ≥ 95 khi ra mắt (chỉ các kiểm tra tự động: alt ảnh, tương phản, nhãn form, thứ tự heading); cam kết WCAG đầy đủ (bàn phím, screen reader) để sau

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
