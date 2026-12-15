# Unit of Work – Portfolio cá nhân

Đầu vào: `components.md` và `decisions.md` (Domain Design), `requirements.md`, `stories.md`, `mockups.md`, `interaction-spec.md`, `team-practices.md`, và [Q1]–[Q4] trong `units-generation-questions.md`. Tài liệu này định nghĩa các Unit; cấu trúc phụ thuộc nằm ở `unit-of-work-dependency.md`, việc gán story ở `unit-of-work-story-map.md`. Tài liệu không chọn thứ tự xây; đó là việc của Delivery Planning.

## Nguyên tắc chia

- Cắt dọc ([Q3]): mỗi Unit làm cả API của component và màn hình admin tương ứng; U4 dựng khung AdminApp, các Unit sau thêm màn hình vào khung đó.
- Backend là một API duy nhất (một image `api`) chia thư mục theo component; các image còn lại là `web`, `admin`, `migrator` (team-practices). Mỗi Unit làm trên một nhánh `unit/<tên>` và có thể kiểm thử với mã của chính nó cộng các Unit nó phụ thuộc.
- Workflow CI/CD, backup, uptime và tài liệu khôi phục không phải Unit mã nguồn; chúng thuộc các stage pipeline và Operation (xem các story `none` trong story map).

## Bảng Unit

| Unit ID | Directory | Kind | Component chính | Độ phức tạp |
|---|---|---|---|---|
| U1 | u1-skeleton | service | – (nền tảng) | M |
| U2 | u2-content-api | service | Content (đọc) | M |
| U3 | u3-public-site | ui | PublicSite | L |
| U4 | u4-auth-admin-shell | service | Identity, AdminApp (khung) | L |
| U5 | u5-media | service | Media | M |
| U6 | u6-admin-content | ui | Content (ghi), AdminApp | L |
| U7 | u7-blog | service | Content (Post), PublicSite, AdminApp | L |
| U8 | u8-contact | service | Contact | M |
| U9 | u9-analytics | service | Analytics | M |
| U10 | u10-launch-readiness | service | LaunchReadiness | S |
| U11 | u11-site-branding | service | SiteSettings (mới), PublicSite, AdminApp | M |
| U12 | u12-cv-template | service | Cv (Content), SiteSettings, AdminApp | M |
| U13 | u13-change-password | service | Identity, AdminApp | S |
| U14 | u14-home-bot-verify | service | PublicSite, Contact (dùng lại Turnstile) | S |

## U1 – u1-skeleton (walking skeleton)

- **Mô tả:** lát cắt mỏng chạy xuyên suốt, để mọi Unit sau có chỗ cắm vào.
- **Trách nhiệm:** monorepo (web, admin, api, migrator, gói design token dùng chung theo [Q4] của Refined Mockups); Docker Compose không publish port; web tĩnh khởi từ template; API .NET với `/health` và `/health/ready`; cấu hình EF Core, migrator, kết nối PostgreSQL 17 của host với database và user riêng (ADR-002); định dạng lỗi API chuẩn, log có cấu trúc gửi về Seq, khung giới hạn tần suất ở API dùng chung; `ci.yml`, `verify.ps1`, cấu hình Dependabot; khung kiểm thử (xUnit + Testcontainers, Vitest, Playwright).
- **Triển khai:** standalone (toàn bộ stack chạy bằng `docker compose` cục bộ); không deploy lên VPS ở bolt này (team-practices).
- **Ràng buộc:** checkpoint khi `pwsh -File scripts/verify.ps1` xanh và stack chạy được cục bộ với API `/health` trả 200 và trang chủ hiển thị.

## U2 – u2-content-api

- **Mô tả:** mô hình dữ liệu nội dung và API đọc song ngữ, có dữ liệu mẫu.
- **Trách nhiệm:** thực thể của Content (Profile, Experience, Skill, Project, Post, SitePage) với hai bản ngôn ngữ; API chỉ đọc cho public, chỉ trả nội dung đã xuất bản và đã tới lịch (FR8.2); migration và seed dữ liệu mẫu hai ngôn ngữ; quy tắc hiển thị bản thiếu ngôn ngữ ở mức dữ liệu. Không có endpoint ghi và không có màn hình ở Unit này.
- **Triển khai:** shared (thư mục Content trong image `api`).

## U3 – u3-public-site

