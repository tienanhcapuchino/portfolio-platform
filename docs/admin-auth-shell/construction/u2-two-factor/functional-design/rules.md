# Business Rules – u2-two-factor

Đầu vào: `entities.md` (cùng Unit), `functional-spec.md`, `contract-summary.md`, `requirements.md`, `stories.md`, quy tắc của U1 (`rules.md`, BR1.1–BR8.1), và [Q1]–[Q3] trong `functional-design-questions.md`. Mã quy tắc của U2 bắt đầu từ nhóm 11 để không trùng mã của U1.

Quy tắc U1 bị thay thế: **BR2.1** (đăng nhập đúng mật khẩu tạo phiên đầy đủ ngay khi cờ `TwoFactorRequired` tắt) không còn áp dụng: U2 bỏ cờ và đường đó theo [Q1] (BR19.1). Các quy tắc còn lại của U1 giữ nguyên.

```yaml
rules:
  # Nhóm 11 – Vé chờ (PendingLogin)
  - id: BR11.1
    statement: Đăng nhập đúng email và mật khẩu cấp một vé chờ, không cấp phiên.
    category: policy
    applies_to: [AdminAccount, PendingLogin, POST /api/admin/auth/login]
    trigger: Bước 1 thành công (BR2.2 của U1 xác minh mật khẩu).
    logic: >
      IF mật khẩu đúng THEN tạo vé mới và đặt cookie `pf_pending` (HttpOnly, SameSite=Strict, Path=/api/admin/auth,
      Max-Age tới hạn vé; cờ Secure theo `AdminAuth__SecureCookie` như `pf_session`, mặc định bật, chỉ môi trường
      E2E chạy HTTP đặt tắt). Xóa vé cũ và tạo vé mới là một giao dịch; hai `login` đồng thời của cùng tài khoản dẫn tới
      đúng một vé còn lại (khóa duy nhất theo tài khoản), bên thua thử lại (tối đa 8 lần; mỗi lần thua nghĩa là một login khác đã thắng). IF tài khoản có TotpCredential THEN purpose = verify, hạn tuyệt đối
      5 phút, phản hồi `{ next: "verify" }`. ELSE purpose = setup, hạn 15 phút, `{ next: "setup" }`. Vé cũ của tài
      khoản bị xóa (một vé cho mỗi tài khoản). Không bao giờ phản hồi `{ next: "session" }` và không đặt `pf_session`.
    violation: Không áp dụng.
    source: FR2.1, FR6.9, AC1.1.1, AC2.1.1, AC7.2.2

  - id: BR11.2
    statement: Mỗi endpoint của bước 2 và thiết lập chỉ nhận vé còn hạn đúng mục đích.
    category: validation
    applies_to: [PendingLogin, POST /api/admin/auth/2fa/*]
    trigger: Request tới `2fa/verify` hoặc `2fa/setup/*`.
    logic: >
      Vé hợp lệ khi cookie `pf_pending` có, băm khớp một vé, chưa hết hạn và đúng mục đích (verify cho `2fa/verify`,
      setup cho `2fa/setup/*`). IF thiếu, lạ, hết hạn hoặc sai mục đích THEN `401 session_expired` kèm
      `Set-Cookie` xóa `pf_pending` và `Cache-Control: no-store`; mọi đường này trả cùng một phản hồi.
    violation: 401 session_expired.
    source: FR6.9, AC1.1.5

  - id: BR11.3
    statement: Mã sai không gia hạn và không hủy vé.
    category: constraint
    applies_to: [PendingLogin]
    trigger: `invalid_code` ở bước 2, xác nhận thiết lập hoặc bất kỳ thao tác nào trên vé.
    logic: >
      IF mã sai THEN trả `invalid_code`, giữ nguyên vé và `expiresAt` (không gia hạn khi thao tác); người dùng thử
      lại cho tới khi hết hạn (khóa tài khoản do U3 thêm).
    violation: Không áp dụng.
    source: FR6.9, AC1.1.6

  - id: BR11.4
    statement: Vé chỉ dùng được một lần và vé hết hạn bị dọn dần.
    category: constraint
    applies_to: [PendingLogin]
    trigger: Đăng nhập hoặc hoàn tất thiết lập thành công; mỗi lần `login` thành công.
    logic: >
      Việc dùng vé là một câu xóa có điều kiện (xóa theo `id` và `expiresAt` còn hạn) và chỉ khi xóa được đúng một hàng thì
      bước 2 hoặc `complete` mới được tính là thành công; hai request cùng vé chỉ một cái qua cổng này, bên còn lại nhận
      `401 session_expired` dù mã của nó đúng. Câu xóa này, việc ghi `lastUsedStep` hoặc `usedAt` (hoặc tạo
      TotpCredential và RecoveryCode) và việc chèn AdminSession cùng nằm trong một giao dịch cơ sở dữ liệu. Việc dọn phiên
      hết hạn của U1 (BR3.6) chạy sau khi giao dịch đã chốt, ngoài giao dịch, nên lỗi dọn dẹp không làm hỏng việc
      đăng nhập. Phản hồi xóa cookie `pf_pending`. Hai `setup/complete` song song: bên thua khóa duy nhất của
      TotpCredential cũng nhận `401 session_expired`, không phải 500. Mỗi lần `login` thành công xóa tối đa 100 vé đã
      hết hạn.
    violation: Không áp dụng.
    source: FR6.9, AC1.1.6

  - id: BR11.5
    statement: Đăng xuất và "Quay lại" xóa vé chờ.
    category: policy
    applies_to: [PendingLogin, POST /api/admin/auth/logout]
    trigger: Admin gọi `logout`.
    logic: >
      `logout` (BR3.4 của U1: luôn 204) xóa cả `pf_session` và `pf_pending` và xóa vé tương ứng nếu băm khớp.
      Nút "Quay lại" ở L2 gọi `logout` để tiến độ bước 1 bị xóa cả ở máy chủ.
    violation: Không áp dụng.
    source: AC1.2.4

  # Nhóm 12 – Mã TOTP
  - id: BR12.1
    statement: Mã TOTP là 6 chữ số theo RFC 6238, chu kỳ 30 giây, SHA-1, chấp nhận lệch ±1 chu kỳ.
    category: calculation
    applies_to: [TotpCredential, POST /api/admin/auth/2fa/verify, POST /api/admin/auth/2fa/setup/confirm]
    trigger: Kiểm tra mã `kind = totp` hoặc mã xác nhận thiết lập.
    logic: >
      Bước hiện tại T = giây Unix / 30. Mã hợp lệ khi bằng mã tính từ khóa cho một trong các bước T-1, T, T+1; bước
      khớp là S. Thuật toán SHA-1 và 6 chữ số để tương thích mọi ứng dụng xác thực. So sánh bằng
      `CryptographicOperations.FixedTimeEquals` trên cả ba bước, không dừng sớm.
    violation: invalid_code.
    source: FR3.1, AC1.2.1, AC1.2.2

  - id: BR12.2
    statement: Một mã TOTP đã dùng không dùng lại được.
    category: constraint
    applies_to: [TotpCredential.lastUsedStep]
    trigger: Mã TOTP khớp ở bước 2 đăng nhập.
    logic: >
      Mã chỉ được chấp nhận khi bước khớp S lớn hơn `lastUsedStep`; việc ghi nhận là một câu cập nhật có điều kiện
      (`lastUsedStep < S`), nên hai request song song với cùng một mã chỉ một cái thành công; bên còn lại nhận
      `invalid_code`. Sau thiết lập, `lastUsedStep` bằng `confirmedStep` nên mã dùng để xác nhận cũng không dùng lại.
    violation: invalid_code.
    source: FR3.2, AC1.2.3

  - id: BR12.3
    statement: Mã sai về hình dạng hay sai giá trị cho cùng một phản hồi.
    category: validation
    applies_to: [POST /api/admin/auth/2fa/verify, POST /api/admin/auth/2fa/setup/confirm]
    trigger: Nhận trường `code`.
    logic: >
      IF `kind` khác `totp` hoặc `recovery` (chỉ ở `2fa/verify`), hoặc `code` rỗng, trống hoặc dài hơn 64 ký tự THEN
      `422 validation_failed`; thân vượt 4 KB là `413 request_too_large` (bộ lọc nhóm của U1). ELSE mọi giá trị khác (không đủ 6 chữ
      số, có chữ, sai giá trị, đã dùng) cho `401 invalid_code` với cùng thân; không phân biệt lý do.
    violation: 422 validation_failed hoặc 401 invalid_code.
    source: FR3.4, AC1.2.2, AC1.3.2

  - id: BR12.4
    statement: Bước 2 thành công tạo phiên đầy đủ và hủy vé trong một giao dịch.
    category: policy
    applies_to: [AdminSession, PendingLogin, TotpCredential]
    trigger: `2fa/verify` với mã TOTP đúng.
    logic: >
      Trong một giao dịch: ghi `lastUsedStep`, xóa vé, tạo `AdminSession` mới (BR3.1 của U1, `usedRecoveryCode` =
      false). Phản hồi `204` kèm `Set-Cookie` đặt `pf_session` mới và xóa `pf_pending`. IF giao dịch thất bại THEN không
      có phiên và vé còn nguyên.
    violation: Không áp dụng.
    source: FR3.4, AC1.2.1

  # Nhóm 13 – Mã khôi phục
  - id: BR13.1
    statement: Mã khôi phục có 10 ký tự, hiển thị thành hai nhóm 5.
    category: constraint
    applies_to: [RecoveryCode]
    trigger: Sinh mã lúc xác nhận thiết lập.
    logic: >
      Mỗi mã gồm 10 ký tự lấy ngẫu nhiên đều từ bộ chữ `23456789ABCDEFGHJKMNPQRSTUVWXYZ` (31 ký tự, bỏ 0, 1, I, L, O,
      khoảng 49,5 bit) bằng bộ sinh số ngẫu nhiên mật mã, hiển thị `XXXXX-XXXXX`. Mười mã của một lần thiết lập khác
      nhau từng đôi một; trùng thì sinh lại mã đó.
    violation: Không áp dụng.
    source: FR5.1, OQ0, [Q2]

  - id: BR13.2
    statement: Mã khôi phục khi nhập được chuẩn hóa trước khi so khớp.
    category: validation
    applies_to: [POST /api/admin/auth/2fa/verify]
    trigger: `kind = recovery`.
    logic: >
      Bỏ khoảng trắng và dấu gạch, đổi sang chữ hoa. IF kết quả không đúng 10 ký tự thuộc bộ chữ của BR13.1 THEN coi
      là sai (invalid_code), không tra CSDL. Ngược lại tính HMAC-SHA256 (khóa dẫn xuất từ `AdminAuth__EncryptionKey` bằng
      HKDF với nhãn riêng cho mã khôi phục, BR17.1) và so với `codeHash`. Dùng HMAC thay SHA-256 trần để một bản sao
      cơ sở dữ liệu bị rò rỉ không đủ để dò ngoại tuyến 49,5 bit; đổi khóa mã hóa làm các mã cũ vô hiệu (xem BR17.1).
    violation: invalid_code.
    source: FR3.3, [Q2]

  - id: BR13.3
    statement: Mỗi mã khôi phục dùng đúng một lần.
    category: constraint
    applies_to: [RecoveryCode.usedAt]
    trigger: Mã khôi phục khớp.
    logic: >
      Việc dùng mã là một câu cập nhật có điều kiện (`usedAt` rỗng); chỉ khi ghi được đúng một hàng thì mã được chấp
      nhận. Hai request song song với cùng một mã chỉ một cái thành công.
    violation: invalid_code.
    source: FR5.1, AC1.3.3

  - id: BR13.4
    statement: Mã khôi phục sai, không tồn tại hoặc đã dùng cho cùng một phản hồi.
    category: validation
    applies_to: [POST /api/admin/auth/2fa/verify]
    trigger: `kind = recovery` không được chấp nhận.
    logic: >
      Mọi trường hợp trả `401 invalid_code`, cùng thân và cùng mã trạng thái; phản hồi không cho biết mã "đã dùng"
      hay "sai".
    violation: invalid_code.
    source: AC1.3.2

  - id: BR13.5
    statement: Đăng nhập bằng mã khôi phục tạo phiên đánh dấu đã dùng mã.
    category: policy
    applies_to: [AdminSession.usedRecoveryCode, RecoveryCode]
    trigger: `2fa/verify` với mã khôi phục được chấp nhận.
    logic: >
      Trong một giao dịch: đánh dấu mã đã dùng, xóa vé, tạo `AdminSession` với `usedRecoveryCode` = true; phản hồi `204`
      như BR12.4.
    violation: Không áp dụng.
    source: FR3.3, AC1.3.1

  # Nhóm 14 – Thiết lập 2FA
  - id: BR14.1
    statement: Bắt đầu thiết lập sinh khóa mới và trả khóa nhập tay cùng URI otpauth.
    category: policy
    applies_to: [PendingLogin, POST /api/admin/auth/2fa/setup/start]
    trigger: Vé purpose = setup còn hạn gọi `setup/start`.
    logic: >
      Mỗi lần gọi sinh một khóa 20 byte mới, mã hóa lưu vào `pendingTotpSecret` (thay khóa chưa xác nhận trước đó và
      xóa `confirmedStep`, `pendingRecoveryCodeHashes` nếu có). Phản hồi `{ secret (Base32), otpauthUri,
      expiresAt }` với `expiresAt` là hạn của vé. `otpauthUri` có dạng
      `otpauth://totp/Portfolio%20Admin:<email>?secret=<Base32>&issuer=Portfolio%20Admin&algorithm=SHA1&digits=6&period=30`.
      Admin tự dựng mã QR từ URI ở trình duyệt; máy chủ không dựng ảnh.
    violation: 401 session_expired (BR11.2).
    source: FR4.1, AC2.1.2

  - id: BR14.2
    statement: Xác nhận thiết lập cần một mã TOTP đúng và trả mười mã khôi phục đúng một lần.
    category: policy
    applies_to: [PendingLogin, POST /api/admin/auth/2fa/setup/confirm]
    trigger: Vé purpose = setup đã có `pendingTotpSecret`.
    logic: >
      Kiểm mã theo BR12.1 trên khóa chưa xác nhận (không áp BR12.2). IF sai THEN `invalid_code`, vé nguyên (BR11.3). IF
      đúng và chưa confirm THEN sinh 10 mã (BR13.1), lưu `pendingRecoveryCodeHashes` và `confirmedStep` = bước
      khớp, trả `200 { recoveryCodes: [10] }` ở dạng rõ. 2FA chưa có hiệu lực. IF đã confirm hoặc chưa gọi `start` THEN
      `422 validation_failed`. Mất phản hồi confirm thì phải `setup/start` lại (khóa mới và mã mới), vì mã rõ không bao
      giờ trả lần hai.
    violation: invalid_code hoặc 422 validation_failed.
    source: FR4.1, FR4.2, AC2.1.3, AC2.1.4

  - id: BR14.3
    statement: Chỉ hoàn tất thiết lập mới bật 2FA và tạo phiên.
    category: policy
    applies_to: [TotpCredential, RecoveryCode, AdminSession, POST /api/admin/auth/2fa/setup/complete]
    trigger: Admin gửi `{ acknowledged: true }` sau khi tick đã lưu mã.
    logic: >
      IF `acknowledged` khác true hoặc vé chưa confirm THEN `422 validation_failed`. IF vé hết hạn hoặc sai mục đích
      THEN `401 session_expired` và không có gì được lưu (các mã vừa hiện không còn hiệu lực). Ngược lại trong một giao
      dịch: tạo `TotpCredential` (khóa mã hóa, `enabledAt` = bây giờ, `lastUsedStep` = `confirmedStep`), tạo 10
      `RecoveryCode` từ các hash đã chờ, xóa vé, tạo `AdminSession` (`usedRecoveryCode` = false). Phản hồi `204` kèm
      `pf_session`, xóa `pf_pending`.
    violation: 422 validation_failed hoặc 401 session_expired.
    source: FR4.2, AC2.1.4, AC2.1.5

  - id: BR14.4
    statement: Thiết lập bỏ dở không để lại 2FA hay mã nào.
    category: constraint
    applies_to: [PendingLogin, TotpCredential, RecoveryCode]
    trigger: Người dùng đóng tab hoặc vé hết hạn trước `complete`.
    logic: >
      Khóa và hash chỉ nằm trong vé nên vé hết hạn mang chúng đi. Không có TotpCredential hay RecoveryCode nào được tạo.
      Lần đăng nhập sau (BR11.1) vẫn cho `next: setup` với khóa mới.
    violation: Không áp dụng.
    source: FR4.2, AC2.1.5

  # Nhóm 15 – Trạng thái bảo mật trong phiên
  - id: BR15.1
    statement: Endpoint `session` trả trạng thái 2FA thật.
    category: policy
    applies_to: [GET /api/admin/auth/session, AdminSession.usedRecoveryCode]
    trigger: Request `session` có phiên hợp lệ.
    logic: >
      Trả `twoFactorEnabled` = tài khoản có TotpCredential (luôn true cho phiên mới sau U2),
      `recoveryCodesRemaining` = số RecoveryCode có `usedAt` rỗng (0 đến 10) và `usedRecoveryCodeThisSession` =
      `AdminSession.usedRecoveryCode`. Các trường còn lại như U1.
    violation: Không áp dụng.
    source: C1, AC1.3.1

  # Nhóm 16 – Lệnh đặt lại 2FA
  - id: BR16.1
    statement: Lệnh `reset-admin-2fa` xóa 2FA và hủy mọi phiên.
    category: policy
    applies_to: [TotpCredential, RecoveryCode, PendingLogin, AdminSession, lệnh reset-admin-2fa]
    trigger: Người vận hành chạy lệnh trên VPS.
    logic: >
      IF tài khoản có TotpCredential THEN trong một giao dịch xóa TotpCredential, mọi RecoveryCode và PendingLogin của
      tài khoản và hủy mọi AdminSession (`revokedAt`), in `2FA reset` rồi thoát 0. Không đổi bộ đếm lỗi hay trạng thái
      khóa (không có ở U2).
    violation: Không áp dụng.
    source: FR10.2, AC7.2.1, AC7.2.4

  - id: BR16.2
    statement: Đặt lại khi 2FA chưa bật không đổi gì.
    category: constraint
    applies_to: [lệnh reset-admin-2fa]
    trigger: Tài khoản không có TotpCredential.
    logic: >
      Không ghi gì (không hủy phiên), in `2FA was not enabled`, thoát 0.
    violation: Không áp dụng.
    source: AC7.2.5

  - id: BR16.3
    statement: Lệnh `reset-admin-2fa` có mã thoát và đầu ra không chứa bí mật.
    category: constraint
    applies_to: [lệnh reset-admin-2fa]
    trigger: Mỗi lần chạy.
    logic: >
      Mã thoát: 0 (đã đặt lại hoặc chưa bật), 3 (chưa có tài khoản admin), 1 (lỗi hạ tầng bất ngờ, như `seed-admin`), 2
      (đầu vào sai: tham số lạ, cùng nghĩa với mã 2 của `seed-admin`); hai mã 1 và 2 mở rộng bảng mã thoát của C5, vốn chỉ
      liệt kê 0 và 3 cho lệnh này. Chỉ in một trong các dòng cố định; không in khóa, mã hay email. Không có endpoint web nào làm việc
      này. Lệnh chỉ đụng bảng của portfolio, không ảnh hưởng dịch vụ khác trên VPS; việc ghi SecurityEvent do U3 thêm.
    violation: Mã thoát khác 0.
    source: FR10.2, FR10.3, AC7.2.3

  # Nhóm 17 – Mã hóa khóa TOTP
  - id: BR17.1
    statement: Khóa TOTP luôn lưu dạng mã hóa AES-256-GCM.
    category: constraint
    applies_to: [SecretProtector, TotpCredential.encryptedSecret, PendingLogin.pendingTotpSecret]
    trigger: Ghi hoặc đọc khóa TOTP.
    logic: >
      SecretProtector mã hóa bằng AES-256-GCM, khóa 32 byte lấy từ `AdminAuth__EncryptionKey` (base64), nonce 12 byte
      ngẫu nhiên mỗi lần, dữ liệu xác thực gắn mục đích và id tài khoản (`totp-secret:<accountId>`). Giá trị lưu có tiền
      tố phiên bản (`v1.`). Giải mã chỉ xảy ra ở `2fa/verify` với `kind = totp`, `setup/confirm` (giải mã khóa chờ) và
      khi hoàn tất thiết lập (chép khóa chờ vào TotpCredential); `kind = recovery` không cần giải mã. Từ cùng khóa mã hóa,
      HKDF dẫn xuất một khóa riêng cho HMAC của mã khôi phục (BR13.2). Chưa có quy trình đổi khóa: đổi
      `AdminAuth__EncryptionKey` làm khóa TOTP và mã khôi phục đã lưu không dùng được nữa, và cách duy nhất là
      `reset-admin-2fa` rồi thiết lập lại. Khóa rõ và khóa mã hóa không nằm trong repo, ảnh Docker hay CSDL.
    violation: Không áp dụng.
    source: FR4.3, NFR1, AC2.1.6

  - id: BR17.2
    statement: Thiếu khóa mã hóa thì API không khởi động.
    category: validation
    applies_to: [API khởi động]
    trigger: `AdminAuth__Enabled` = true.
    logic: >
      IF `AdminAuth__EncryptionKey` thiếu, không phải base64 hợp lệ hoặc không đúng 32 byte THEN API dừng ở khởi động với
      thông báo không chứa giá trị khóa. Khi `AdminAuth__Enabled` tắt (mặc định) khóa không bắt buộc.
    violation: API không khởi động.
    source: C6, FR4.3

  - id: BR17.3
    statement: Giải mã thất bại là lỗi hệ thống, không phải mã sai.
    category: constraint
    applies_to: [SecretProtector, POST /api/admin/auth/2fa/verify]
    trigger: Không giải mã được khóa đã lưu (khóa mã hóa sai hoặc dữ liệu hỏng).
    logic: >
      Trả `500` qua bộ xử lý lỗi hiện có, ghi một lỗi hệ thống không chứa khóa hay mã, không cộng vào bộ đếm lỗi (khi có
      ở U3) và không đánh dấu mã đã dùng.
    violation: 500.
    source: C3

  # Nhóm 18 – Màn L2 và E1
  - id: BR18.1
    statement: L1 chuyển màn theo `next`.
    category: policy
    applies_to: [LoginCard (L1), AdminApp]
    trigger: `login` trả 200.
    logic: >
      `next = verify` thì hiện L2 (bước 2), `next = setup` thì hiện E1 (thiết lập 2FA). Chưa có phiên đầy đủ nên mọi trang
      admin khác vẫn chuyển về L1 (BR6.1 của U1).
    violation: Không áp dụng.
    source: AC1.1.1, AC2.1.1

  - id: BR18.2
    statement: L2 nhận mã TOTP hoặc mã khôi phục với thao tác bàn phím rõ ràng.
    category: policy
    applies_to: [L2]
    trigger: Mở L2 hoặc đổi chế độ.
    logic: >
      Ô mã tự nhận focus; Enter gửi; chuyển giữa "mã ứng dụng" và "mã khôi phục" đưa focus vào ô mới và thông báo qua
      vùng `aria-live`. Nút gửi bị khóa khi đang gửi (không gửi hai lần). Không tự thử lại khi lỗi mạng; hiện "không kết
      nối được" kèm Thử lại (BR5.2 của U1).
    violation: Không áp dụng.
    source: AC1.2.5, AC1.1.4

  - id: BR18.3
    statement: L2 hiện một thông báo chung cho mã sai và ở lại bước 2.
    category: validation
    applies_to: [L2]
    trigger: API trả `invalid_code`.
    logic: >
      Hiện thông báo dịch theo mã lỗi `invalid_code` ("mã không hợp lệ"), xóa ô mã, giữ focus ở ô mã, ở lại L2. Không hiện
      lý do (đã dùng, đã phát lại, sai).
    violation: Không áp dụng.
    source: AC1.2.2, AC1.3.2, BR7.3

  - id: BR18.4
    statement: "Quay lại" ở L2 xóa tiến độ bước 1.
    category: policy
    applies_to: [L2]
    trigger: Bấm Quay lại.
    logic: >
      Gọi `logout` (BR11.5), về L1 với ô email giữ nguyên hoặc trống tùy trạng thái và ô mật khẩu trống.
    violation: Không áp dụng.
    source: AC1.2.4

  - id: BR18.5
    statement: Vé hết hạn đưa về L1 với thông báo.
    category: policy
    applies_to: [L2, E1]
    trigger: Một endpoint bước 2 hoặc thiết lập trả `401 session_expired`.
    logic: >
      Về L1 và hiện thông báo "hết thời gian xác minh, hãy đăng nhập lại"; mật khẩu phải nhập lại. Ở E1, các mã khôi phục
      vừa hiện không còn hiệu lực.
    violation: Không áp dụng.
    source: AC1.1.5, AC2.1.5

  - id: BR18.6
    statement: E1 gồm ba bước với cổng chặn ở bước 3.
    category: policy
    applies_to: [E1]
    trigger: `login` trả `next = setup`.
    logic: >
      Bước 1: gọi `setup/start`, hiện mã QR (dựng ở trình duyệt từ `otpauthUri`, có văn bản thay thế), khóa nhập tay và
      thời gian còn lại. Bước 2: nhập mã TOTP; đúng thì gọi `confirm` và sang bước 3, sai thì `invalid_code` và ở bước 2.
      Bước 3: hiện 10 mã khôi phục (một lần, có nút chép và tải), nút Hoàn tất chỉ bật khi tick "đã lưu mã", cảnh báo
      trước khi rời trang khi chưa hoàn tất. Hoàn tất gọi `complete` rồi vào trang chủ. Tải lại trang ở L2 hoặc E1
      làm mất trạng thái trong bộ nhớ của admin: lúc khởi động admin gọi `session` (BR6.1 của U1), nhận 401 và về L1; vé
      còn hạn cho tới khi `login` mới thay nó, nên người dùng đăng nhập lại và (ở E1) nhận khóa và mã mới.
    violation: Không áp dụng.
    source: FR4.1, AC2.1.2, AC2.1.3, AC2.1.4, AC2.1.5

  # Nhóm 19 – Bỏ đường chỉ-mật-khẩu
  - id: BR19.1
    statement: Không còn đường đăng nhập chỉ bằng mật khẩu và không còn cờ TwoFactorRequired.
    category: policy
    applies_to: [AdminAuthApi, cấu hình]
    trigger: Từ U2.
    logic: >
      `login` không bao giờ trả `next = session` và không tạo `pf_session` (U1 hiện trả hằng `session`, bị đổi); cờ
      `AdminAuth__TwoFactorRequired` chỉ còn trong Compose (`ADMIN_TWO_FACTOR_REQUIRED`), `.env.example`, README và tài
      liệu U1 nên bị gỡ khỏi đó (không có trong mã C#); mọi phiên đầy đủ chỉ được tạo bởi `2fa/verify` hoặc
      `2fa/setup/complete`. Thêm `AdminAuth__EncryptionKey` (`ADMIN_ENCRYPTION_KEY`, bí mật) vào Compose, `.env.example`,
      README và secret deploy; Compose E2E đặt một khóa thử cố định (không phải bí mật thật). Test và E2E của U1 chuyển
      sang đi qua bước 2 (E2E tự thiết lập 2FA qua giao diện, [Q3]). Máy khách của U1 phải đổi theo: `authApi.login` chấp
      nhận `verify` và `setup`, `AuthProvider` có trạng thái chờ (bước 2 và thiết lập). Nhóm `/api/admin` của U1 yêu cầu
      đăng nhập mặc định nên các endpoint `2fa/*` khai báo `AllowAnonymous` (xác thực bằng vé `pf_pending` thay vì
      phiên), vẫn qua bộ lọc CSRF của nhóm.
    violation: Không áp dụng.
    source: [Q1], unit-of-work.md
```

## Tóm tắt quy tắc

| Nhóm | Quy tắc |
|---|---|
| Vé chờ | BR11.1–BR11.5 |
| TOTP | BR12.1–BR12.4 |
| Mã khôi phục | BR13.1–BR13.5 |
| Thiết lập 2FA | BR14.1–BR14.4 |
| Trạng thái trong phiên | BR15.1 |
| Lệnh đặt lại 2FA | BR16.1–BR16.3 |
| Mã hóa khóa | BR17.1–BR17.3 |
| Màn L2 và E1 | BR18.1–BR18.6 |
| Bỏ đường chỉ-mật-khẩu | BR19.1 |

## Assumptions & Open Questions

### Assumptions

- SHA-1 và 6 chữ số được chọn vì mọi ứng dụng xác thực phổ biến hỗ trợ; đây là chọn của thiết kế, không phải của yêu cầu. [assumption]
- `422 validation_failed` cho `code` rỗng hoặc dài quá 64 ký tự, còn mọi giá trị khác là `invalid_code`, là mặc định thiết kế để không lộ lý do. [assumption]
- Tên nhà phát hành `Portfolio Admin` trong `otpauth` là mặc định thiết kế; đổi sau được vì chỉ ảnh hưởng nhãn trong ứng dụng xác thực. [assumption]
- Không có khóa tài khoản ở U2: số lần thử mã sai trong hạn của vé chưa bị giới hạn cho tới U3 (cổng deploy của Unit ghi rõ không deploy production trước U3). [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/functional-design/entities.md`
- `construction/u2-two-factor/functional-design/functional-design-questions.md` ([Q1]–[Q3])
- `construction/u1-password-login/functional-design/rules.md`
- `inception/contract-design/contract-summary.md`
- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/units-generation/unit-of-work.md`
