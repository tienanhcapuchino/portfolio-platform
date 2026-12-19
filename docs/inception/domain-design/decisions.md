# Architecture Decisions – Portfolio cá nhân

Đầu vào: `requirements.md`, `stories.md`, `team-practices.md`, `components.md` (cùng thư mục), `domain-design-questions.md` ([Q1]–[Q11]) và `docs/ideation/feasibility/constraint-register.md` (C-T6). Mỗi ADR có Context, Decision, Consequences, Alternatives Rejected và nêu tác động bảo mật hoặc quyền riêng tư khi có. Ngày ghi nhận: 2026-12-02.

## ADR-001: Chia hệ thống thành tám component

## Status: Accepted

- **Context** — Cần ranh giới để Units Generation gom thành Unit (U2–U9) và để mỗi thực thể có đúng một chủ sở hữu. Hệ thống có hai ứng dụng giao diện (Next.js, Vite + React), dữ liệu có vòng đời rất khác nhau (nội dung xuất bản, ảnh, tin nhắn tự xóa sau 6 tháng, phiên đăng nhập) và một người làm dưới 5 giờ mỗi tuần, nên ranh giới phải đủ rõ mà không thừa. [Q1]
- **Decision** — Tám component: PublicSite, AdminApp, và sáu component backend Content (gồm sinh CV PDF), Identity, Media, Contact, Analytics, LaunchReadiness. Đồ thị gọi giữa chúng không có vòng; Identity không gọi component nào.
- **Consequences** — Tích cực: mỗi Unit có ranh giới tự nhiên, thay đổi ở nội dung không chạm tới xác thực hay tin nhắn; thực thể dữ liệu cá nhân (Contact) tách khỏi nội dung. Tiêu cực: nhiều khối hơn để cài đặt và kiểm thử; năm component backend gọi Identity nên Identity là điểm phụ thuộc chung. Trung tính: việc gom thành đơn vị triển khai (có thể là một API duy nhất) vẫn do Units Generation quyết định.
- **Alternatives Rejected** — Năm component (gộp Content với Media và Contact; gộp Analytics với LaunchReadiness): Content phình to và gộp thứ có vòng đời khác nhau. Một backend "Core" duy nhất: không có ranh giới nội bộ nên U2–U9 sửa chung một khối và dễ phụ thuộc lẫn nhau.

## ADR-002: Dùng PostgreSQL 17 của host với database và user riêng

## Status: Accepted

- **Context** — VPS 4 vCPU / 8 GB dùng chung với Odoo `odoo-school` và site `tienanh2709.id.vn`; PostgreSQL 17 đã chạy trên host (constraint-register C-T6, FR12.2). Chi phí hạ tầng phải gần 0 (NFR11), không dùng AWS, và mọi thao tác không được ảnh hưởng Odoo (NFR9). Yêu cầu OQ4 của `requirements.md` đòi một ADR cho lựa chọn này.
- **Decision** — Portfolio dùng PostgreSQL 17 của host, trong một database và một user riêng chỉ có quyền trên database đó; container chạy qua Docker Compose kết nối tới host, không publish port. Quyền kết nối, giới hạn số kết nối và cấu hình backup do Infrastructure Design chốt.
- **Consequences** — Tích cực: không tốn thêm RAM và CPU cho một PostgreSQL thứ hai; dùng lại sao lưu và vận hành sẵn có của host. Tiêu cực: portfolio và Odoo chia sẻ một tiến trình PostgreSQL, nên tải nặng hoặc nâng cấp một bên có thể ảnh hưởng bên kia; backup và khôi phục phải thao tác trên instance dùng chung (chỉ đụng database của portfolio); kiểm thử cần Testcontainers riêng thay vì database dùng chung. Bảo mật: user riêng với quyền tối thiểu, không dùng superuser, mật khẩu qua biến môi trường hoặc `.env` quyền 600.
- **Alternatives Rejected** — PostgreSQL trong container riêng của portfolio: cô lập tốt hơn nhưng tốn thêm tài nguyên trên VPS vốn chật và thêm một thứ phải vá, backup. Dịch vụ cơ sở dữ liệu quản lý ngoài VPS: phát sinh chi phí và phụ thuộc bên ngoài, trái NFR11.