- **Mô tả:** trang public song ngữ lấy dữ liệu từ API.
- **Trách nhiệm:** màn hình P1 Trang chủ, P2 Danh sách dự án, P3 Chi tiết dự án (kèm khối "hệ thống đang chạy" và số liệu dự án), P6 CV, P8 Chính sách riêng tư (trang dựng từ SitePage), P9 Thông báo chưa có bản ngôn ngữ và 404; điều khiển `HeaderControls` (nút `[EN|VI]` và sáng/tối), `CvDownloadButton`; menu ngăn trên màn hình nhỏ; ISR/làm mới để nội dung đổi hiện trong ≤ 10 giây; sinh CV PDF hai ngôn ngữ trong API (Content) và phát sự kiện "đã tải CV" ra điểm mở rộng; `sitemap.xml` và `robots.txt` cho các trang này; script Umami và xử lý khi bị chặn; header bảo mật cơ bản; ngưỡng Lighthouse ≥ 95 và kiểm thử trợ năng.
- **Triển khai:** hai image `web` và `api` (phần API mở rộng).
- **Ràng buộc:** màn hình P4, P5 (blog) và P7 (liên hệ) không thuộc Unit này; menu hiện các mục đó khi Unit tương ứng xong.

## U4 – u4-auth-admin-shell

- **Mô tả:** đăng nhập admin và khung AdminApp.
- **Trách nhiệm:** component Identity đầy đủ (AdminAccount, RecoveryCode, AdminSession, SecurityEvent); lệnh seed tài khoản admin bằng biến môi trường; thiết lập 2FA và 10 mã khôi phục; khóa đăng nhập tăng dần (ADR-004); phiên 8 giờ không hoạt động và tối đa 7 ngày, cookie `HttpOnly`/`Secure`/`SameSite`; lệnh đặt lại 2FA trên VPS (ADR-005); chính sách `RequireAdmin` cho mọi endpoint quản trị của các Unit sau; màn hình A0 (vào admin, đăng nhập, 2FA, hết phiên); khung AdminApp bằng tiếng Việt (điều hướng, sidebar, responsive từ 360 px, `ConfirmDeleteDialog`, thông báo); gói thành phần dùng chung của admin sao từ shadcn/ui.
- **Triển khai:** hai image `admin` và `api`; lệnh đặt lại 2FA đóng gói theo OQ-DD4 của Domain Design.

## U5 – u5-media

- **Mô tả:** tải ảnh lên, xử lý và phục vụ qua đường dẫn công khai ổn định.
- **Trách nhiệm:** component Media (MediaAsset, MediaUsage); kiểm tra loại và kích thước (chỉ JPEG, PNG, WebP, GIF, tối đa 5 MB), nén và chuyển WebP, lưu vào RustFS, đường dẫn công khai ổn định, alt song ngữ; theo dõi ảnh đang dùng và chặn xóa ảnh đang dùng (ADR-009); điểm đăng ký/hủy đăng ký ảnh mà Content gọi khi lưu; màn hình A3 Media và `MediaUploader`.
- **Triển khai:** shared (thư mục Media trong `api`) cộng giao diện trong `admin`.
- **Ràng buộc:** sao lưu media ra R2 là việc hạ tầng (Infrastructure Design và Operation), không thuộc Unit này.

## U6 – u6-admin-content

- **Mô tả:** quản lý nội dung song ngữ trong admin, trừ blog.
- **Trách nhiệm:** endpoint ghi của Content cho Profile, Experience, Skill, Project, SitePage: slug duy nhất kể cả thùng rác (ADR-008), số phiên bản và từ chối lưu bản cũ (ADR-006), trạng thái nháp / đã xuất bản, xuất bản một ngôn ngữ kèm cảnh báo (ADR-007), xóa mềm và khôi phục (Project), làm mới cache public sau khi lưu, trích ảnh và đăng ký với Media; màn hình A1 Danh sách (Dự án, Kinh nghiệm, Kỹ năng) và A2 Trình sửa (Dự án, trang chính sách [Q2]), các điều khiển `BilingualEditor`, `SortableList` (kéo thả kinh nghiệm), trình sửa Markdown/MDX có xem trước, giữ bản nháp chưa lưu khi hết phiên; xử lý xung đột phiên bản ở giao diện.
- **Triển khai:** hai image `admin` và `api`.

## U7 – u7-blog

- **Mô tả:** blog song ngữ từ viết đến public ([Q4]).
- **Trách nhiệm:** endpoint ghi và đọc cho Post (slug, phiên bản, xóa mềm, trạng thái, `scheduledAt`); tác vụ định kỳ đưa bài tới lịch sang đã xuất bản và làm mới cache, RSS, sitemap tại thời điểm đó; màn hình admin A1 (danh sách Blog) và A2 (trình sửa bài, lịch xuất bản, trạng thái "đã đặt lịch"); màn hình P4 Danh sách blog và P5 Chi tiết bài (khối mã, MDX); RSS theo ngôn ngữ và mục blog trong `sitemap.xml`; hreflang cho blog.
- **Triển khai:** `web`, `admin`, `api`.

## U8 – u8-contact

