# Requirements – Đăng nhập admin và khung admin (U4)

Đầu vào: `ideation/intent-capture/intent-statement.md`, `ideation/scope-definition/scope-document.md`, `ideation/rough-mockups/wireframes.md`, `ideation/rough-mockups/user-flow.md`, `ideation/approval-handoff/initiative-brief.md`, `inception/reverse-engineering/developer-scan.md` (codekb: `business-overview.md`, `architecture.md`, `code-structure.md`), `inception/practices-discovery/team-practices.md`, và 5 câu trả lời trong `requirements-analysis-questions.md` (viết tắt `[Q1]`–`[Q5]`). Những gì đã chốt ở bước trước được dùng lại, không hỏi lại.

## Intent analysis

- **Mục tiêu**: chủ site đăng nhập an toàn vào admin bằng mật khẩu và mã 2FA (TOTP), có 10 mã khôi phục, khóa tài khoản khi sai nhiều lần, phiên có hạn, và một khung admin song ngữ làm nền cho các Unit nội dung sau. (intent-statement; scope-document)
- **Người dùng**: chủ site, là admin duy nhất. (business-overview)
- **Hiện trạng**: API và admin chưa có cơ chế đăng nhập nào; `ErrorCodes` đã dành sẵn các mã `invalid_credentials`, `account_locked`, `invalid_code`, `session_expired`, `unauthenticated`, `forbidden`; container API chạy `read_only` (chỉ `/tmp` ghi được); admin là bản fork của shadcn-admin. (developer-scan; architecture; code-structure)
- **Phạm vi**: scope `feature`, Unit U4 trên nhánh `unit/u4-auth-admin-shell`. Cloudflare Access vẫn là lớp bảo vệ thứ nhất; đăng nhập của ứng dụng là lớp thứ hai. (scope-document)
- **Độ phức tạp**: vừa; rủi ro chính là bảo mật (khóa, phiên, bí mật) và chỗ lưu khóa trên container chỉ đọc.

## Functional Requirements

### FR1 – Tài khoản admin

- **FR1.1** Chỉ có một tài khoản admin, tạo bằng lệnh seed chạy trên VPS; email đăng nhập và mật khẩu khởi tạo truyền qua biến môi trường, không lưu trong repo, ảnh Docker hay log. (initiative-brief; project.md)
- **FR1.2** Mật khẩu được lưu dưới dạng hash có salt bằng thuật toán băm mật khẩu chuẩn; không lưu mật khẩu rõ. [assumption]
- **FR1.3** Không có màn hình đổi mật khẩu; muốn đổi mật khẩu thì chạy lại lệnh seed với mật khẩu mới. [Q4]
- **FR1.4** Không có đăng ký tài khoản, quên mật khẩu qua email, hay nhiều người dùng. (intent-statement)

### FR2 – Đăng nhập bằng mật khẩu (bước 1)

- **FR2.1** Màn hình đăng nhập là một thẻ hai bước: bước 1 nhập email và mật khẩu; email so khớp không phân biệt hoa thường. (wireframes L1) (wireframes L1; Rough Mockups Q5)
- **FR2.2** Sai email hoặc sai mật khẩu đều trả cùng một thông báo chung `invalid_credentials`, không cho biết trường nào sai. (wireframes; ErrorCodes)
- **FR2.3** Đúng mật khẩu và tài khoản đã bật 2FA thì chuyển sang bước 2; chưa tạo phiên đầy đủ cho tới khi bước 2 qua. (user-flow)
- **FR2.4** Đúng mật khẩu nhưng tài khoản chưa bật 2FA thì chuyển thẳng sang thiết lập 2FA (FR4), không tạo phiên đầy đủ. (user-flow)

### FR3 – Xác thực hai bước khi đăng nhập (bước 2)

- **FR3.1** Bước 2 nhận mã TOTP 6 chữ số, chu kỳ 30 giây, chấp nhận lệch ±1 chu kỳ. [assumption]
- **FR3.2** Một mã TOTP đã dùng thành công không dùng lại được trong cùng cửa sổ thời gian (chống phát lại). [assumption]
- **FR3.3** Ở bước 2, người dùng có thể nhập một mã khôi phục thay cho mã TOTP (FR5). (wireframes L2)
- **FR3.4** Mã sai trả `invalid_code`; mã đúng tạo phiên (FR7) và đưa người dùng vào trang chủ admin. (ErrorCodes; user-flow)