## ADR-003: Lượt xem do Umami đo, lượt tải CV do API tự ghi

## Status: Accepted

- **Context** — Dashboard (US3.19) cần lượt xem, trang xem nhiều, UTM và lượt tải CV. Umami là công cụ đo đã chọn trong stack, nhưng FR3.2 và US2.2 đòi mỗi lượt tải CV thành công có bản ghi kèm ngôn ngữ và `utm_campaign`, và người chặn analytics không được Umami đếm (FR9.3). [Q2]
- **Decision** — Analytics lấy lượt xem, trang xem nhiều và UTM từ Umami; lượt tải CV là bản ghi CvDownload do API ghi vào database portfolio khi tải thành công. Content phát sự kiện "đã tải CV" sang Analytics (kiểu sự kiện) để lỗi ghi số liệu không làm hỏng việc tải CV.
- **Consequences** — Tích cực: số tải CV đúng cả khi người xem chặn script; không tự viết thu thập lượt xem. Tiêu cực: hai nguồn dữ liệu cho một dashboard, và Analytics phụ thuộc API của Umami; lượt tải có thể mất nếu sự kiện thất bại (đánh đổi chấp nhận để việc tải không bị hỏng). Quyền riêng tư: bản ghi tải CV không chứa định danh cá nhân, chỉ ngôn ngữ, campaign và thời điểm.
- **Alternatives Rejected** — API tự ghi cả lượt xem: một nguồn duy nhất nhưng phải tự viết và bảo trì thu thập lượt xem. Chỉ Umami cho cả lượt tải CV: ít mã nhất nhưng người chặn analytics không được đếm, trái FR3.2.

## ADR-004: Khóa đăng nhập admin tăng dần sau 5 lần sai

## Status: Superseded (thay bởi ADR-002 của intent 261209-admin-auth-shell; xem docs/adr/README.md, ADR-0004 bị thay bởi ADR-0015)

- **Context** — Admin có một tài khoản duy nhất, nằm sau Cloudflare Access, nên cần chống dò mật khẩu mà không để kẻ tấn công khóa chủ site ra ngoài quá lâu. Lỗi hiển thị phải là lỗi chung (AC3.1.3). Đây là trường hợp biên R-03 mà story để lại. [Q3]
- **Decision** — Sau 5 lần sai liên tiếp khóa tài khoản 15 phút; mỗi lần khóa liên tiếp tiếp theo gấp đôi thời gian, tối đa 24 giờ; đăng nhập đúng thì đặt lại bộ đếm. Mỗi lần khóa ghi một SecurityEvent. Phản hồi không cho biết tài khoản có tồn tại hay đang bị khóa.
- **Consequences** — Tích cực: dò mật khẩu bị làm chậm mạnh. Tiêu cực: kẻ tấn công đã qua Cloudflare Access có thể gây khóa tới 24 giờ; chủ site phải chờ hoặc dùng lệnh trên VPS. Con số cụ thể là đề xuất của bước này, bạn xác nhận khi chọn.
- **Alternatives Rejected** — 10 lần sai khóa cố định 30 phút: ít khóa nhầm nhưng chống dò yếu hơn. Không khóa, chỉ giới hạn tần suất theo IP: không có chuyện bị khóa ra ngoài nhưng mật khẩu vẫn bị thử liên tục từ nhiều IP.

## ADR-005: Khôi phục 2FA bằng lệnh trên VPS, không có đường qua web

## Status: Accepted (đã sửa bởi ADR-007 của intent 261209-admin-auth-shell; xem docs/adr/README.md, ADR-0020)

