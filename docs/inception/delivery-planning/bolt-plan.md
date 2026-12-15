# Bolt Plan – Portfolio cá nhân

Đầu vào: `unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md`, `components.md`, `requirements.md`, `stories.md`, `mockups.md`, `team-practices.md` và [Q1]–[Q5] trong `delivery-planning-questions.md`.

**Bolt** là một lượt xây một phần của công việc, kết thúc bằng thứ chạy được và kiểm chứng được. Theo [Q3], mỗi Bolt đúng bằng một Unit of Work (phần việc có nhánh riêng `unit/<tên>`, một Pull Request và một checkpoint). **Walking skeleton** là lát cắt mỏng đầu tiên chạy xuyên suốt toàn bộ stack; ở đây là Bolt 1. Xây tuần tự từng Bolt (team-practices); thứ tự dưới đây là kết quả chấm WSJF trong phạm vi các thứ tự mà đồ thị phụ thuộc cho phép (xem `risk-and-sequencing-rationale.md`).

## Thứ tự các Bolt

| Bolt | Unit | Directory | Phụ thuộc (phải xong trước) | Độ phức tạp | Điểm WSJF |
|---|---|---|---|---|---|
| 1 | U1 | u1-skeleton | – | M | 7,7 |
| 2 | U2 | u2-content-api | U1 | M | 6,7 |
| 3 | U3 | u3-public-site | U2 | L | 4,0 |
| 4 | U4 | u4-auth-admin-shell | U2 | L | 3,6 |
| 5 | U8 | u8-contact | U3, U4 | M | 5,3 |
| 6 | U5 | u5-media | U2, U4 | M | 4,7 |
| 7 | U6 | u6-admin-content | U4, U5 | L | 3,4 |
| 8 | U11 | u11-site-branding | U3, U5, U6 | M | chủ dự án yêu cầu |
| 9 | U12 | u12-cv-template | U6, U11 | M | chủ dự án yêu cầu |
| 10 | U14 | u14-home-bot-verify | U3, U8 | S | chủ dự án yêu cầu |
| 11 | U7 | u7-blog | U3, U6 | L | 2,8 |
| 12 | U10 | u10-launch-readiness | U6, U7 | S | 14,0 |
| 13 | U9 | u9-analytics | U3, U4 | M | 2,7 |
| 14 | U13 | u13-change-password | U4 | S | ưu tiên thấp, làm cuối |

Thứ tự này là một thứ tự topo hợp lệ của đồ thị: mọi Bolt đứng sau các Bolt mà nó phụ thuộc. Điểm lệch so với thứ tự "theo số Unit" được giải thích ở `risk-and-sequencing-rationale.md`: U8 đứng trước U5 và U6 (đã có đăng nhập và trang public, form liên hệ là giá trị rõ ràng cho nhà tuyển dụng và không cần Media), U10 đứng trước U9 (U10 chặn việc ra mắt; U9 chỉ là dashboard).

## Bolt 1 – U1 u1-skeleton (walking skeleton)

- **Walking skeleton:** có. Chứng minh các điểm tích hợp: monorepo, Docker Compose không publish port, web tĩnh gọi được API, API nối PostgreSQL 17 qua EF Core và migrator, log về Seq, `ci.yml` và khung kiểm thử.
- **Definition of Done:** `pwsh -File scripts/verify.ps1` xanh (build `-warnaserror`, `dotnet test`, lint, typecheck, test của UI); `docker compose up` thành công cục bộ; API `/health` trả 200; trang chủ hiển thị; gói design token dùng chung có mặt; không có port nào được publish.
- **Confidence hypothesis:** mọi thành phần của stack nối được với nhau trên máy dev Windows và Docker Desktop, và khung kiểm thử (Testcontainers, Vitest, Playwright) chạy được trước khi có code nghiệp vụ.
- **Demo dự kiến:** chạy `docker compose up`, mở trang chủ, gọi `/health` và thấy 200, chạy `verify.ps1` xanh.
- **Mob:** chủ dự án cộng AI (xem `team-allocation.md`). Checkpoint skeleton do chủ dự án duyệt; chưa deploy lên VPS.

## Bolt 2 – U2 u2-content-api

