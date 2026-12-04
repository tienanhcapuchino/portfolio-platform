# Market Research – Câu hỏi làm rõ

Đầu vào: `aidlc/spaces/default/intents/261202-portfolio-platform/ideation/intent-capture/intent-statement.md` và các tài liệu đã chốt trong `docs/`.

## Q1. What your documents already answer

Các lựa chọn "dùng sẵn hay tự xây" và so sánh phương án dưới đây đã có trong tài liệu. Xác nhận để dùng chúng làm kết quả của bước này (tài liệu gốc không bị sửa).

- **Giao diện public** – Fork template `dillionverma/portfolio` (Next.js, Tailwind, shadcn/ui, Magic UI), thay dữ liệu cứng bằng dữ liệu từ API; phương án thay thế: bản Astro (Starfolio). (01-guideline-ky-thuat.md: "Template đã chốt; SEO tốt nhờ SSR/ISR")
- **Giao diện admin** – Fork `satnaing/shadcn-admin` (MIT, cùng design system, có sẵn sidebar, data table, dark mode); thay thế: Refine, React-Admin. (01-guideline-ky-thuat.md, mục 3)
- **Analytics** – Chọn Umami self-hosted (nhẹ, không cookie, PostgreSQL, có API + custom event); Plausible CE cần ClickHouse, tốn RAM; Cloudflare Web Analytics miễn phí nhưng ít chi tiết, chỉ bật để đối chiếu; Google Analytics nặng, cần cookie banner, không dùng; tự build trong .NET để sau. (01-guideline-ky-thuat.md, mục 8)
- **Lưu media** – RustFS 1.0 self-host (S3 API, Apache 2.0, có console) vì muốn thử công nghệ mới; thay thế: Garage, Cloudflare R2; MinIO community đã bị archive năm 2026, không còn bản vá, không dùng; bản sao sang R2 là bắt buộc. (01-guideline-ky-thuat.md, mục 7)
- **Log** – Seq (miễn phí cho 1 người) thay vì Grafana Loki. (01-guideline-ky-thuat.md, mục 3)
- **Cache** – Cache trong bộ nhớ, chưa cần Redis cho 1 VPS. (01-guideline-ky-thuat.md, mục 3 và 7)
- **Triển khai** – Docker Compose thay vì Kamal, Coolify; Cloudflare gói Free (DNS, Tunnel, Access, WAF, Turnstile), GitHub Actions + GHCR miễn phí. (01-guideline-ky-thuat.md, mục 3 và 11)
- **Theo dõi uptime** – Dịch vụ miễn phí ngoài VPS (UptimeRobot hoặc Better Stack). (01-guideline-ky-thuat.md, mục 13)
- **Không dùng AWS** – Mọi dịch vụ AWS bị loại. (technical-environment.md: "KHÔNG dùng AWS")

A. All correct
B. Some need changing (say which and how)
C. Not yet defined
X. Other (please specify)

[Answer]: A. All correct

## Q2. [Chủ sản phẩm] Nhà tuyển dụng đang so sánh bạn với những gì (select all that apply)

Portfolio cạnh tranh sự chú ý của recruiter và tech lead với các kênh khác. Biết các kênh này để định vị điểm khác biệt.

A. Hồ sơ LinkedIn và GitHub của các ứng viên khác
B. Blog trên nền tảng có sẵn (Viblo, dev.to, Hashnode, Medium)
C. Portfolio dựng từ template của các developer khác (thường là frontend, ít chiều sâu backend)
D. Not identified
X. Other (please specify)

[Answer]: A, B, C

## Q3. [Chủ sản phẩm] Điểm khác biệt chính phải thấy ngay (select all that apply)

Tài liệu nói "bản thân website là một case study". Cần chốt điều gì người xem phải nhận ra trong vài phút đầu.

A. Case study có số liệu đo được, sơ đồ kiến trúc và trade-off
B. Chính website là hệ thống production: source công khai, sơ đồ kiến trúc, badge CI, chỉ số uptime
C. Blog kể lại quá trình xây hệ thống này (kể cả cách dùng AI-DLC)
D. Not yet defined
X. Other (please specify)

[Answer]: D. Not yet defined – "chưa rõ, sẽ update sau"

## Q4. [Chủ sản phẩm] Công khai source code

01-guideline-ky-thuat.md khuyên để repo public (README có ảnh, sơ đồ kiến trúc, badge CI) nhưng chưa chốt thời điểm.

A. Public ngay từ đầu
B. Private trong lúc xây, public khi ra mắt
C. Giữ private
D. Not yet defined
X. Other (please specify)

[Answer]: C. Giữ private

## Q5. [Chủ sản phẩm] Đăng lại bài blog lên nền tảng khác

Nền tảng blog có sẵn có lượng đọc lớn; đăng lại kèm đường dẫn gốc giúp kéo người đọc về portfolio nhưng tốn thêm công.

A. Có, đăng lại lên một số nền tảng (Viblo, dev.to, Hashnode…) với canonical URL trỏ về portfolio
B. Không, chỉ đăng trên portfolio
C. Để sau ra mắt mới tính
D. Not yet defined
X. Other (please specify)

[Answer]: C. Để sau ra mắt mới tính

## Q6. [Chủ sản phẩm] Thị trường tuyển dụng mục tiêu

Bản đầu song ngữ đầy đủ; cần biết nhóm nhà tuyển dụng nào là chính để ưu tiên nội dung và SEO.

A. Ngang nhau: công ty trong nước và công ty nước ngoài / remote
B. Chủ yếu công ty nước ngoài hoặc remote
C. Chủ yếu công ty trong nước
D. Not yet defined
X. Other (please specify)

[Answer]: A. Ngang nhau: công ty trong nước và công ty nước ngoài / remote

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