### FR4 – Thiết lập 2FA lần đầu

- **FR4.1** Thiết lập gồm 3 bước: (1) quét mã QR hoặc nhập khóa bí mật vào ứng dụng xác thực, (2) nhập một mã TOTP để xác nhận, (3) hiện 10 mã khôi phục kèm ô tick bắt buộc "đã lưu mã". (wireframes L3; Rough Mockups Q6)
- **FR4.2** 2FA chỉ có hiệu lực khi người dùng hoàn tất bước 3; nếu bỏ giữa chừng, lần đăng nhập sau thiết lập lại từ đầu với khóa bí mật mới. (Rough Mockups review R-01)
- **FR4.3** Khóa bí mật TOTP được lưu mã hóa; khóa mã hóa lấy từ biến môi trường, không nằm trong repo hay ảnh Docker. (project.md; Forbidden 2026-12-09)

### FR5 – Mã khôi phục

- **FR5.1** Có 10 mã khôi phục, mỗi mã dùng đúng một lần, lưu dưới dạng hash; chỉ hiện ở dạng rõ một lần lúc tạo. (scope-document; earlier-intent FR5.3)
- **FR5.2** Sau khi dùng mã khôi phục để đăng nhập, màn hình admin báo số mã còn lại; khi còn ≤ 2 mã thì cảnh báo nổi bật. (wireframes; Rough Mockups Q4)
- **FR5.3** Khi hết mã khôi phục và mất ứng dụng xác thực, chủ site khôi phục bằng lệnh đặt lại 2FA trên VPS (FR10.2). (Rough Mockups review R-02; [Q3])

### FR6 – Khóa tài khoản

- **FR6.1** Sau 5 lần sai liên tiếp thì tài khoản bị khóa cố định 60 phút; đăng nhập đúng (qua cả hai bước) đặt lại bộ đếm về 0. [Q1]
- **FR6.2** Một bộ đếm lỗi dùng chung cho mật khẩu sai và mã bước 2 sai (TOTP hoặc mã khôi phục). [Q2]
- **FR6.3** Khi đang bị khóa, API trả `account_locked` (HTTP 423) kèm `Retry-After`; màn hình hiện rõ tài khoản đang bị khóa và giờ mở khóa dạng HH:mm. [Q1]; (Rough Mockups Q8; contract C4)
- **FR6.6** Khi đang bị khóa, mọi lần thử đăng nhập (kể cả mật khẩu đúng) bị từ chối với `account_locked` và không làm thay đổi thời điểm mở khóa. [assumption]
- **FR6.7** Sau khi hết 60 phút, bộ đếm lỗi đặt lại về 0. [assumption]
- **FR6.8** Mã TOTP sai ở bước xác nhận của thiết lập 2FA cũng tính vào bộ đếm dùng chung; email không tồn tại không tạo bộ đếm riêng (chỉ có một tài khoản) và trả cùng `invalid_credentials`. [assumption]
- **FR6.9** Giữa bước 1 và bước 2 (hoặc thiết lập 2FA), trạng thái chờ có hiệu lực tối đa 5 phút cho bước 2 đăng nhập và 15 phút cho thiết lập 2FA (hạn tuyệt đối từ lúc qua bước 1) và chỉ dùng cho một lần đăng nhập; hết hạn thì quay về bước 1. Hạn 15 phút do chủ site chọn ở Domain Design [Q4].
- **FR6.4** Mỗi lần khóa ghi một SecurityEvent (không kèm mật khẩu hay mã). [assumption]
- **FR6.5** Quyết định này thay phần ADR-004 cũ (khóa lũy tiến, không lộ trạng thái khóa); ADR-004 được sửa ở Domain Design. [Q1]

### FR7 – Phiên và đăng xuất

- **FR7.1** Phiên hết hạn sau 8 giờ không hoạt động, và tối đa 7 ngày kể từ lúc đăng nhập. (earlier-intent FR5.4)
- **FR7.2** Phiên lưu bằng cookie `HttpOnly`, `Secure`, `SameSite`; có bảo vệ chống CSRF cho request thay đổi dữ liệu. [assumption]
- **FR7.3** Đăng xuất hủy phiên phía máy chủ rồi chuyển về màn hình đăng nhập. (user-flow)
- **FR7.4** Phiên hết hạn khi đang dùng thì lần gọi API kế tiếp trả `session_expired` hoặc `unauthenticated`; admin chuyển về đăng nhập, sau khi đăng nhập lại vào trang chủ admin. (Rough Mockups Q7)
- **FR7.5** Khôi phục nội dung nháp chưa lưu sau khi phiên hết hạn (FR5.5 của intent trước) thuộc các Unit nội dung, không thuộc U4. (scope-document)