- **Walking skeleton:** không.
- **Definition of Done:** thực thể Content (Profile, Experience, Skill, Project, Post, SitePage) với hai bản ngôn ngữ; migration chạy được bằng migrator; dữ liệu mẫu song ngữ; API đọc `/api/public/*` chỉ trả nội dung đã xuất bản và tới lịch; coverage backend ≥ 80%; hợp đồng C1 khớp OpenAPI.
- **Confidence hypothesis:** mô hình dữ liệu song ngữ và quy tắc hiển thị bản thiếu ngôn ngữ đủ cho mọi trang public mà không phải đổi schema sau này.
- **Demo dự kiến:** gọi API trả dự án và hồ sơ ở cả `vi` lẫn `en`; bản chưa xuất bản không xuất hiện.

## Bolt 3 – U3 u3-public-site

- **Walking skeleton:** không (nhưng là điểm dừng tạm đầu tiên: U1–U3 là một site xem được, xem [Q5]).
- **Definition of Done:** P1, P2, P3, P6, P8, P9 chạy ở cả hai ngôn ngữ; `HeaderControls`, `CvDownloadButton`; CV PDF hai ngôn ngữ sinh được; sitemap và robots; `IRevalidationNotifier` gắn bản gọi thật tới `/internal/revalidate`; Lighthouse ≥ 95 (kể cả Accessibility) và axe không lỗi nghiêm trọng; coverage UI và backend ≥ 80%.
- **Confidence hypothesis:** nội dung đổi hiện trên trang trong ≤ 10 giây (NFR2) và Lighthouse ≥ 95 đạt được với ISR cộng làm mới theo yêu cầu.
- **Demo dự kiến:** mở site cục bộ, đổi ngôn ngữ và giao diện sáng/tối, tải CV PDF, đổi dữ liệu mẫu và thấy trang cập nhật.

## Bolt 4 – U4 u4-auth-admin-shell

- **Walking skeleton:** không.
- **Definition of Done:** Identity đầy đủ; lệnh seed admin; thiết lập 2FA và 10 mã khôi phục; khóa tăng dần; phiên 8 giờ không hoạt động; lệnh đặt lại 2FA (cách đóng gói chốt trước Code Generation, OQ-UG3); `RequireAdmin`; A0 và khung AdminApp (responsive từ 360 px); coverage ≥ 80%.
- **Confidence hypothesis:** luồng đăng nhập hai bước và khóa tài khoản hoạt động đúng và không lộ trạng thái tài khoản; các Unit sau cắm được vào khung admin.
- **Demo dự kiến:** đăng nhập admin bằng mật khẩu và mã 2FA, thử sai 5 lần thấy bị khóa, đăng xuất và hết phiên.

## Bolt 5 – U8 u8-contact

- **Walking skeleton:** không.
- **Definition of Done:** P7 và `ContactForm` (Turnstile ở trình duyệt và máy chủ, giữ nội dung khi lỗi); API C2 với hash IP và giới hạn tần suất; A4 Tin nhắn (xem, đã đọc, xóa); xóa tin sau 6 tháng; coverage ≥ 80%.
- **Confidence hypothesis:** form chống được spam cơ bản mà không chặn nhà tuyển dụng thật, và kênh liên hệ tới được hộp thư admin.
- **Demo dự kiến:** gửi tin từ trang public (Turnstile test key), thấy tin trong inbox admin, thử vượt giới hạn tần suất.

## Bolt 6 – U5 u5-media

- **Walking skeleton:** không.
- **Definition of Done:** tải ảnh lên với kiểm tra loại và kích thước (≤ 5 MB), nén và chuyển WebP, lưu RustFS, `publicPath` ổn định, alt song ngữ; theo dõi ảnh đang dùng và chặn xóa (C9); A3 và `MediaUploader`; coverage ≥ 80%.
- **Confidence hypothesis:** RustFS (bản 1.0 còn mới, R3) lưu và phục vụ ảnh ổn định qua S3 API chuẩn.
- **Demo dự kiến:** tải một ảnh, thấy đường dẫn công khai hoạt động, thử xóa ảnh đang dùng và bị chặn.

## Bolt 7 – U6 u6-admin-content

- **Walking skeleton:** không.
- **Definition of Done:** endpoint ghi C5 cho Profile, Experience, Skill, Project, SitePage (slug duy nhất kể cả thùng rác, `If-Match`, xuất bản một ngôn ngữ kèm cảnh báo, xóa mềm và khôi phục dự án); A1 và A2; `BilingualEditor`, `SortableList`; xử lý xung đột phiên bản; làm mới cache sau khi lưu; Functional Design chốt `version` cho Profile, Experience, Skill (OQ-UG2); coverage ≥ 80%.
- **Confidence hypothesis:** chủ site tự viết và xuất bản nội dung song ngữ từ admin mà không cần chạm vào code hay cơ sở dữ liệu.
- **Demo dự kiến:** tạo và xuất bản một dự án hai ngôn ngữ trong admin, thấy trang public đổi trong ≤ 10 giây, tạo xung đột phiên bản và xử lý.

