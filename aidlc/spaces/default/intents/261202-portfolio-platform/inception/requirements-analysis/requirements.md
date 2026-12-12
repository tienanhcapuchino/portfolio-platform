# Requirements – Portfolio cá nhân cho Senior Backend Dev

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/scope-definition/scope-document.md`, `ideation/rough-mockups/wireframes.md`, `ideation/approval-handoff/initiative-brief.md`, `inception/practices-discovery/team-practices.md`, và 8 câu trả lời trong `requirements-analysis-questions.md` (viết tắt `[Q1]`–`[Q8]`). Những gì đã chốt ở bước trước (intent-statement, scope-document, team-practices) được dùng lại, không hỏi lại.

## Intent analysis

- **Mục tiêu**: một portfolio song ngữ Việt/Anh, trong đó bản thân hệ thống là một case study (API, admin, CI/CD, hạ tầng bảo mật, quan sát được); chủ site tự cập nhật nội dung qua admin, không cần sửa code hay deploy (intent-statement).
- **Người dùng**: recruiter/HR, tech lead/CTO (public), và chủ site là admin duy nhất (intent-statement; scope-document).
- **Phạm vi**: scope `feature`, 9 Unit (U1–U9) trong 5 bolt (intent-backlog); Unit đầu U1 là walking skeleton (team-practices).
- **Độ phức tạp**: cao về diện tích (public + admin + API + hạ tầng + vận hành) nhưng một người làm, dưới 5 giờ/tuần, không hạn cứng (constraint-register).
- **Ra mắt** = lần deploy thật đầu tiên lên apex `tienanh2709.id.vn`, chỉ thực hiện khi đã đủ nội dung (FR13); trước đó site không công khai ở đâu cả. [Q1]

## Functional Requirements

### FR1 – Song ngữ và giao diện

- **FR1.1** Toàn bộ giao diện, trang tĩnh, CV, profile, case study và blog có bản tiếng Việt và tiếng Anh từ bolt đầu. Tiếng Anh là mặc định ở `/`, tiếng Việt ở `/vi`. (intent-statement; scope-document)
- **FR1.2** Mỗi nội dung dùng **một slug chung** cho hai ngôn ngữ (`/projects/x` ↔ `/vi/projects/x`). Nút `[EN|VI]` giữ nguyên trang đang xem; nếu bản ngôn ngữ kia chưa có thì hiện thông báo thay vì lỗi 404. [Q5]
- **FR1.3** Giao diện có chế độ sáng và tối, theo cài đặt hệ điều hành. (wireframes)
- **FR1.4** Trang public dùng tốt trên mọi thiết bị; admin ưu tiên desktop. (wireframes)

### FR2 – Trang công khai

- **FR2.1** Trang chủ, danh sách và chi tiết case study, danh sách và chi tiết blog, trang CV, trang liên hệ. (scope-document)
- **FR2.2** Chi tiết case study có khối "hệ thống đang chạy" (production-system block) nêu quy mô, kiến trúc, trade-off, kết quả đo được. (wireframes; intent-statement)
- **FR2.3** Trang chính sách riêng tư song ngữ, nêu thời gian lưu tin nhắn liên hệ là 6 tháng. (scope-document; [Q7])
- **FR2.4** RSS cho blog (theo ngôn ngữ), `sitemap.xml` có liên kết hreflang giữa hai ngôn ngữ, `robots.txt`. (scope-document)
- **FR2.5** Bài blog có thể đặt lịch xuất bản; tới giờ thì tự hiện trên trang public mà không cần thao tác thêm. (scope-document)
- **FR2.6** Mọi trang public hiển thị đúng khi người xem chặn analytics (không vỡ bố cục, không lỗi). [Q3]

### FR3 – Tải CV

- **FR3.1** Trang CV có nút tải PDF; có hai file PDF riêng cho tiếng Việt và tiếng Anh, nút luôn tải bản đúng ngôn ngữ đang xem. (wireframes)
- **FR3.2** Mỗi lượt tải CV được ghi nhận để đếm trong dashboard (FR9.2). (intent-statement)
- **FR3.3** Khi vượt giới hạn tần suất ở API, nút hiện thông báo song ngữ ngay trong trang (không chuyển sang trang lỗi). [Q4]

### FR4 – Liên hệ

- **FR4.1** Form liên hệ gồm tên, email, nội dung; kiểm tra hợp lệ ở cả trình duyệt và API; có xác minh bot Cloudflare Turnstile. (scope-document; wireframes)
- **FR4.2** Tin nhắn được lưu kèm hash IP (không lưu IP thô) và hiện trong inbox admin. (scope-document; constraint-register)
- **FR4.3** Vượt giới hạn tần suất hoặc xác minh bot thất bại thì form hiện thông báo song ngữ trong trang, giữ nguyên nội dung người dùng đã nhập. [Q4]
- **FR4.4** Tin nhắn tự động xóa sau 6 tháng kể từ ngày nhận; chủ site vẫn xóa tay được bất kỳ lúc nào trong admin. [Q7]

### FR5 – Đăng nhập admin

- **FR5.1** Admin nằm sau Cloudflare Access ở `portfolio-admin.tienanh2709.id.vn`, và có đăng nhập riêng của ứng dụng (hai lớp bảo vệ). (scope-document)
- **FR5.2** Tài khoản admin duy nhất được tạo bằng lệnh seed chạy một lần; mật khẩu khởi tạo truyền qua biến môi trường, không lưu trong repo. [Q6]
- **FR5.3** Lần đăng nhập đầu bắt buộc thiết lập xác thực hai bước (2FA) và cấp 10 mã khôi phục dùng một lần; mỗi mã chỉ dùng được một lần. [Q6]
- **FR5.4** Phiên hết hạn sau 8 giờ không hoạt động, và tối đa 7 ngày kể từ lúc đăng nhập. [Q6]
- **FR5.5** Khi phiên hết hạn lúc đang sửa nội dung, nội dung chưa lưu được giữ lại ở trình duyệt và khôi phục để lưu sau khi đăng nhập lại. [Q6]

### FR6 – Quản lý nội dung trong admin

- **FR6.1** CRUD cho Profile, Kinh nghiệm & học vấn (có kéo thả để sắp xếp), Kỹ năng, Dự án (case study), Blog. (scope-document)
- **FR6.2** Mỗi mục nội dung có bản tiếng Việt và tiếng Anh, sửa trong cùng màn hình; có trạng thái nháp / đã xuất bản. (intent-statement; [Q5])
- **FR6.3** Editor Markdown/MDX có xem trước (preview) khi viết blog và case study. (scope-document)
- **FR6.4** Dự án và blog xóa mềm (soft delete) và khôi phục được. (team-practices – Code Style)
- **FR6.5** Inbox tin nhắn liên hệ: xem, đánh dấu đã đọc, xóa. (scope-document)
- **FR6.6** Giao diện admin dùng tiếng Anh hoặc tiếng Việt tùy chủ site; ưu tiên desktop (wireframes). Nếu chưa quyết thì mặc định tiếng Anh (xem Open questions).

### FR7 – Media

- **FR7.1** Chỉ nhận ảnh JPEG, PNG, WebP, GIF; từ chối mọi loại khác, trong đó có SVG, bằng thông báo lỗi rõ ràng. [Q8]
- **FR7.2** Mỗi file tối đa 5 MB; vượt thì từ chối trước khi lưu. [Q8]
- **FR7.3** Ảnh upload được tự nén và chuyển sang WebP; file gốc không phục vụ ra public. [Q8]
- **FR7.4** Media lưu trên RustFS và phục vụ qua một đường dẫn công khai ổn định; xóa media đang được nội dung dùng thì phải cảnh báo. (technical-environment; constraint-register)

### FR8 – Xuất bản không cần deploy

- **FR8.1** Sau khi bấm lưu thành công ở admin, nội dung mới hiện trên trang public trong ≤ 10 giây, không cần deploy (xem NFR2). (intent-statement)
- **FR8.2** Nội dung ở trạng thái nháp, hoặc chưa tới giờ đã đặt lịch, không bao giờ xuất hiện trên trang public, RSS hay sitemap. (scope-document)

### FR9 – Thống kê và UTM

- **FR9.1** Link gửi kèm CV theo quy ước: `utm_source=cv`, `utm_campaign=<slug-cong-ty>` (chữ thường, gạch nối, ví dụ `fpt-software`). [Q3]
- **FR9.2** Dashboard admin hiển thị: lượt xem, trang/bài xem nhiều, lượt tải CV, và lượt xem nhóm theo `utm_campaign` để biết công ty nào đã mở link. [Q3]; (scope-document)
- **FR9.3** Người xem chặn analytics không được đếm; đây là giới hạn đã chấp nhận, không coi là lỗi. [Q3]
- **FR9.4** Dashboard chỉ cơ bản (không có phân tích nâng cao). (scope-document)

### FR10 – Chống lạm dụng ở biên

- **FR10.1** Mọi trang public có xác minh bot và giới hạn tần suất của Cloudflare; chặt hơn ở form liên hệ và các trang quan trọng. (wireframes)
- **FR10.2** Người xem bị chặn ở biên thấy trang mặc định của Cloudflare (thử thách hoặc 429); không tự thiết kế trang lỗi riêng cho trường hợp này. [Q4]
- **FR10.3** Giới hạn tần suất ở tầng API cho tải CV và gửi form (FR3.3, FR4.3) là lớp thứ hai, độc lập với Cloudflare. [Q4]

### FR11 – Backup và khôi phục

- **FR11.1** Mỗi ngày trước 04:00 (giờ Việt Nam) có một bản dump database portfolio và bản đồng bộ media lên R2, ngoài VPS. [Q2]
- **FR11.2** Workflow `backup-check.yml` chạy hằng tuần: restore bản mới nhất vào Postgres tạm, so số dòng các bảng chính; số dòng lệch là lỗi và báo cho chủ site. [Q2]; (team-practices)
- **FR11.3** Có tài liệu thao tác khôi phục toàn bộ, đủ để thực hiện trong ≤ 8 giờ. [Q2]

### FR12 – Triển khai và vận hành

- **FR12.1** Hệ thống chạy bằng Docker Compose trên VPS dùng chung, qua Cloudflare Tunnel, không publish port. (team-practices; constraint-register)
- **FR12.2** Dùng PostgreSQL 17 của host với database và user riêng cho portfolio. (constraint-register C-T6)
- **FR12.3** Deploy bằng `deploy.yml` chạy tay, có smoke test `/health/ready` và trang chủ, có rollback về SHA trước. (team-practices)
- **FR12.4** Có theo dõi uptime từ bên ngoài VPS và cảnh báo khi site ngừng phản hồi. (scope-document)
- **FR12.5** Lần deploy thật đầu tiên chuyển route apex `tienanh2709.id.vn` sang portfolio; portfolio tạm thời chạy ở hostname `portfolio-<tên>.tienanh2709.id.vn` trước đó. (team-practices)

### FR13 – Điều kiện ra mắt

- **FR13.1** Chỉ deploy lên apex khi đã có ít nhất 3 case study và 2 bài blog, mỗi bài có đủ bản tiếng Việt và tiếng Anh, cùng CV PDF hai ngôn ngữ và trang chính sách riêng tư. [Q1]; (intent-statement)
- **FR13.2** Danh sách kiểm tra ra mắt (checklist) do `verify`/`test.yml` và người duyệt xác nhận; thiếu bất kỳ mục nào thì không chuyển apex. [Q1]

## Non-Functional Requirements

- **NFR1 – Hiệu năng/chất lượng trang**: Lighthouse trên trang public ≥ 95 ở cả bốn hạng mục (Performance, Accessibility, Best Practices, SEO), đo bằng Lighthouse CI trong `test.yml`. (intent-statement; team-practices)
- **NFR2 – Độ trễ xuất bản**: ≤ 10 giây từ lúc API trả về lưu thành công tới lần tải trang public kế tiếp (bỏ qua cache trình duyệt) hiện nội dung mới. (intent-statement)
- **NFR3 – Sẵn sàng**: uptime ≥ 99.5% trên cửa sổ trượt 30 ngày, đo bằng dịch vụ giám sát bên ngoài VPS. (intent-statement)
- **NFR4 – Khôi phục**: RPO ≤ 24 giờ; RTO ≤ 8 giờ. [Q2]
- **NFR5 – Chất lượng mã**: sàn 80% line coverage cho toàn bộ backend và toàn bộ UI (web + admin); `pwsh -File scripts/verify.ps1` xanh trước mỗi lần đề nghị duyệt; `ci.yml` xanh trước khi merge. (team-practices)
- **NFR6 – Bảo mật**: không có lỗ hổng mức nghiêm trọng (Critical) theo Trivy; không secret trong repo; phiên admin theo FR5; cookie `HttpOnly`/`Secure`/`SameSite`; không cho SVG upload (FR7.1); header bảo mật cơ bản trên public. (team-practices; [Q8])
- **NFR7 – Quyền riêng tư**: chỉ lưu dữ liệu tối thiểu (tên, email, nội dung, hash IP); thời gian lưu 6 tháng (FR4.4); chính sách riêng tư song ngữ (FR2.3). [Q7]
- **NFR8 – Trợ năng**: không có lỗi a11y nghiêm trọng theo axe; Lighthouse Accessibility ≥ 95; chưa đòi hỏi tuân thủ WCAG chính thức (để sau). (team-practices; initiative-brief)
- **NFR9 – Tài nguyên**: toàn bộ stack chạy trong phần dư của VPS 4 vCPU / 8 GB dùng chung với Odoo; mọi thao tác không được làm ảnh hưởng Odoo `odoo-school`. (constraint-register; project.md)
- **NFR10 – Quan sát**: log có cấu trúc gửi về Seq; mỗi dịch vụ có health check; lỗi API trả về dạng chuẩn thống nhất. (technical-environment)
- **NFR11 – Chi phí**: ngoài VPS và domain, chi phí hạ tầng gần 0; không dùng dịch vụ AWS. (intent-statement; project.md)
- **NFR12 – Khả năng bảo trì**: migration DB tương thích ngược để rollback được (team-practices); API có tài liệu OpenAPI và client TypeScript được sinh lại từ đó.

## Constraints

- Một người phát triển, dưới 5 giờ/tuần, máy Windows, Claude Code + AI-DLC; không hạn cứng, chấp nhận thời gian dài. (constraint-register C-O1, C-O2)
- Stack đã chốt: Next.js (web), Vite + React (admin), .NET 10 Minimal API, EF Core 10, PostgreSQL 17 (host), RustFS + R2, Umami, Seq, Cloudflare, GitHub Actions + GHCR. (technical-environment)
- Không AWS; không publish port; không commit secret; AI không tự commit/push. (project.md)
- Không ảnh hưởng Odoo `odoo-school`; PostgreSQL host dùng chung. (project.md; constraint-register C-O4)
- Apex chỉ chuyển ở lần deploy thật đầu tiên (Operation). (team-practices)

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

- **OQ1** `verify.ps1` hiện không chạy `docker compose` cục bộ; Delivery Planning cần chốt lệnh kiểm chứng bao cả bước Compose cho checkpoint U1. (team-practices)
- **OQ2** Cách đo 80% line coverage cho UI (web + admin) chưa chốt công cụ; quyết định ở Code Generation. (team-practices)
- **OQ3** `cloudflared` chạy trên host hay trong container: chốt ở Infrastructure Design. (technical-environment)
- **OQ4** Cần một ADR cho việc dùng PostgreSQL của host thay vì container riêng: viết ở Domain Design. (constraint-register C-T6)
- **OQ5** Ngôn ngữ giao diện admin (FR6.6): tiếng Anh mặc định, chưa hỏi chủ site; xác nhận ở User Stories.
- **OQ6** Điểm khác biệt chính trên trang chủ chưa chốt (scope-document); cần chốt trước Domain Design/User Stories.

## Out of scope

- Tìm kiếm toàn văn trong blog; ảnh OG tự sinh từng bài; trang Cài đặt trong admin (Could, để sau ra mắt). (scope-document)
- Email báo tin nhắn liên hệ mới (Should, sau ra mắt). (scope-document)
- Dashboard analytics nâng cao; OpenTelemetry + Grafana. (scope-document)
- Đăng lại blog lên nền tảng khác (quyết định sau ra mắt). (scope-document)
- Hỗ trợ tuân thủ WCAG chính thức, để mục "làm sau" xem xét. (initiative-brief)
- Đa người dùng, đăng ký tài khoản, bình luận, thương mại điện tử, ứng dụng di động. (intent-statement)
- Upload SVG, PDF và các loại file khác ngoài ảnh. [Q8]
- Trang lỗi 429 song ngữ tự thiết kế cho chặn ở biên. [Q4]
- Đếm lượt xem của người dùng chặn analytics. [Q3]
- Công khai site trên apex trước khi đủ nội dung. [Q1]

## Sources

- `ideation/intent-capture/intent-statement.md`
- `ideation/scope-definition/scope-document.md`
- `ideation/rough-mockups/wireframes.md`
- `ideation/approval-handoff/initiative-brief.md`
- `ideation/feasibility/constraint-register.md`
- `inception/practices-discovery/team-practices.md`
- `inception/requirements-analysis/requirements-analysis-questions.md` ([Q1]–[Q8])
- `docs/technical-environment.md`