### FR8 – Khung admin

- **FR8.1** Sau đăng nhập, admin hiện khung gồm thanh bên 8 mục; mục chưa có chức năng hiển thị mờ, không bấm được; trang chủ admin là trang chào có tên tài khoản, trạng thái bảo mật (2FA đã bật, số mã khôi phục còn lại) và dòng cảnh báo mã khôi phục; header có logo, nút ngôn ngữ, nút sáng/tối và menu tài khoản (có Đăng xuất); khi tải thông tin lỗi thì hiện thông báo và nút Thử lại. (wireframes H1; Rough Mockups Q3)
- **FR8.2** Mọi trang admin trừ đăng nhập yêu cầu phiên hợp lệ; không có phiên thì chuyển về đăng nhập. (user-flow)
- **FR8.3** Admin ưu tiên desktop; màn hình đăng nhập dùng được ở chiều rộng 360 px trở lên, khung admin ở 1024 px trở lên. Giao diện có chế độ sáng/tối theo hệ điều hành và nút chuyển. (wireframes L1; H1)

### FR9 – Ngôn ngữ admin

- **FR9.1** Admin song ngữ Việt/Anh. (Rough Mockups Q2)
- **FR9.2** Ngôn ngữ mặc định theo trình duyệt (Việt hoặc Anh, ngôn ngữ khác thì Anh); lựa chọn của người dùng được nhớ trong trình duyệt. [Q5]
- **FR9.3** API trả mã lỗi ổn định; admin tự dịch thông báo theo mã lỗi. (Rough Mockups review R-04)

### FR10 – Lệnh vận hành trên VPS

- **FR10.1** Lệnh seed tạo hoặc cập nhật tài khoản admin từ biến môi trường; chạy lại thì đổi mật khẩu và giữ nguyên 2FA. [Q3]; [Q4]
- **FR10.2** Lệnh đặt lại 2FA xóa khóa TOTP và mã khôi phục, buộc thiết lập lại ở lần đăng nhập kế tiếp (ADR-005). [Q3]
- **FR10.3** Cả hai lệnh chạy qua Docker Compose trên VPS, không publish port và không ảnh hưởng Odoo `odoo-school`. (project.md)

### FR11 – Giới hạn tần suất

- **FR11.1** Các endpoint đăng nhập có giới hạn tần suất theo IP (lấy từ header Cloudflare đã tin cậy): tối đa 10 request/phút/IP cho mỗi endpoint đăng nhập, vượt thì trả HTTP 429 mã `rate_limited` kèm `Retry-After`; ngưỡng đặt trong config như các policy hiện có để test được. (architecture; developer-scan) [assumption]

## Non-Functional Requirements

- **NFR1 – Bảo mật bí mật**: không ghi khóa mã hóa TOTP, khóa ký cookie hay mật khẩu admin ban đầu vào repo, ảnh Docker hay CSDL ở dạng rõ; cấp qua biến môi trường. (project.md; Forbidden 2026-12-09)
- **NFR2 – Quyền riêng tư log**: không ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên hay cookie vào log, audit hay Seq. (project.md; Forbidden 2026-12-09)
- **NFR3 – Khóa ký/mã hóa trên container chỉ đọc**: nơi lưu key ring (DB, volume hoặc biến môi trường) phải hoạt động khi container API `read_only`; chốt ở Domain Design/Infrastructure Design. (developer-scan)
- **NFR4 – Độ phủ test**: ≥ 90% line coverage cho các module đăng nhập (tài khoản, TOTP, mã khôi phục, khóa, phiên); ≥ 80% cho phần còn lại của backend và UI; `scripts/checks/coverage.ps1` phải được mở rộng để kiểm tra ngưỡng 90%. (team-practices)
- **NFR5 – E2E đăng nhập**: Playwright bao các luồng mật khẩu, TOTP, mã khôi phục và khóa sau 5 lần sai, dùng khóa TOTP cố định trong môi trường test; kèm test API về khóa, giới hạn tần suất và cờ cookie. (team-practices)
- **NFR6 – Chất lượng mã**: `pwsh -File scripts/verify.ps1` xanh trước khi đề nghị duyệt; build `-warnaserror`, lock file NuGet, CSP của admin giữ đúng như test `container-files.test.ts`. (team-practices; developer-scan)
- **NFR7 – Trợ năng**: không có lỗi a11y nghiêm trọng (axe) ở các màn hình đăng nhập và khung admin; Lighthouse Accessibility ≥ 95 cho trang đăng nhập. (team-practices)
- **NFR8 – Tương thích ngược**: migration thêm bảng tài khoản/phiên phải tương thích ngược để rollback được. (team-practices)
- **NFR9 – Tài nguyên**: không thêm dịch vụ mới ngoài Docker Compose hiện có; không dùng AWS. (project.md)