## Bolt 8 – U11 u11-site-branding

- **Walking skeleton:** không. Thêm ngày 2026-12-15 theo yêu cầu của chủ dự án; xếp trước U7 vì không phụ thuộc Blog và ảnh hưởng cả hai site.
- **Definition of Done:** thực thể SiteSettings (logo, theme, bản quyền song ngữ, `version`); API đọc công khai và ghi `RequireAdmin`; Public site và AdminApp đọc cài đặt (mặc định = giao diện hiện tại); A7 Cài đặt giao diện có xem trước; đổi cài đặt hiện trên public trong ≤ 10 giây; Lighthouse ≥ 95 và axe không lỗi nghiêm trọng với theme mặc định; coverage ≥ 80%.
- **Confidence hypothesis:** chủ site đổi logo, theme và bản quyền cho cả hai site mà không sửa code, và design token hiện có đủ để đổi theme không vỡ giao diện.
- **Demo dự kiến:** tải logo mới, đổi theme và dòng bản quyền, thấy Public site và trang Admin cập nhật; xóa cấu hình thì quay về mặc định.

## Bolt 9 – U12 u12-cv-template

- **Walking skeleton:** không. Thêm ngày 2026-12-15 theo yêu cầu của chủ dự án.
- **Definition of Done:** mẫu CV cấu hình được lưu trong cài đặt; `QuestPdfCvRenderer` dùng mẫu đang chọn cho cả `vi` và `en`; A8 Mẫu CV có xem trước PDF; đổi mẫu làm mới CV tải về; URL tải CV, sự kiện "đã tải CV" và `utm_campaign` không đổi; coverage ≥ 80%.
- **Confidence hypothesis:** một tập tham số mẫu nhỏ đủ để chủ site có CV khác nhau mà vẫn sinh PDF ổn định bằng QuestPDF.
- **Demo dự kiến:** chọn mẫu khác trong admin, xem trước, tải CV từ trang public và thấy bố cục mới ở cả hai ngôn ngữ.

## Bolt 10 – U14 u14-home-bot-verify

- **Walking skeleton:** không. Thêm ngày 2026-12-15 theo yêu cầu của chủ dự án; làm ngay sau U11, U12 và trước U7.
- **Definition of Done:** Turnstile xác minh khi vào trang chủ, ghi nhận bằng token/cookie có hạn do API ký; trình thu thập hợp lệ và các đường dẫn kỹ thuật (`/health`, sitemap, robots, RSS) không bị chặn; lỗi xác minh có thông báo song ngữ và tải lại được; bật/tắt bằng biến môi trường; test key trong E2E; Lighthouse ≥ 95 và axe không lỗi nghiêm trọng; coverage ≥ 80%.
- **Confidence hypothesis:** chặn được bot và spam ở cửa vào mà không làm khó nhà tuyển dụng thật và không làm hỏng SEO.
- **Demo dự kiến:** mở trang chủ ở phiên mới thấy xác minh, qua xác minh thì vào site; thử token sai hoặc hết hạn bị yêu cầu lại; Googlebot giả lập không bị chặn.

## Bolt 11 – U7 u7-blog

- **Walking skeleton:** không.
- **Definition of Done:** API và admin cho Post (slug, phiên bản, xóa mềm, `scheduledAt`); tác vụ xuất bản theo lịch (C15) với tần suất quét đã chốt; A1 danh sách Blog và A2 trình sửa bài; P4 và P5 (khối mã, MDX); RSS theo ngôn ngữ, mục blog trong sitemap, hreflang; coverage ≥ 80%.
- **Confidence hypothesis:** bài đặt lịch tự xuất bản đúng giờ và hiện trên trang, RSS và sitemap trong ≤ 10 giây.
- **Demo dự kiến:** đặt lịch một bài sau vài phút, thấy tác vụ xuất bản và trang cập nhật, RSS có bài mới.

## Bolt 12 – U10 u10-launch-readiness

- **Walking skeleton:** không.
- **Definition of Done:** tính từng mục checklist (3 case study và 2 bài xuất bản đủ hai ngôn ngữ, CV PDF hai ngôn ngữ, trang chính sách đã xuất bản); A6 với nút chạy kiểm tra và nút xác nhận của người duyệt; `409 checklist_incomplete` khi chưa đủ; coverage ≥ 80%.
- **Confidence hypothesis:** có một cổng khách quan để biết khi nào đủ điều kiện ra mắt, không dựa vào cảm giác.
- **Demo dự kiến:** chạy kiểm tra thấy các mục Thiếu, xuất bản thêm nội dung, chạy lại và xác nhận.

