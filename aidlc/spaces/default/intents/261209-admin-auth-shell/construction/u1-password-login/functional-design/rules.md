# Rules – u1-password-login

> **Cập nhật bởi u2-two-factor (2026-12-09):** cờ `ADMIN_TWO_FACTOR_REQUIRED` / `AdminAuth__TwoFactorRequired` và đường đăng nhập chỉ bằng mật khẩu mà tài liệu này mô tả **đã bị thay thế bởi U2**: `login` luôn chỉ cấp vé chờ (`pf_pending`), phiên chỉ do bước 2 hoặc thiết lập 2FA tạo ra. Biến mới là `ADMIN_ENCRYPTION_KEY` (bí mật). Xem `construction/u2-two-factor/` và `deploy/README.md` mục 1.8. Phần còn lại của tài liệu giữ nguyên là bản ghi của U1.

Đầu vào: `entities.md` (cùng thư mục), `stories.md` (US1.1, US4.1, US5.1, US6.1, US7.1), `requirements.md`, `contract-summary.md`, và [Q1]–[Q4] trong `functional-design-questions.md`.

Phạm vi U1: đăng nhập bằng mật khẩu với cờ `TwoFactorRequired` tắt, phiên, đăng xuất, lệnh seed, màn L1, trang chủ tối thiểu, song ngữ. Quy tắc 2FA và khóa tài khoản thuộc U2 và U3.

