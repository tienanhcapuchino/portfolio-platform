# Decisions – đăng nhập admin và khung admin (U4)

Đầu vào: `components.md`, `requirements.md`, `stories.md`, [Q1]–[Q4] trong `domain-design-questions.md`, và ADR-004, ADR-005 của lần làm trước (`docs/inception/domain-design/decisions.md`). Số ADR dưới đây là của intent này, bắt đầu lại từ ADR-001.

## ADR-001: Bảy component cho phần đăng nhập admin

## Status: Accepted

- **Context** — Chưa có user, thông tin xác thực hay phiên. Cần ranh giới để Units Generation và Contract Design chia việc, với dữ liệu mỗi thực thể thuộc đúng một chủ. (components.md)
- **Decision** — Bảy khối: AdminIdentity (tài khoản, 2FA, khóa), AdminSessions (phiên, trạng thái chờ), SecretProtector, SecurityAudit, AdminAuthApi, AdminOpsCommands, AdminApp.
- **Consequences** — Tích cực: lệnh VPS và API dùng chung AdminIdentity/AdminSessions mà không qua HTTP; mã hóa và ghi sự kiện tách ra dễ kiểm thử, giúp đạt coverage ≥ 90% cho module đăng nhập. Tiêu cực: nhiều khối hơn cho một tài khoản duy nhất, thêm vài lần gọi giữa chúng.
- **Alternatives Rejected** — Một component Identity duy nhất như lần trước: đơn giản hơn nhưng lệnh VPS phải kéo cả logic HTTP và 2FA, và khó đo coverage riêng. Tách "Lockout" thành khối riêng: bộ đếm và 2FA đổi trong cùng một giao dịch nên chỉ thêm gọi chéo.

## ADR-002: Khóa cố định 60 phút, thay ADR-004 của lần trước

## Status: Accepted (thay ADR-004 cũ)

- **Context** — ADR-004 cũ chọn khóa tăng dần 15 phút đến 24 giờ và không lộ trạng thái khóa; intent mới và các câu trả lời Q1–Q2 của Requirements Analysis chọn khóa cố định 60 phút, lộ giờ mở khóa. (FR6.1–FR6.3)
- **Decision** — Sau 5 lần sai liên tiếp (một bộ đếm chung cho mật khẩu và mã bước 2, kể cả bước xác nhận thiết lập 2FA) khóa 60 phút. Khi đang khóa mọi lần thử bị từ chối `account_locked` (423, `Retry-After`) kể cả mật khẩu đúng, không đổi giờ mở khóa. Hết 60 phút hoặc đăng nhập đúng qua hai bước thì bộ đếm về 0. Email không tồn tại không tạo bộ đếm riêng. Request bị 429 không tính vào bộ đếm. Mỗi lần khóa ghi một SecurityEvent. Lệnh seed và đặt lại 2FA không đổi bộ đếm hay trạng thái khóa.
- **Consequences** — Tích cực: dễ hiểu, dễ kiểm thử bằng E2E, người dùng biết khi nào thử lại. Tiêu cực: người đã qua Cloudflare Access có thể khóa chủ site 60 phút mỗi lần; thông báo khóa cho biết tài khoản tồn tại. Chấp nhận vì có một tài khoản duy nhất và Cloudflare Access là lớp ngoài.
- **Alternatives Rejected** — Giữ khóa tăng dần của ADR-004: chống dò mạnh hơn nhưng có thể khóa tới 24 giờ, trái với quyết định của người dùng. Đếm riêng từng bước: kẻ tấn công có thêm 5 lần thử ở mỗi bước. Không khóa, chỉ giới hạn tần suất: mật khẩu vẫn bị thử liên tục từ nhiều IP.

## ADR-003: Admin gọi API cùng origin qua nginx

## Status: Accepted

