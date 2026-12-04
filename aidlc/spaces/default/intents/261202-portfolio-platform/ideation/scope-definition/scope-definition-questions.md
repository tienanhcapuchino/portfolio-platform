# Scope Definition – Câu hỏi làm rõ

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/feasibility/feasibility-assessment.md`, `ideation/feasibility/constraint-register.md`, `ideation/feasibility/raid-log.md`, và các tài liệu đã chốt trong `docs/`.

## Q1. What your documents already answer

- **Phạm vi bản đầu** – Public site (trang chủ, dự án, blog, CV, liên hệ), API, admin (CRUD nội dung, media, inbox), media trên RustFS, deploy qua Cloudflare Tunnel; song ngữ đầy đủ; trang chính sách riêng tư song ngữ. (intent-statement.md; constraint-register.md C-R1)
- **Các trang public** – `/`, `/projects`, `/projects/[slug]`, `/blog`, `/blog/[slug]`, `/cv` (nút tải PDF), `/contact` (form + Turnstile), `rss.xml`, `sitemap.xml`, `robots.txt`. (01-guideline-ky-thuat.md, mục 4)
- **Các module admin** – Dashboard, Profile, Kinh nghiệm & học vấn, Kỹ năng, Dự án (case study), Blog (editor MDX), Media, Tin nhắn, Cài đặt. (01-guideline-ky-thuat.md, mục 5)
- **Chia việc thành 9 Unit** – U1 walking skeleton; U2 Content API; U3 Public site + dữ liệu (ISR, revalidate, CV PDF); U4 Auth + admin shell (2FA, Access); U5 Media (RustFS, backup R2); U6 Admin CRUD; U7 Blog (editor, RSS, sitemap, OG); U8 Liên hệ (form, Turnstile, inbox); U9 Analytics (Umami, event, UTM, dashboard). (03-quy-trinh-ai-dlc.md, mục 5)
- **Phụ thuộc** – U1 → U2; U2 → U3, U4, U5; U5 → U6; U4 → U6, U8, U9; U3 → U7, U8, U9; U6 → U7. (03-quy-trinh-ai-dlc.md, mục 5)
- **Trình tự 5 bolt** – Bolt 1: U1; Bolt 2: U2, U3; Bolt 3: U4, U5; Bolt 4: U6, U7; Bolt 5: U8, U9. Ưu tiên theo phụ thuộc, Unit đầu là walking skeleton. (03-quy-trinh-ai-dlc.md, mục 5–6)
- **Để sau** – OpenTelemetry + Grafana; dashboard analytics nâng cao. **Ngoài phạm vi** – đa người dùng, đăng ký, bình luận, thương mại điện tử, mobile. (intent-statement.md)
- **Không có hạn cứng** gắn với tính năng nào. (intent-statement.md; constraint-register.md C-O2)

A. All correct
B. Some need changing (say which and how)
C. Not yet defined
X. Other (please specify)

[Answer]: A. All correct

## Q2. [Chủ sản phẩm] Mức dashboard analytics trong bản đầu

"Dashboard analytics nâng cao" để sau, nhưng tiêu chí thành công "biết công ty nào đã mở link UTM" cần ít nhất số liệu cơ bản, và U9 nằm trong bolt 5.

A. Must: dashboard cơ bản trong admin (lượt xem, trang/bài xem nhiều, lượt tải CV, UTM theo công ty); phần nâng cao để sau
B. Must: chỉ cần xem UTM theo công ty và lượt tải CV, xem trực tiếp trên Umami; dashboard trong admin để sau
C. Not yet defined
X. Other (please specify)

[Answer]: A. Must: dashboard cơ bản trong admin (lượt xem, trang/bài xem nhiều, lượt tải CV, UTM theo công ty); phần nâng cao để sau

## Q3. [Chủ sản phẩm] Song ngữ đưa vào từ khi nào

Song ngữ đầy đủ là bắt buộc khi ra mắt. Làm từ đầu tránh sửa mô hình dữ liệu và giao diện về sau, nhưng làm mỗi bolt nặng hơn.

A. Từ bolt đầu: mọi nội dung, trang và màn hình admin đều song ngữ ngay khi được xây
B. Xây một ngôn ngữ trước, thêm ngôn ngữ thứ hai trong một Unit riêng trước khi ra mắt
C. Not yet defined
X. Other (please specify)

[Answer]: A. Từ bolt đầu: mọi nội dung, trang và màn hình admin đều song ngữ ngay khi được xây

## Q4. [Chủ sản phẩm] Tính năng có thể để sau ra mắt (select all that apply)

Với dưới 5 giờ/tuần, chuyển bớt tính năng không cốt lõi sang Should/Could giúp ra mắt sớm hơn. Chọn những thứ bạn chấp nhận làm sau ra mắt.

A. Lịch xuất bản bài blog, kéo thả sắp xếp kinh nghiệm/kỹ năng
B. Tìm kiếm toàn văn trong blog
C. Ảnh OG tự sinh cho từng bài và trang Cài đặt trong admin
D. None – tất cả đều phải có khi ra mắt
X. Other (please specify)

[Answer]: B, C

## Q5. [Chủ sản phẩm] Báo tin nhắn liên hệ mới

Form liên hệ lưu vào inbox trong admin. Nếu không có thông báo, bạn phải tự vào admin kiểm tra.

A. Must: gửi email báo về `tienanh27092001@gmail.com` mỗi khi có tin nhắn mới
B. Should: có thông báo email nhưng làm sau ra mắt được
C. Not applicable – tự vào admin kiểm tra là đủ
D. Not yet defined
X. Other (please specify)

[Answer]: B. Should: có thông báo email nhưng làm sau ra mắt được

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