## Bolt 13 – U9 u9-analytics

- **Walking skeleton:** không.
- **Definition of Done:** nhận sự kiện "đã tải CV" (C11) và ghi CvDownload kèm ngôn ngữ và `utm_campaign` chuẩn hóa; A5 Dashboard (lượt xem, trang xem nhiều, lượt tải CV, theo `utm_campaign`); suy giảm đúng khi Umami không trả lời (C13); tài liệu quy ước UTM; coverage ≥ 80%.
- **Confidence hypothesis:** chủ site đo được CV nào dẫn tới lượt xem, và dashboard vẫn dùng được khi Umami lỗi.
- **Demo dự kiến:** tải CV với `utm_campaign` thử, thấy dòng mới trên dashboard; tắt Umami và thấy cờ `degraded`.

## Bolt 14 – U13 u13-change-password

- **Walking skeleton:** không. Thêm ngày 2026-12-15; độ ưu tiên thấp, làm sau mọi Unit còn lại.
- **Definition of Done:** endpoint đổi mật khẩu `RequireAdmin` (mật khẩu hiện tại + 2FA, khóa tăng dần khi sai, thu hồi phiên khác, SecurityEvent không chứa bí mật); màn hình đổi mật khẩu trong AdminApp; test bảo mật API và E2E Playwright; module đăng nhập coverage ≥ 90%.
- **Confidence hypothesis:** đổi mật khẩu không tạo đường vòng qua khóa tài khoản hay 2FA.
- **Demo dự kiến:** đổi mật khẩu, thấy phiên khác bị thu hồi, đăng nhập bằng mật khẩu mới; thử mật khẩu hiện tại sai nhiều lần thì bị khóa.

## Sau Bolt 14 (ngoài Construction)

Workflow CI/CD, backup, uptime, tài liệu khôi phục và deploy thật đầu tiên (kể cả chuyển route apex `tienanh2709.id.vn`) thuộc các stage pipeline và giai đoạn Operation, theo các story `Deferred` trong `unit-of-work-story-map.md` và team-practices.

## Kiểm tra với đồ thị phụ thuộc

- Thứ tự trên là một thứ tự topo hợp lệ: Bolt 3 (U3) sau Bolt 2 (U2); Bolt 5 (U8) sau U3 và U4; Bolt 6 (U5) sau U2 và U4; Bolt 7 (U6) sau U4 và U5; Bolt 8 (U11) sau U3, U5 và U6; Bolt 9 (U12) sau U6 và U11; Bolt 10 (U14) sau U3 và U8; Bolt 11 (U7) sau U3 và U6; Bolt 12 (U10) sau U6 và U7; Bolt 13 (U9) sau U3 và U4; Bolt 14 (U13) sau U4.
- Walking skeleton: Unit đầu tiên theo đồ thị là U1, đúng với Bolt 1 và đúng thứ tự engine sẽ dựng. Kế hoạch này không đổi thứ tự engine chọn; khi bắt đầu mỗi Unit, chủ dự án nêu Unit kế tiếp theo bảng này.

## Assumptions & Open Questions

### Assumptions

- Độ phức tạp S/M/L lấy từ `unit-of-work.md`; điểm WSJF là ước lượng chủ quan của bước này, không phải cam kết thời gian. [assumption]
- Lệnh kiểm tra mỗi Unit sẽ là `pwsh -File scripts/verify.ps1`; script chưa tồn tại và được U1 tạo, nên lần chạy đầu tiên là checkpoint của U1. [assumption]

### Open questions

- Tần suất quét xuất bản theo lịch (Bolt 11) và cách đóng gói lệnh đặt lại 2FA (Bolt 4) còn mở, chốt trước Code Generation của Unit tương ứng (OQ-UG3 và bảng câu hỏi mở của `contract-summary.md`).
- Thời gian thực tế của mỗi Bolt được hiệu chỉnh sau Bolt 1 (giả định A3 trong RAID log chưa kiểm chứng).

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/units-generation/unit-of-work-story-map.md`
- `inception/contract-design/contract-summary.md`
- `inception/domain-design/components.md`
- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/refined-mockups/mockups.md`
- `inception/practices-discovery/team-practices.md`
- `inception/delivery-planning/delivery-planning-questions.md` ([Q1]–[Q5])