- **Context** — Chủ site có thể mất cả thiết bị 2FA lẫn 10 mã khôi phục (FR5.3). Chưa có dịch vụ email (email báo tin nhắn là việc sau ra mắt) và chỉ có một admin, nên cần một đường vào cuối cùng mà không mở cửa sau cho người lạ. [Q4]
- **Decision** — Một lệnh dòng lệnh chạy trên VPS bởi người có quyền SSH của user `deploy` (nằm sau Cloudflare Access) đặt lại 2FA của admin, buộc thiết lập lại và cấp 10 mã mới. Mỗi lần chạy ghi một SecurityEvent. Không có endpoint web nào làm việc này.
- **Consequences** — Tích cực: người không có quyền truy cập VPS không thể bypass 2FA, kể cả khi biết mật khẩu. Tiêu cực: chủ site phải truy cập VPS để khôi phục; cần viết và kiểm thử thêm một lệnh nhỏ trong Identity; cách đóng gói lệnh là câu hỏi mở OQ-DD4. Bảo mật: quyền khôi phục chính là quyền vận hành VPS, cần giữ khóa SSH an toàn.
- **Alternatives Rejected** — Thủ tục SQL trong runbook: không thêm mã nhưng dễ sai khi thao tác tay lúc khẩn cấp. Đặt lại qua email: cần dịch vụ email (thêm yêu cầu mới) và biến email thành điểm yếu của 2FA.

## ADR-006: Khóa lạc quan bằng số phiên bản cho nội dung

## Status: Accepted

- **Context** — Khi hai tab sửa cùng một bài, tab lưu sau có thể ghi đè tab lưu trước mà không ai biết (US3.5, R-03). Chủ site mất nội dung là rủi ro lớn nhất của admin. [Q5]
- **Decision** — Mỗi bản ghi nội dung có số phiên bản; Content từ chối lưu với phiên bản cũ và trả thông tin để AdminApp báo "bản này đã được sửa ở nơi khác", cho chọn tải lại hoặc ghi đè. Nội dung đang gõ được giữ ở trình duyệt.
- **Consequences** — Tích cực: không mất dữ liệu âm thầm; không cần khóa phía máy chủ nên không có chuyện kẹt khóa. Tiêu cực: thêm trường phiên bản vào Project, Post, SitePage (và các thực thể sửa được khác) và thêm luồng xung đột ở AdminApp.
- **Alternatives Rejected** — Bản lưu sau thắng, im lặng: có thể mất nội dung mà không biết. Khóa soạn thảo: an toàn nhưng phức tạp và dễ kẹt khóa nếu tab đóng đột ngột.

## ADR-007: Cho xuất bản khi mới có một ngôn ngữ, kèm cảnh báo

## Status: Accepted

- **Context** — Điều kiện ra mắt đòi đủ hai ngôn ngữ (FR13.1), nhưng lúc viết có thể mới xong một bản. US1.2 đã quy định bản chưa có thì hiện thông báo, không 404. [Q6]
- **Decision** — Content cho xuất bản khi có ít nhất một ngôn ngữ và trả cảnh báo thiếu bản để AdminApp hiển thị; PublicSite hiện thông báo ở bản thiếu; danh sách kiểm tra ra mắt của LaunchReadiness vẫn đòi đủ hai ngôn ngữ cho case study và blog.
- **Consequences** — Tích cực: đăng nhanh một bản rồi dịch sau; hành vi public nhất quán với US1.2. Tiêu cực: có thể tồn tại trang thiếu bản trong thời gian chờ dịch; người xem phải thấy thông báo đó thay vì nội dung.
- **Alternatives Rejected** — Bắt buộc đủ hai ngôn ngữ mới xuất bản: không bao giờ thiếu bản nhưng không đăng nhanh được. Cho xuất bản nhưng phải tick xác nhận: thêm một bước thao tác, ít giá trị với một chủ site duy nhất đã thấy cảnh báo.

## ADR-008: Slug duy nhất trong từng loại nội dung, tính cả thùng rác

## Status: Accepted

- **Context** — Hai ngôn ngữ dùng chung một slug (FR1.2) và link CV đã gửi đi trỏ vào các đường dẫn đó. Mục xóa mềm khôi phục được (FR6.4), nên cần quy tắc cho slug của mục trong thùng rác. [Q7]
- **Decision** — Slug duy nhất trong từng loại nội dung (dự án, bài viết), tính cả mục đang trong thùng rác. Slug trùng bị từ chối kèm gợi ý slug khác. Khôi phục không bao giờ gặp xung đột.
- **Consequences** — Tích cực: khôi phục luôn thành công; đường dẫn công khai không bao giờ bị gán lại sang nội dung khác. Tiêu cực: slug của mục đã xóa mềm bị giữ cho tới khi xóa hẳn; chủ site có thể thấy slug "bị chiếm" bởi mục trong thùng rác.
- **Alternatives Rejected** — Duy nhất chỉ giữa các mục chưa xóa: slug dùng lại được nhưng khôi phục có thể phải đổi slug. Tự thêm hậu tố `-2`: không từ chối nhưng đường dẫn không còn như chủ site đặt, ảnh hưởng link CV đã gửi.