- **Mô tả:** form liên hệ chống lạm dụng và inbox.
- **Trách nhiệm:** component Contact (ContactMessage); màn hình P7 Liên hệ và `ContactForm` (kiểm tra ở trình duyệt, widget Turnstile, giữ nội dung khi lỗi); API nhận tin: kiểm tra, xác minh Turnstile ở máy chủ, hash IP, giới hạn tần suất lớp thứ hai; màn hình A4 Tin nhắn (xem, đã đọc, xóa); tác vụ xóa tin sau 6 tháng.
- **Triển khai:** `web`, `admin`, `api`.

## U9 – u9-analytics

- **Mô tả:** bản ghi lượt tải CV và dashboard cơ bản.
- **Trách nhiệm:** component Analytics (CvDownload); nhận sự kiện "đã tải CV" từ Content và ghi bản ghi kèm ngôn ngữ và `utm_campaign` đã chuẩn hóa; tổng hợp dữ liệu Umami và bản ghi tải CV; màn hình A5 Dashboard (lượt xem, trang/bài xem nhiều, lượt tải CV, theo `utm_campaign`); tài liệu quy ước UTM (`utm_source=cv`, `utm_campaign=<slug-cong-ty>`).
- **Triển khai:** `admin` và `api`.

## U10 – u10-launch-readiness

- **Mô tả:** danh sách kiểm tra ra mắt và xác nhận của người duyệt ([Q1]).
- **Trách nhiệm:** component LaunchReadiness (LaunchApproval); tính từng mục (3 case study và 2 bài đã xuất bản đủ hai ngôn ngữ, CV PDF hai ngôn ngữ sinh được, trang chính sách đã xuất bản); màn hình A6 Kiểm tra ra mắt gồm nút chạy kiểm tra và nút xác nhận của người duyệt.
- **Triển khai:** `admin` và `api`.

## U11 – u11-site-branding

- **Mô tả:** chủ site tự cấu hình logo, giao diện (theme) và dòng bản quyền của cả Public site lẫn trang Admin từ một màn hình Cài đặt trong admin. Nâng hạng mục L3 "trang Cài đặt trong admin" của backlog.
- **Trách nhiệm:** thành phần SiteSettings (một bản ghi cài đặt duy nhất, có `version` và `If-Match`) gồm logo (chọn từ Media, có bản sáng/tối nếu cần), bộ màu / theme, dòng bản quyền song ngữ; endpoint đọc công khai cho Public site và endpoint ghi `RequireAdmin`; Public site (header, footer `SiteFooter`, design token) và AdminApp (sidebar, trang đăng nhập) đọc cài đặt thay cho giá trị gắn cứng; làm mới cache public sau khi lưu (≤ 10 giây, như NFR2); màn hình A7 Cài đặt giao diện có xem trước; giá trị mặc định chính là giao diện hiện tại để site không đổi khi chưa cấu hình.
- **Triển khai:** `web`, `admin`, `api`.
- **Ràng buộc:** không phá Lighthouse ≥ 95 và tương phản (axe) khi đổi theme; logo đi qua Media (U5) nên tuân theo ADR-009 (chặn xóa ảnh đang dùng).

## U12 – u12-cv-template

- **Mô tả:** admin chọn và cấu hình mẫu (template) CV dùng để sinh file PDF tải về.
- **Trách nhiệm:** mô hình mẫu CV (bố cục, màu nhấn, phông, thứ tự và việc bật/tắt từng mục) lưu trong cài đặt; `QuestPdfCvRenderer` đọc mẫu đang chọn thay cho bố cục cố định; màn hình A8 Mẫu CV trong admin có xem trước PDF theo từng ngôn ngữ và nút đặt mẫu đang dùng; vô hiệu hóa cache CV khi đổi mẫu (`CvContentFingerprint` tính cả mẫu); giữ nguyên URL tải CV, sự kiện "đã tải CV" và `utm_campaign`; mẫu mặc định = CV hiện tại.
- **Triển khai:** `admin` và `api`.
- **Ràng buộc:** CV tải về vẫn sinh được bằng cả hai ngôn ngữ và đạt kiểm tra CV của U10.

## U13 – u13-change-password

- **Mô tả:** admin tự đổi mật khẩu trong trang quản trị (độ ưu tiên thấp, làm cuối).
- **Trách nhiệm:** endpoint đổi mật khẩu `RequireAdmin` (yêu cầu mật khẩu hiện tại và mã 2FA hoặc mã khôi phục, theo chính sách mật khẩu của U4), áp dụng khóa tăng dần khi nhập sai mật khẩu hiện tại, thu hồi các phiên khác sau khi đổi, ghi SecurityEvent (không ghi mật khẩu vào log); màn hình đổi mật khẩu trong khung AdminApp; test bảo mật và E2E, module đăng nhập giữ sàn coverage ≥ 90%.
- **Triển khai:** `admin` và `api`.
- **Ràng buộc:** tuân thủ các rule NEVER về mật khẩu và khóa trong `project.md`; không làm lệnh đặt lại 2FA hiện có (ADR-005) bị ảnh hưởng.