## Constraints

- Một người phát triển, dưới 5 giờ/tuần; AI không tự commit/push. (project.md)
- Stack đã chốt: .NET 10 Minimal API, EF Core, PostgreSQL, Vite + React (admin), Docker Compose, Cloudflare Tunnel/Access, GitHub Actions. (technical-environment)
- Không publish port; không commit secret; không ảnh hưởng Odoo `odoo-school`. (project.md)

## Assumptions & Open Questions

### Assumptions

Các mục dưới đây là mặc định thiết kế của AI, chưa hỏi chủ site; "Looks correct" ở bước tổng hợp chỉ xác nhận Q1–Q5. Xác nhận lại ở User Stories hoặc Domain Design.

- [assumption] FR1.2: mật khẩu băm có salt bằng thuật toán chuẩn (chọn ở Domain Design).
- [assumption] FR3.1, FR3.2: TOTP 6 chữ số, 30 giây, ±1 chu kỳ, chống phát lại.
- [assumption] FR6.4, FR6.6–FR6.9: SecurityEvent khi khóa; xử lý khi đang khóa; đặt lại bộ đếm; chờ giữa các bước 5 phút (bước 2) và 15 phút (thiết lập 2FA).
- [assumption] FR7.2: cookie `HttpOnly`/`Secure`/`SameSite`, chống CSRF; giá trị `SameSite` và việc tạo phiên mới sau đăng nhập (chống session fixation) chốt ở Domain Design.
- [assumption] FR11.1: ngưỡng 10 request/phút/IP.
- Một tài khoản chỉ có một phiên hoạt động hay nhiều phiên đồng thời: chưa chốt, mặc định cho phép nhiều phiên. [assumption]

### Open questions

- **OQ0** Định dạng mã khôi phục và chính sách độ mạnh mật khẩu của lệnh seed: chốt ở Functional Design.
- **OQ1** Admin gọi API cùng origin hay khác origin (CORS, cookie `SameSite`): chốt ở Domain Design/Contract Design.
- **OQ2** Nơi lưu key ring cho cookie và mã hóa TOTP trên container API chỉ đọc: chốt ở Infrastructure Design (NFR3).
- **OQ3** Công cụ đo coverage 90% riêng cho module đăng nhập: chốt ở Code Generation/Build and Test (NFR4).

## Out of scope

- Màn hình đổi mật khẩu, quên mật khẩu qua email, nhiều người dùng, đăng nhập mạng xã hội. [Q4]; (intent-statement)
- Nội dung và chức năng các mục admin (bài viết, dự án, tin nhắn…): các Unit sau. (scope-document)
- Khôi phục nội dung nháp sau hết phiên (FR7.5). (scope-document)
- Khóa lũy tiến theo thời gian (đã thay bằng khóa cố định 60 phút). [Q1]

## Sources

- `ideation/intent-capture/intent-statement.md`
- `ideation/scope-definition/scope-document.md`
- `ideation/rough-mockups/wireframes.md`
- `ideation/rough-mockups/user-flow.md`
- `ideation/approval-handoff/initiative-brief.md`
- `inception/reverse-engineering/developer-scan.md`
- `aidlc/spaces/default/codekb/portfolio-platform/business-overview.md`
- `aidlc/spaces/default/codekb/portfolio-platform/architecture.md`
- `aidlc/spaces/default/codekb/portfolio-platform/code-structure.md`
- `inception/practices-discovery/team-practices.md`
- `inception/requirements-analysis/requirements-analysis-questions.md` ([Q1]–[Q5])