- **Context** — CSP của admin là `default-src 'self'` không có `connect-src` và được khẳng định bằng test `container-files.test.ts`. Cookie phiên cần `SameSite=Strict`. (OQ1; [Q1])
- **Decision** — nginx của admin chuyển tiếp `/api/` sang API trong mạng Compose; trình duyệt chỉ nói chuyện với một origin. Cookie `HttpOnly`, `Secure`, `SameSite=Strict`. Không bật CORS cho admin. Chống CSRF bằng header tùy biến `X-Portfolio-Admin: 1` cộng kiểm tra `Origin`/`Host` khớp origin admin cho request thay đổi dữ liệu, không dùng Antiforgery của ASP.NET (cần key ring, trái ADR-005). Ràng buộc cho Infrastructure Design: API chỉ tin `CF-Connecting-IP` từ proxy đáng tin và production không khởi động khi `ClientAddress:TrustedProxies` rỗng, nên nginx của admin phải nằm trong danh sách đó và chuyển tiếp header nguyên vẹn; nếu không mọi người dùng chung một xô giới hạn tần suất.
- **Consequences** — Tích cực: CSP giữ nguyên, không có cấu hình CORS có thông tin xác thực để sai; cookie chặt hơn. Tiêu cực: thêm một route trong nginx của admin và một đường mạng admin tới API (không publish port, cùng mạng Compose); API cần tin header chuyển tiếp từ nginx của admin để lấy IP thật (Infrastructure Design).
- **Alternatives Rejected** — Khác origin (host API riêng): phải thêm `connect-src` và CORS có credentials, `SameSite` lỏng hơn, đổi test CSP.

## ADR-004: Phiên lưu trong PostgreSQL, cookie chỉ giữ mã ngẫu nhiên

## Status: Accepted

- **Context** — Đăng xuất, seed đổi mật khẩu và đặt lại 2FA phải hủy phiên phía máy chủ (FR7.3; AC7.1.5, AC7.2.4). Phiên có hạn idle 8 giờ và tối đa 7 ngày. ([Q2])
- **Decision** — Bảng phiên lưu hash của mã ngẫu nhiên, thời điểm tạo, lần thấy gần nhất, hạn và thời điểm hủy. Cookie chỉ giữ mã gốc. Mỗi lần đăng nhập tạo mã mới (chống session fixation). Cho phép nhiều phiên đồng thời. Trạng thái chờ giữa các bước (PendingLogin) thuộc AdminIdentity chứ không thuộc AdminSessions, vì nó giữ khóa TOTP đang thiết lập và hash mã khôi phục; AdminSessions không phụ thuộc ai và chỉ tham chiếu tài khoản bằng id. Phiên và trạng thái chờ hết hạn được xóa dần mỗi lần có request đăng nhập mới, không cần tác vụ nền.
- **Consequences** — Tích cực: hủy tức thì, không có khóa ký cookie để quản lý; dữ liệu rò rỉ không dùng được ngay vì chỉ có hash. Tiêu cực: mỗi request admin chạm DB để kiểm tra phiên; cần dọn hàng hết hạn.
- **Alternatives Rejected** — Cookie ký không trạng thái: không chạm DB nhưng hủy phải thêm danh sách thu hồi và cần khóa ký, đúng thứ khó cấp trên container chỉ đọc.

## ADR-005: Khóa TOTP mã hóa bằng AES-GCM, khóa từ biến môi trường

## Status: Accepted

- **Context** — Container API chạy `read_only` (chỉ `/tmp` ghi được), nên key ring trên đĩa không dùng được; khóa bí mật TOTP phải lưu được và đọc lại để kiểm mã. (OQ2; NFR1, NFR3; [Q3])
- **Decision** — SecretProtector dùng AES-GCM, khóa 256-bit đọc từ biến môi trường lúc khởi động (`.env` quyền 600 hoặc GitHub Environment), nonce ngẫu nhiên mỗi lần mã hóa, kèm một byte phiên bản khóa và id tài khoản làm dữ liệu xác thực thêm (AAD) để sau này đổi khóa được và không thể hoán đổi bản mã giữa tài khoản. Giải mã thất bại (sai khóa hoặc dữ liệu hỏng) là lỗi hệ thống, không tính vào bộ đếm lỗi. Thiếu hoặc sai độ dài khóa thì API không khởi động. Không dùng key ring.
- **Consequences** — Tích cực: không cần ghi đĩa, đơn giản, kiểm thử dễ. Tiêu cực: đổi khóa không tự động (mất khóa nghĩa là phải đặt lại 2FA bằng lệnh VPS); khóa nằm cùng nơi các bí mật khác nên cần giữ quyền 600.
- **Alternatives Rejected** — ASP.NET Data Protection với key ring trong PostgreSQL: có luân phiên khóa nhưng thêm bảng, thêm khóa gốc, và phức tạp hơn nhu cầu một tài khoản.