## U14 – u14-home-bot-verify

- **Mô tả:** Public site yêu cầu xác minh bot của Cloudflare khi người dùng vào trang chủ, để chặn spam và bot. Thêm theo yêu cầu của chủ dự án ngày 2026-12-15; làm ngay sau U11, U12.
- **Trách nhiệm:** xác minh Cloudflare Turnstile (dùng lại site key, secret và cách xác minh phía máy chủ đã có ở U8) khi vào trang chủ; kết quả được ghi nhận bằng cookie hoặc token có hạn, ký bởi API, để các trang khác và lần tải sau không bị hỏi lại; chế độ xác minh ít cản trở (managed hoặc không hiển thị khi có thể); trạng thái lỗi và tải lại rõ ràng, song ngữ, đạt trợ năng; danh sách cho phép trình thu thập hợp lệ (Googlebot, Bingbot, trình xem trước liên kết) và các đường dẫn `/health`, `/sitemap.xml`, `robots.txt`, RSS để SEO và giám sát không bị chặn; cấu hình bật/tắt bằng biến môi trường; giữ nguyên Lighthouse ≥ 95.
- **Triển khai:** `web` và `api`.
- **Ràng buộc:** không ảnh hưởng Odoo `odoo-school`; secret Turnstile chỉ qua biến môi trường; Turnstile test key trong môi trường test và E2E.

## Điểm tích hợp cần lưu ý giữa các Unit

- **Phân quyền admin:** mọi endpoint quản trị từ U5 trở đi dùng chính sách `RequireAdmin` do U4 cung cấp. Vì vậy U5 phụ thuộc cả U4 (khác backlog ban đầu, nơi U5 chỉ phụ thuộc U2).
- **Đăng ký ảnh đang dùng:** U5 cung cấp điểm đăng ký và hủy đăng ký ảnh; Content (U6, U7) gọi khi lưu. Content không bắt buộc Media tồn tại ở U2 và U3.
- **Sự kiện đã tải CV:** U3 phát sự kiện ra một điểm mở rộng; U9 thêm bên nhận ghi CvDownload. Trước khi U9 xong, sự kiện không có bên nhận và việc tải CV vẫn hoạt động.

## Assumptions & Open Questions

### Assumptions

- Kind của U4 và U9 được ghi là `service`, và của U3, U6 là `ui`, theo phần chiếm ưu thế của Unit; các Unit đều gồm cả API và giao diện theo cắt dọc. Kind quyết định bộ tài liệu thiết kế của Construction và bạn xác nhận ở cổng duyệt. [assumption]
- Độ phức tạp S/M/L là ước lượng tương đối của bước này, không phải cam kết thời gian. [assumption]

### Open questions

- **OQ-UG1** Backlog gán "backup media ra ngoài VPS" cho U5; ở đây việc đó thuộc Infrastructure Design và Operation (ADR-010, ADR-011) nên không có trong trách nhiệm U5. Xác nhận ở cổng duyệt.
- **OQ-UG2** Hai điểm lớn của review Domain Design (thêm khóa phiên bản cho Profile, Experience, Skill; tác vụ xuất bản theo lịch kèm làm mới cache) được giao cho U6 và U7 và cần chốt ở Functional Design của hai Unit đó.
- **OQ-UG3** Cách đóng gói lệnh đặt lại 2FA (OQ-DD4) cần chốt trước Code Generation của U4.
- **OQ-UG5** (thêm 2026-12-15) U14: "Cloudflare Bot verify" là Turnstile trong ứng dụng (dùng lại U8) hay quy tắc WAF/Managed Challenge ở Cloudflare (không cần code)? Và trình thu thập tìm kiếm có được miễn xác minh không (ảnh hưởng SEO và Lighthouse)? Chốt ở Requirements Analysis của U14; mặc định giả định là Turnstile trong ứng dụng cộng danh sách cho phép trình thu thập hợp lệ.
- **OQ-UG4** (thêm 2026-12-15) U11–U13 do chủ dự án yêu cầu sau khi U6 xong; phạm vi chi tiết (theme là bảng màu có sẵn hay màu tùy chọn; mẫu CV là tập bố cục dựng sẵn hay nhiều tham số hơn) chốt ở Requirements Analysis của từng Unit.

## Sources

- `inception/domain-design/components.md`
- `inception/domain-design/decisions.md`
- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/refined-mockups/mockups.md`
- `inception/refined-mockups/interaction-spec.md`
- `inception/practices-discovery/team-practices.md`
- `docs/ideation/scope-definition/intent-backlog.md`
- `inception/units-generation/units-generation-questions.md` ([Q1]–[Q4])