## ADR-009: Chặn xóa ảnh đang được dùng; Media sở hữu việc theo dõi chỗ dùng

## Status: Accepted

- **Context** — FR7.4 yêu cầu cảnh báo khi xóa media đang dùng, và US3.16 để mở việc chặn hẳn hay cho tiếp tục. Xóa nhầm ảnh làm vỡ trang public. [Q8]
- **Decision** — Chặn hẳn: Media trả danh sách nội dung đang dùng ảnh và chỉ cho xóa sau khi ảnh được gỡ khỏi các nội dung đó. Việc theo dõi nằm trong Media (MediaUsage): Content đăng ký và hủy đăng ký ảnh mỗi khi lưu, nên Media không phải gọi ngược Content và đồ thị gọi giữa component không có vòng.
- **Consequences** — Tích cực: không bao giờ có ảnh vỡ trên public do xóa. Tiêu cực: chủ site phải gỡ ảnh khỏi từng nội dung trước khi xóa; Content phải trích danh sách ảnh trong nội dung mỗi lần lưu và giữ MediaUsage đồng bộ.
- **Alternatives Rejected** — Cảnh báo rồi cho xóa: đúng nguyên văn FR7.4 nhưng làm vỡ ảnh. Chỉ chặn khi ảnh dùng trong nội dung đã xuất bản: phức tạp thêm vì phải phân biệt trạng thái nội dung, lợi ích nhỏ.

## ADR-010: Giữ backup 7 ngày; tin nhắn đã xóa còn trong backup tối đa 7 ngày

## Status: Accepted

- **Context** — Tin nhắn liên hệ tự xóa sau 6 tháng (FR4.4), nhưng bản dump hằng ngày lên R2 (FR11.1) vẫn chứa tin đã xóa tới khi bản dump đó bị xoay vòng. Chính sách riêng tư (FR2.3) phải nêu đúng thời gian này (NFR7). `backup-check.yml` hằng tuần chỉ restore bản mới nhất (FR11.2). [Q9]
- **Decision** — Giữ backup xoay vòng 7 ngày. Tin đã xóa biến khỏi mọi backup sau tối đa 7 ngày; chính sách riêng tư nêu "6 tháng, và tối đa thêm 7 ngày trong backup".
- **Consequences** — Tích cực: dữ liệu cá nhân đã xóa biến nhanh nhất; chính sách ngắn gọn. Tiêu cực: chỉ có 7 điểm khôi phục, nên lỗi hoặc hỏng dữ liệu phát hiện muộn hơn 7 ngày không quay lại được; RPO ≤ 24 giờ và RTO ≤ 8 giờ (NFR4) vẫn đạt. Việc thực hiện xoay vòng thuộc Infrastructure Design.
- **Alternatives Rejected** — Giữ 30 ngày: nhiều điểm khôi phục hơn, chính sách nêu thêm 30 ngày. Giữ 90 ngày: nhiều điểm nhất nhưng tin đã xóa còn tới khoảng 9 tháng.

## ADR-011: Báo lỗi backup bằng heartbeat của dịch vụ giám sát bên ngoài

## Status: Accepted

- **Context** — Backup chạy trên VPS trước 04:00 giờ Việt Nam; nếu lỗi âm thầm thì RPO 24 giờ (NFR4) không còn đúng. Chưa có dịch vụ email, và chủ site đã cần một dịch vụ giám sát bên ngoài VPS cho uptime (FR12.4). [Q10]
- **Decision** — Tác vụ backup gọi một URL heartbeat của dịch vụ giám sát bên ngoài khi hoàn tất thành công; không nhận được tín hiệu đúng giờ thì dịch vụ cảnh báo chủ site. Chọn dịch vụ có hỗ trợ heartbeat là việc của Infrastructure Design.
- **Consequences** — Tích cực: bắt được cả lỗi backup lẫn trường hợp VPS không chạy được, trong vòng một ngày. Tiêu cực: phụ thuộc thêm tính năng của dịch vụ bên ngoài; URL heartbeat là một secret cần cất giữ đúng chỗ.
- **Alternatives Rejected** — Cảnh báo trong Seq: không thêm dịch vụ nhưng VPS hoặc Seq hỏng thì không có cảnh báo. Chỉ dựa vào `backup-check.yml` hằng tuần: phát hiện chậm tới 7 ngày.