```yaml
rules:
  - id: BR1.1
    statement: Lệnh seed tạo tài khoản admin duy nhất từ biến môi trường, mật khẩu lưu dạng hash có salt.
    category: policy
    applies_to: [AdminAccount, lệnh seed-admin]
    trigger: Chạy lệnh seed khi chưa có tài khoản.
    logic: >
      IF biến môi trường email và mật khẩu đều có giá trị THEN chuẩn hóa email (cắt khoảng trắng, chữ thường), băm
      mật khẩu bằng PBKDF2-HMAC-SHA512 với salt ngẫu nhiên 16 byte và ít nhất 210.000 vòng (số vòng lấy từ cấu hình,
      lưu kèm hash), tạo đúng một AdminAccount, in "Admin account created" và thoát mã 0.
    violation: Không tạo gì (xem BR1.5).
    notes: >
      Hash tự mô tả và được kiểm tra: số vòng phải nằm trong khoảng 210.000 đến 5.000.000; cấu hình số vòng nhỏ hơn
      210.000 làm lệnh seed và API từ chối khởi động. Khi xác minh, số vòng đọc từ hash đã lưu phải nằm trong cùng
      khoảng, hash sai định dạng hoặc ngoài khoảng được coi là không khớp (như BR2.2) và ghi một lỗi hệ thống không
      chứa hash. So sánh giá trị băm bằng phép so sánh thời gian cố định. Việc tạo hoặc đổi tài khoản được tuần tự
      hóa (khóa tư vấn hoặc giao dịch tuần tự) và bảng có ràng buộc "chỉ một bản ghi" bằng một khóa duy nhất cố định,
      để hai lệnh seed song song, kể cả với email khác nhau, không bao giờ tạo hai tài khoản: lần chạy thua gặp tài
      khoản của lần chạy thắng và xử lý theo BR1.2 hoặc BR1.4. Lỗi hạ tầng bất ngờ (CSDL không kết nối được) thoát
      mã 1, không in bí mật.
    source: FR1.1, FR1.2, Q1

  - id: BR1.2
    statement: Chạy lại seed với cùng email thì đổi mật khẩu và giữ nguyên phần còn lại của tài khoản.
    category: policy
    applies_to: [AdminAccount, lệnh seed-admin]
    trigger: Chạy lệnh seed khi đã có tài khoản với cùng email (sau chuẩn hóa).
    logic: >
      IF tài khoản tồn tại và email chuẩn hóa trùng THEN thay passwordHash bằng hash mới, đặt updatedAt, giữ nguyên
      các trạng thái khác (2FA, bộ đếm lỗi và khóa khi các Unit sau thêm chúng), in "Admin password changed" và
      thoát mã 0.
    violation: Không áp dụng.
    source: FR1.3, FR10.1

  - id: BR1.3
    statement: Đổi mật khẩu bằng seed hủy mọi phiên đang hoạt động.
    category: policy
    applies_to: [AdminSession, lệnh seed-admin]
    trigger: Seed đổi mật khẩu thành công (BR1.2).
    logic: >
      IF mật khẩu đã đổi THEN đặt revokedAt = now cho mọi AdminSession chưa hủy của tài khoản trong cùng giao dịch
      với việc đổi hash. Lệnh không đổi bộ đếm lỗi hay trạng thái khóa (các trường này do U3 thêm).
    violation: Giao dịch lỗi thì cả hai thay đổi cùng bị hoàn tác.
    source: FR10.1, AC7.1.5

  - id: BR1.4
    statement: Chỉ có một tài khoản admin; seed với email khác khi đã có tài khoản bị từ chối.
    category: constraint
    applies_to: [AdminAccount, lệnh seed-admin]
    trigger: Chạy seed khi đã có tài khoản với email chuẩn hóa khác.
    logic: >
      IF đã có tài khoản và email chuẩn hóa khác THEN không ghi gì, in thông báo rõ rằng chỉ có một tài khoản admin
      và thoát mã 3.
    violation: Mã thoát 3 và không thay đổi dữ liệu.
    source: FR1.1, FR1.4, AC7.1.6

  - id: BR1.5
    statement: Thiếu hoặc rỗng biến môi trường bắt buộc thì lệnh seed dừng và không ghi gì.
    category: validation
    applies_to: [lệnh seed-admin]
    trigger: Chạy lệnh seed.
    logic: >
      IF ADMIN_SEED_EMAIL hoặc ADMIN_SEED_PASSWORD thiếu hoặc là chuỗi rỗng (email sau khi cắt khoảng trắng), hoặc
      email không phải địa chỉ thư hợp lệ, hoặc dài quá 254 ký tự THEN thoát mã 2 với thông báo nêu điều sai, không
      đọc hay ghi CSDL (email sai định dạng sẽ khiến chính chủ site không đăng nhập được vì `login` trả 422).
      Mật khẩu không có yêu cầu độ dài hay thành phần tối thiểu: chỉ cần không rỗng [Q2]; chuỗi không rỗng nào cũng
      được nhận, kể cả toàn khoảng trắng, và không bị cắt bớt ở máy chủ lẫn ở L1 (L1 không cắt khoảng trắng của mật
      khẩu). Hệ quả đã biết: không có giới hạn tần suất hay khóa nào cho tới U3 và mỗi lần đăng nhập tốn một lần
      băm PBKDF2, nên U1 không được mở ra production trước U3 (cổng deploy của `unit-of-work.md`).
    violation: Mã thoát 2.
    source: FR1.1, FR10.1, AC7.1.3, Q2

  - id: BR1.6
    statement: Lệnh seed không để lộ bí mật ở bất kỳ đâu.
    category: constraint
    applies_to: [lệnh seed-admin]
    trigger: Mỗi lần chạy lệnh.
    logic: >
      Lệnh không in, không ghi log và không lưu mật khẩu rõ vào CSDL, ảnh Docker hay repo; thông báo kết quả chỉ nêu
      hành động đã làm. Lệnh chạy qua Docker Compose trong mạng nội bộ, không publish port và không đụng dịch vụ
      khác trên VPS (Odoo `odoo-school`).
    violation: Một dòng log hay bản ghi chứa mật khẩu rõ là lỗi chặn phát hành.
    source: FR1.1, FR10.3, NFR1, NFR2, AC7.1.4

  - id: BR2.1
    statement: Đăng nhập đúng email và mật khẩu, khi cờ TwoFactorRequired tắt, tạo phiên đầy đủ ngay.
    category: policy
    applies_to: [AdminAccount, AdminSession, POST /api/admin/auth/login]
    trigger: Gửi email và mật khẩu hợp lệ.
    logic: >
      IF email chuẩn hóa khớp tài khoản và mật khẩu khớp hash THEN, vì cờ `AdminAuth__TwoFactorRequired` mặc định tắt
      ở U1, tạo AdminSession mới (BR3.1), đặt cookie phiên (BR4.1) và trả `200 { "next": "session" }`. Nhánh cờ bật
      (chuyển sang bước 2 hoặc thiết lập 2FA) thuộc U2.
    violation: Sai thông tin thì xem BR2.2.
    source: FR2.3, FR3.4

  - id: BR2.2
    statement: Sai email hoặc sai mật khẩu trả cùng một lỗi chung.
    category: validation
    applies_to: [POST /api/admin/auth/login]
    trigger: Email không khớp hoặc mật khẩu không khớp hash.
    logic: >
      IF không có tài khoản với email chuẩn hóa đó hoặc mật khẩu sai THEN trả `401 invalid_credentials` với cùng
      thân và cùng độ trễ xấp xỉ, không nói trường nào sai và không tạo phiên. Khi email không tồn tại, vẫn thực
      hiện một lần băm giả với số vòng đang cấu hình (cùng tham số với hash thật) để thời gian phản hồi không lộ việc email có tồn tại hay không.
    violation: Không áp dụng.
    source: FR2.2, AC1.1.2

  - id: BR2.3
    statement: Thiếu email hoặc mật khẩu bị từ chối ở máy chủ.
    category: validation
    applies_to: [POST /api/admin/auth/login]
    trigger: Thân request thiếu hoặc rỗng một trong hai trường, hoặc email sai định dạng.
    logic: IF email hoặc password thiếu, rỗng, hoặc email không phải địa chỉ thư hợp lệ THEN trả `422 validation_failed`, không kiểm tra thông tin đăng nhập, không tạo phiên. JSON hỏng trả `400`.
    violation: Phản hồi 422 hoặc 400.
    source: FR2.1, AC1.1.3

  - id: BR3.1
    statement: Mỗi lần đăng nhập tạo phiên mới với mã ngẫu nhiên mới.
    category: policy
    applies_to: [AdminSession]
    trigger: Đăng nhập thành công (BR2.1).
    logic: >
      Sinh mã 32 byte ngẫu nhiên mật mã, lưu SHA-256 của mã vào AdminSession với createdAt = lastSeenAt = now và
      expiresAt = now + 7 ngày; mã gốc chỉ nằm trong cookie. Không dùng lại mã đã có (chống session fixation).
      Cho phép nhiều phiên hợp lệ cùng lúc cho một tài khoản [Q4]. Khi tạo phiên, xóa dần các phiên đã hết hạn
      hoặc đã hủy.
    violation: Không áp dụng.
    source: FR7.1, FR7.2, Q4

  - id: BR3.2
    statement: Phiên hợp lệ chỉ khi chưa hủy, chưa quá 7 ngày và không idle quá 8 giờ.
    category: constraint
    applies_to: [AdminSession, mọi endpoint admin]
    trigger: Mỗi request kèm cookie phiên.
    logic: >
      Tính SHA-256 của mã trong cookie và tìm AdminSession. IF không có, hoặc revokedAt có giá trị, hoặc
      now >= expiresAt, hoặc now - lastSeenAt >= 8 giờ THEN phiên không hợp lệ. Nếu hợp lệ và đã quá 1 phút kể từ
      lastSeenAt thì đặt lastSeenAt = now (gia hạn idle); hạn tuyệt đối 7 ngày không đổi.
    violation: Phiên không hợp lệ thì áp BR3.3.
    source: FR7.1, AC4.1.1

  - id: BR3.3
    statement: Request không có phiên hợp lệ trả đúng mã lỗi ổn định.
    category: authorization
    applies_to: [mọi endpoint admin trừ login]
    trigger: Phiên không hợp lệ (BR3.2) hoặc thiếu cookie.
    logic: >
      IF không có cookie phiên THEN trả `401 unauthenticated`. IF có cookie nhưng phiên hết hạn hoặc đã hủy THEN
      trả `401 session_expired` và xóa cookie bằng Set-Cookie hết hạn. Hai mã đều có thân lỗi chuẩn (ProblemDetails)
      và không lộ lý do chi tiết nào khác.
    violation: Không áp dụng.
    source: FR7.4, FR8.2, AC4.1.2

  - id: BR3.4
    statement: Đăng xuất hủy phiên hiện tại phía máy chủ và xóa cookie.
    category: policy
    applies_to: [AdminSession, POST /api/admin/auth/logout]
    trigger: Gọi logout.
    logic: >
      IF cookie trỏ tới phiên chưa hủy THEN đặt revokedAt = now cho phiên đó (các phiên khác của tài khoản giữ
      nguyên [Q4]). Luôn xóa cookie phiên và trả 204, kể cả khi không có phiên hoặc phiên đã hết hạn (idempotent).
      Nếu một request thay đổi dữ liệu thiếu header CSRF thì áp BR4.2, không hủy gì.
    violation: Không áp dụng.
    source: FR7.3, AC4.1.3

  - id: BR3.5
    statement: GET session trả trạng thái phiên cho khung admin.
    category: calculation
    applies_to: [GET /api/admin/auth/session]
    trigger: Admin hỏi trạng thái phiên.
    logic: >
      IF phiên hợp lệ THEN trả `200 { email, twoFactorEnabled, recoveryCodesRemaining, usedRecoveryCodeThisSession,
      expiresAt }`; ở U1 ba trường 2FA luôn là false, 0, false (U2 điền giá trị thật). Áp BR3.2 cho gia hạn idle.
      IF không hợp lệ THEN BR3.3.
    violation: BR3.3.
    source: FR8.1, AC5.1.1, AC4.1.4

  - id: BR3.6
    statement: Dọn phiên hết hạn hoặc đã hủy khi tạo phiên mới.
    category: constraint
    applies_to: [AdminSession]
    trigger: Tạo phiên (BR3.1).
    logic: >
      IF có phiên mà expiresAt đã qua, hoặc lastSeenAt cũ hơn 8 giờ, hoặc revokedAt có giá trị THEN xóa tối đa 100
      phiên như vậy mỗi lần tạo phiên, bằng một lệnh riêng sau khi phiên mới đã được lưu (không nằm trong giao dịch
      tạo phiên), không làm lỗi đăng nhập nếu việc dọn thất bại.
    violation: Việc dọn thất bại chỉ ghi cảnh báo (không có bí mật trong thông điệp).
    source: components.md (AdminSessions)

  - id: BR4.1
    statement: Cookie phiên có đủ cờ an toàn.
    category: constraint
    applies_to: [pf_session]
    trigger: Mỗi lần đặt hoặc xóa cookie phiên.
    logic: >
      Cookie tên `pf_session` có `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/api/`, không có `Domain`, hạn bằng
      expiresAt của phiên (xóa thì Max-Age=0). Giá trị chỉ là mã ngẫu nhiên, không chứa thông tin tài khoản.
      Môi trường E2E chạy HTTP nên cờ `Secure` bật qua cấu hình và test API kiểm bản production.
    violation: Thiếu cờ là lỗi chặn phát hành, bị bắt bởi test API về cờ cookie.
    source: FR7.2, AC4.1.5

  - id: BR4.2
    statement: Request thay đổi dữ liệu phải có tín hiệu CSRF hợp lệ.
    category: authorization
    applies_to: [POST /api/admin/auth/*]
    trigger: Mọi request POST của endpoint admin.
    logic: >
      IF thiếu header `X-Portfolio-Admin: 1`, hoặc thiếu header `Origin`, hoặc `Origin` không khớp origin của admin
      THEN trả `403 forbidden` và không xử lý gì (đóng khi thiếu). GET không thay đổi dữ liệu nên không cần.
      "Origin của admin" là giá trị cấu hình `AdminAuth__AllowedOrigin` (lược đồ cộng máy chủ, ví dụ
      `https://portfolio-admin.tienanh2709.id.vn`; môi trường E2E dùng `http://...`), so khớp chính xác; không suy ra
      từ header `Host` hay `X-Forwarded-*` vì các header đó đi qua Cloudflare và nginx. Thiếu cấu hình này thì API
      không khởi động ngoài môi trường phát triển.
    violation: 403 forbidden.
    source: FR7.2, AC4.1.5

  - id: BR4.3
    statement: Phản hồi của endpoint admin không được cache.
    category: constraint
    applies_to: [mọi phản hồi /api/admin/]
    trigger: Mỗi phản hồi.
    logic: API tự đặt `Cache-Control: no-store`; nginx của admin không thêm `Cache-Control` hay header khác cho `/api/` để tránh header trùng.
    violation: Phản hồi có cookie bị cache là lỗi chặn phát hành.
    source: contract-summary.md (C2)

  - id: BR5.1
    statement: Màn L1 kiểm tra trường rỗng ngay trên trình duyệt.
    category: validation
    applies_to: [LoginCard (L1)]
    trigger: Bấm Tiếp tục.
    logic: >
      IF email hoặc mật khẩu trống THEN hiện lỗi dưới ô tương ứng, đặt focus vào ô lỗi đầu tiên và không gửi
      request. Máy chủ vẫn kiểm lại (BR2.3).
    violation: Không gửi request.
    source: FR2.1, AC1.1.3

  - id: BR5.2
    statement: Bấm gửi nhiều lần không gửi nhiều request, lỗi mạng cho thử lại.
    category: constraint
    applies_to: [LoginCard (L1)]
    trigger: Đang gửi hoặc lỗi mạng.
    logic: >
      IF đang chờ phản hồi THEN nút Tiếp tục bị khóa kèm chỉ báo đang xử lý. IF request lỗi mạng (không có phản
      hồi) THEN hiện thông báo "không kết nối được" kèm nút Thử lại, giữ nguyên email đã gõ; không thử lại tự động
      để tránh tính thêm lần sai ở các Unit sau.
    violation: Không áp dụng.
    source: AC1.1.4

  - id: BR5.3
    statement: Sai thông tin thì giữ email và xóa mật khẩu.
    category: policy
    applies_to: [LoginCard (L1)]
    trigger: API trả `invalid_credentials`.
    logic: IF nhận `invalid_credentials` THEN hiện thông báo chung đã dịch (BR7.3), giữ email trong ô, xóa mật khẩu và đặt focus vào ô mật khẩu. Mật khẩu chỉ nằm trong trạng thái của form, không ghi vào localStorage, sessionStorage hay cookie.
    violation: Không áp dụng.
    source: FR2.2, NFR1, AC1.1.2

  - id: BR6.1
    statement: Mọi trang admin trừ đăng nhập yêu cầu phiên; hết phiên thì về L1.
    category: authorization
    applies_to: [AdminApp, mọi route trừ L1]
    trigger: Mở route admin hoặc nhận `session_expired` hoặc `unauthenticated` từ API.
    logic: >
      IF chưa có phiên (GET session trả 401) THEN chuyển về L1. IF một API đang dùng trả `session_expired` hoặc
      `unauthenticated` THEN chuyển về L1; sau khi đăng nhập lại luôn vào trang chủ admin, không quay lại trang đang
      mở. Toast "phiên đã hết hạn" thuộc U4.
    violation: Không áp dụng.
    source: FR7.4, FR8.2, AC4.1.2, AC4.1.4

  - id: BR6.2
    statement: Trang chủ tối thiểu có lời chào, header và Đăng xuất.
    category: policy
    applies_to: [AdminShell tối thiểu, trang chủ H1]
    trigger: Đăng nhập thành công hoặc mở trang chủ khi có phiên.
    logic: >
      Hiện lời chào kèm email của tài khoản; header có logo, nút ngôn ngữ `[VI|EN]` và menu tài khoản có Đăng xuất.
      Đăng xuất gọi logout (BR3.4), rồi về L1 kèm thông báo ngắn. Khối trạng thái bảo mật chi tiết, sidebar 8 mục,
      cảnh báo mã khôi phục và nút sáng/tối thuộc U4.
    violation: Không áp dụng.
    source: FR8.1, AC5.1.1, AC4.1.3

  - id: BR6.3
    statement: Khung vẫn chạy khi tải thông tin tài khoản đang chạy hoặc lỗi.
    category: policy
    applies_to: [trang chủ H1]
    trigger: GET session đang chạy hoặc trả lỗi không phải 401.
    logic: IF đang tải THEN vùng chào hiện khung chờ. IF lỗi (không phải 401) THEN vùng chào hiện thông báo kèm nút Thử lại; header và nút Đăng xuất vẫn dùng được.
    violation: Không áp dụng.
    source: FR8.1, AC5.1.5

  - id: BR6.4
    statement: Bố cục và trợ năng của L1 và khung tối thiểu.
    category: constraint
    applies_to: [LoginCard (L1), AdminShell tối thiểu]
    trigger: Hiển thị.
    logic: IF chiều rộng ≥ 360 px (L1) hoặc ≥ 1024 px (khung) THEN không có cuộn ngang và axe không có lỗi nghiêm trọng; ô nhập có nhãn, lỗi gắn `aria-describedby`, thông báo lỗi trong vùng `aria-live`.
    violation: Lỗi axe nghiêm trọng chặn phát hành.
    source: FR8.3, NFR7, AC5.1.6

  - id: BR6.5
    statement: Admin phân biệt "chưa bật đăng nhập" với lỗi kết nối bằng phản hồi của API.
    category: policy
    applies_to: [AdminApp, GET /api/admin/auth/session]
    trigger: Mở admin hoặc tải trạng thái phiên.
    logic: >
      IF `GET /api/admin/auth/session` trả `404` với `Content-Type` JSON (ProblemDetails, API chưa bật đăng nhập,
      BR3.7) THEN hiện màn "chưa bật đăng nhập" (không có form, không có nút Thử lại ép buộc). IF phản hồi là `200`
      với nội dung HTML (route Tunnel chưa tạo nên `index.html` được trả về) hoặc lỗi mạng hoặc 5xx THEN hiện lỗi
      "không kết nối được API" kèm Thử lại (BR5.2, BR6.3). Chuỗi của hai màn nằm trong từ điển VI/EN (BR7.3).
    violation: Không áp dụng.
    source: Infrastructure Design Q3 (cờ AdminAuth__Enabled)

  - id: BR3.7
    statement: Khi cờ AdminAuth__Enabled tắt, API không phục vụ đăng nhập.
    category: policy
    applies_to: [nhóm route /api/admin]
    trigger: Cấu hình `AdminAuth__Enabled` = false (mặc định).
    logic: >
      IF cờ tắt THEN nhóm route `/api/admin` không được ánh xạ nên mọi request tới nó nhận `404` ProblemDetails
      JSON (`not_found`) từ bộ xử lý lỗi chuẩn; không đọc CSDL phiên. Lệnh `seed-admin` không phụ thuộc cờ và vẫn
      chạy. Cờ mặc định tắt ở U1 và được bật ở local, E2E và sau khi U3 xong.
    violation: Không áp dụng.
    source: Infrastructure Design Q3

  - id: BR7.1
    statement: Ngôn ngữ mặc định theo trình duyệt.
    category: policy
    applies_to: [AdminApp]
    trigger: Lần đầu mở admin (chưa có lựa chọn đã nhớ).
    logic: IF ngôn ngữ trình duyệt bắt đầu bằng `vi` THEN tiếng Việt; IF bắt đầu bằng `en` THEN tiếng Anh; ngôn ngữ khác THEN tiếng Anh.
    violation: Không áp dụng.
    source: FR9.2, AC6.1.1

  - id: BR7.2
    statement: Lựa chọn ngôn ngữ được nhớ trong trình duyệt.
    category: policy
    applies_to: [AdminApp]
    trigger: Bấm nút `[VI|EN]`.
    logic: Ghi lựa chọn vào localStorage (khóa `pf-admin-lang`) và áp dụng ngay không tải lại trang; lần mở sau đọc lựa chọn đã nhớ thay cho ngôn ngữ trình duyệt. Dữ liệu duy nhất trình duyệt lưu ở U1 là ngôn ngữ; không có mật khẩu hay mã.
    violation: Không áp dụng.
    source: FR9.2, AC6.1.2

  - id: BR7.3
    statement: Thông báo lỗi được dịch theo mã lỗi, không lấy chữ từ API.
    category: policy
    applies_to: [AdminApp]
    trigger: API trả lỗi.
    logic: IF mã lỗi ổn định có trong từ điển (hai ngôn ngữ, tự viết, không thêm thư viện [Q3]) THEN hiện câu của mã đó trong ngôn ngữ hiện tại; IF mã lạ THEN hiện câu chung "đã xảy ra lỗi" trong ngôn ngữ hiện tại. Không bao giờ hiện thân lỗi (`detail`) của API cho người dùng.
    violation: Không áp dụng.
    source: FR9.1, FR9.3, AC6.1.3, Q3

  - id: BR8.1
    statement: Endpoint đăng nhập không ghi bí mật vào log.
    category: constraint
    applies_to: [mọi endpoint /api/admin/auth/*, lệnh seed]
    trigger: Mỗi request và mỗi lần chạy lệnh.
    logic: Không ghi thân request hay phản hồi, giá trị cookie, header `Cookie` hoặc `Set-Cookie` vào log, audit hay Seq; chỉ ghi phương thức, đường dẫn, mã trạng thái và thời gian.
    violation: Một bí mật trong log là lỗi chặn phát hành.
    source: NFR2
```

## Tóm tắt

| Nhóm | Quy tắc | Nội dung |
|---|---|---|
| Seed | BR1.1–BR1.6 | Tạo, đổi mật khẩu, hủy phiên, một tài khoản, đầu vào rỗng, không lộ bí mật |
| Đăng nhập | BR2.1–BR2.3 | Phiên ngay khi cờ tắt, lỗi chung và băm giả, kiểm tra đầu vào |
| Phiên | BR3.1–BR3.6 | Tạo, hết hạn, mã lỗi, đăng xuất, trạng thái phiên, dọn |
| Cookie và CSRF | BR4.1–BR4.3 | Cờ cookie, header và Origin, không cache |
| Màn L1 | BR5.1–BR5.3 | Kiểm tra trường, khóa nút, lỗi mạng, xóa mật khẩu |
| Khung admin | BR6.1–BR6.4 | Chặn route, trang chủ tối thiểu, tải và lỗi, bố cục |
| Song ngữ | BR7.1–BR7.3 | Mặc định, ghi nhớ, dịch theo mã lỗi |
| Log | BR8.1 | Không ghi bí mật |

## Assumptions & Open Questions

### Assumptions

- Khi cờ `TwoFactorRequired` tắt ở U1, đăng nhập đúng mật khẩu tạo phiên ngay; U2 bật cờ và xóa nhánh này (`unit-of-work.md`). [assumption]
- Mật khẩu seed toàn khoảng trắng vẫn được nhận vì chủ site chọn chỉ cần không rỗng [Q2]; đây là một điểm yếu có chủ ý, rủi ro nằm ở chủ site. [assumption]
- Hash tự mô tả (phiên bản, số vòng, salt, giá trị) để nâng số vòng sau này mà không phá hash cũ. [assumption]
- Số vòng PBKDF2 cụ thể lớn hơn 210.000 và giá trị mặc định chốt ở Code Generation. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/functional-design/entities.md`
- `inception/user-stories/stories.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-summary.md`
- `inception/domain-design/components.md`
- `construction/u1-password-login/functional-design/functional-design-questions.md` ([Q1]–[Q4])