## ADR-006: Hạn của trạng thái chờ: 5 phút cho bước 2, 15 phút cho thiết lập 2FA

## Status: Accepted

- **Context** — Reviewer ở Refined Mockups nêu rủi ro người dùng đã lưu 10 mã rồi bị hết hạn nếu thiết lập 2FA dùng chung 5 phút. (FR6.9; AC1.1.5; [Q4])
- **Decision** — Trạng thái chờ có hạn tuyệt đối, không gia hạn khi thao tác: 5 phút cho bước 2 đăng nhập, 15 phút cho thiết lập 2FA, tính từ lúc qua bước 1. Chỉ dùng cho một lần đăng nhập, hủy khi thành công hoặc khi bị khóa, cho phép thử lại mã sai tới khi hết hạn hoặc bị khóa. Khóa bí mật TOTP đang thiết lập gắn với trạng thái chờ nên bỏ giữa chừng thì mất theo.
- **Consequences** — Tích cực: đủ thời gian quét QR, nhập mã và lưu 10 mã; hạn rõ ràng để test. Tiêu cực: cửa sổ 15 phút dài hơn cho kẻ nắm được trạng thái chờ (nhưng cần đã đúng mật khẩu); mockup E1 phải hiện đúng hạn 15 phút. FR6.9 và AC1.1.5 đã được cập nhật trong requirements.md và stories.md để khớp hạn theo mục đích.
- **Alternatives Rejected** — Cả hai 5 phút: đơn giản nhưng dễ hết hạn đúng ở bước lưu mã. Hạn theo hoạt động: người dùng treo màn hình thì trạng thái chờ sống mãi.

## ADR-007: Seed và đặt lại 2FA là lệnh trên VPS, không có endpoint web

## Status: Accepted (giữ nguyên ý ADR-005 cũ là không có đường qua web; đổi hành vi: lệnh đặt lại 2FA nay xóa khóa và mã rồi buộc thiết lập lại ở lần đăng nhập sau, 10 mã mới cấp ở bước thiết lập đó, thay vì cấp ngay)

- **Context** — Chủ site có thể mất cả thiết bị 2FA lẫn mã khôi phục; chưa có email. Intent mới thêm cả lệnh seed. (FR5.3, FR10.1–FR10.3; [Q3] của Requirements Analysis)
- **Decision** — Hai lệnh trong Portfolio.Api theo mẫu `seed-cv`, chạy qua Docker Compose bởi người có SSH của user `deploy`. Seed đọc email và mật khẩu từ biến môi trường, dừng với mã thoát khác 0 khi thiếu hoặc rỗng, đổi mật khẩu và giữ 2FA, từ chối email khác khi đã có tài khoản. Đặt lại 2FA xóa khóa TOTP và mã khôi phục, không làm gì nếu 2FA chưa bật. Cả hai hủy mọi phiên, không đổi bộ đếm lỗi, và ghi SecurityEvent.
- **Consequences** — Tích cực: không có cửa sau qua web; quyền khôi phục đúng bằng quyền vận hành VPS. Tiêu cực: chủ site phải vào VPS; hai lệnh cần test tích hợp.
- **Alternatives Rejected** — SQL trong runbook: dễ sai lúc khẩn cấp. Endpoint web hoặc đặt lại qua email: mở thêm bề mặt tấn công và cần dịch vụ email.

## Assumptions & Open Questions

### Assumptions

- Con số hạn 15 phút cho thiết lập 2FA và việc 429 không tính vào bộ đếm lỗi là đề xuất của bước này; bạn đã xác nhận 15 phút ở [Q4], còn việc 429 không tính bộ đếm là [assumption].
- Nhiều phiên đồng thời được phép. [assumption]
- Bộ đếm lỗi được cập nhật nguyên tử (khóa hàng) để request song song không vượt 5 lần. [assumption]
- CSRF dùng header tùy biến và kiểm tra `Origin`/`Host` thay vì token lưu trữ. [assumption]

### Open questions

- Thuật toán băm mật khẩu và định dạng mã khôi phục: Functional Design.
- Route nginx `/api/` và cách API tin header chuyển tiếp để lấy IP thật: Infrastructure Design.

## Sources

- `inception/domain-design/components.md`
- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/domain-design/domain-design-questions.md` ([Q1]–[Q4])
- `docs/inception/domain-design/decisions.md` (ADR-004, ADR-005 của lần làm trước)