## ADR-012: Phạm vi chính sách riêng tư, không banner cookie

## Status: Accepted

- **Context** — Site đo lượt xem bằng Umami (không cookie), nhận tham số UTM, lưu hash IP trong tin nhắn liên hệ, dùng Cloudflare Turnstile và Cloudflare ở biên; cookie của ứng dụng chỉ có phiên admin (R-07, US1.13). Đây là mô tả kỹ thuật, không phải tư vấn pháp lý; chủ site tự chịu trách nhiệm về nội dung chính sách. [Q11]
- **Decision** — Trang chính sách nêu: dữ liệu form liên hệ (tên, email, nội dung, hash IP) lưu 6 tháng và tối đa thêm 7 ngày trong backup (ADR-010); số liệu lượt xem ẩn danh qua Umami và tham số UTM; Cloudflare và Turnstile xử lý ở biên; không dùng cookie theo dõi. Không có banner cookie.
- **Consequences** — Tích cực: trải nghiệm không bị che bởi banner; nội dung chính sách khớp với những gì hệ thống thật sự làm. Tiêu cực: nếu sau này thêm cookie theo dõi hoặc công cụ đo mới thì phải cập nhật chính sách và xem lại việc có cần banner. Trang chính sách là một SitePage thuộc Content (xem Assumptions trong `components.md`).
- **Alternatives Rejected** — Thêm dòng thông báo nhỏ khi vào lần đầu: minh bạch hơn nhưng thêm một thành phần giao diện mà hệ thống hiện không cần. Chính sách tối thiểu chỉ về form liên hệ: bỏ sót việc đo lượt xem và UTM, ít minh bạch.

## ADR-013: CV PDF sinh từ dữ liệu bởi Content, lượt tải phát qua sự kiện

## Status: Accepted

- **Context** — Trang CV và hai file PDF phải luôn khớp nhau (FR3.1), và CV PDF hai ngôn ngữ là điều kiện ra mắt (FR13.1). Upload PDF nằm ngoài phạm vi (FR7.1), nên PDF không phải là file tải lên.
- **Decision** — Content sinh CV PDF theo ngôn ngữ từ cùng dữ liệu Profile, Experience, Skill dùng cho trang CV. Khi tải thành công Content phát sự kiện sang Analytics (ADR-003); khi bị chặn tần suất thì không phát.
- **Consequences** — Tích cực: trang CV và PDF không lệch nhau; không cần quy trình tải PDF lên; LaunchReadiness kiểm tra "CV hai ngôn ngữ" bằng việc sinh được hay không. Tiêu cực: sinh PDF tốn CPU trên VPS chung nên cần cache kết quả (thuộc NFR Design); chất lượng dàn trang PDF phụ thuộc thư viện sinh.
- **Alternatives Rejected** — Chủ site tự tải hai file PDF lên: nằm ngoài phạm vi upload hiện tại và dễ lệch với trang CV. PublicSite tự ghi lượt tải: không đếm được các lượt tải trực tiếp tới API.

## Assumptions & Open Questions

### Assumptions

- ADR-004 và ADR-010 dùng các con số do bước này đề xuất; bạn xác nhận chúng khi chọn [Q3] và [Q9]. [assumption]

### Open questions

- Các câu hỏi mở OQ-DD1 đến OQ-DD4 nằm trong `components.md`; chúng ảnh hưởng ADR-004, ADR-005, ADR-008 và ADR-012.

## Sources

- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/practices-discovery/team-practices.md`
- `inception/domain-design/components.md`
- `inception/domain-design/domain-design-questions.md` ([Q1]–[Q11])
- `docs/ideation/feasibility/constraint-register.md` (C-T6)
