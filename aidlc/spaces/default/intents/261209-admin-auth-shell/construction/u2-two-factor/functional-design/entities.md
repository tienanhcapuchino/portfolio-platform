# Entities – u2-two-factor

Đầu vào: `components.md` (AdminIdentity: TotpCredential, RecoveryCode, PendingLogin; SecretProtector), `unit-of-work.md` (U2), `requirements.md` (FR3–FR6.9, FR10.2), `contract-summary.md` (C1, C3, C4, C5, C6), thực thể của U1 (`AdminAccount`, `AdminSession`), và [Q1]–[Q3] trong `functional-design-questions.md`.

U2 thêm ba thực thể mới (`TotpCredential`, `RecoveryCode`, `PendingLogin`) và một thuộc tính cho `AdminSession`. Việc tài khoản "đã bật 2FA" **không phải cột mới của `AdminAccount`**: tài khoản đã bật 2FA khi nó có một `TotpCredential` (bản ghi chỉ được tạo lúc hoàn tất thiết lập). Cột và bảng của khóa tài khoản (bộ đếm lỗi, `lockedUntil`, SecurityEvent) vẫn thuộc U3.

```yaml
entities:
  - name: TotpCredential
    description: Khóa TOTP của tài khoản, chỉ tồn tại sau khi thiết lập 2FA đã hoàn tất; sự tồn tại của nó là "2FA đã bật".
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: accountId, type: identifier, required: true, unique: true, references: AdminAccount, constraints: "tối đa một bản ghi cho mỗi tài khoản" }
      - { name: encryptedSecret, type: text, required: true, constraints: "khóa 20 byte đã mã hóa bằng SecretProtector (AES-256-GCM); khóa rõ không bao giờ lưu (BR17.1)" }
      - { name: enabledAt, type: instant, required: true, constraints: "thời điểm hoàn tất thiết lập" }
      - { name: lastUsedStep, type: integer, required: true, constraints: "bước thời gian (giây Unix chia 30) lớn nhất đã được chấp nhận; mã chỉ hợp lệ khi bước của nó lớn hơn giá trị này (chống phát lại, BR12.2); khởi tạo bằng bước của mã xác nhận lúc thiết lập" }
      - { name: createdAt, type: instant, required: true }
      - { name: updatedAt, type: instant, required: true }
    constraints:
      - "Xóa khi đặt lại 2FA (BR16.1); không bao giờ cập nhật khóa bí mật tại chỗ: muốn đổi khóa phải đặt lại rồi thiết lập lại."
    relationships:
      - { to: AdminAccount, cardinality: "0..1 – 1", direction: "TotpCredential → AdminAccount" }

  - name: RecoveryCode
    description: Một mã khôi phục dùng một lần; mỗi tài khoản đã bật 2FA có đúng 10 mã lúc tạo.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: accountId, type: identifier, required: true, references: AdminAccount }
      - { name: codeHash, type: text, required: true, unique: true, constraints: "HMAC-SHA256 (hex) của mã đã chuẩn hóa, khóa dẫn xuất từ khóa mã hóa bằng HKDF (BR13.2, BR17.1); mã rõ không lưu" }
      - { name: usedAt, type: instant, required: false, constraints: "đặt khi mã được dùng; rỗng nghĩa là còn dùng được" }
      - { name: createdAt, type: instant, required: true }
    constraints:
      - "Số mã còn lại = số bản ghi của tài khoản có `usedAt` rỗng (0 đến 10)."
      - "Xóa toàn bộ khi đặt lại 2FA (BR16.1); mười mã của một lần thiết lập được tạo trong cùng giao dịch với TotpCredential (BR14.3)."
    relationships:
      - { to: AdminAccount, cardinality: "0..10 – 1", direction: "RecoveryCode → AdminAccount" }

  - name: PendingLogin
    description: Vé chờ giữa bước 1 và bước 2 đăng nhập hoặc trong lúc thiết lập 2FA; cookie `pf_pending` giữ mã ngẫu nhiên, bảng chỉ giữ giá trị băm.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: accountId, type: identifier, required: true, unique: true, references: AdminAccount, constraints: "một vé cho mỗi tài khoản; tạo vé mới thay vé cũ (BR11.1)" }
      - { name: tokenHash, type: text, required: true, unique: true, constraints: "SHA-256 của mã ngẫu nhiên 32 byte" }
      - { name: purpose, type: enum, required: true, allowed: [verify, setup] }
      - { name: pendingTotpSecret, type: text, required: false, constraints: "chỉ khi purpose = setup và đã gọi start; khóa chưa xác nhận, đã mã hóa bằng SecretProtector" }
      - { name: pendingRecoveryCodeHashes, type: text, required: false, constraints: "danh sách 10 giá trị HMAC-SHA256 như codeHash (mảng JSON), chỉ có sau khi confirm thành công; có giá trị nghĩa là confirm đã xong (BR14.2)" }
      - { name: confirmedStep, type: integer, required: false, constraints: "bước thời gian của mã xác nhận lúc thiết lập; chuyển thành lastUsedStep khi hoàn tất, để mã đó không dùng lại ngay sau thiết lập (FR3.2)" }
      - { name: expiresAt, type: instant, required: true, constraints: "hạn tuyệt đối: tạo + 5 phút (verify) hoặc + 15 phút (setup); không gia hạn (BR11.3)" }
      - { name: createdAt, type: instant, required: true }
    constraints:
      - "Vé hết hạn hoặc đã dùng bị xóa; xóa dần tối đa 100 vé hết hạn mỗi lần `login` thành công (BR11.4)."
      - "Mã khôi phục rõ không bao giờ lưu, kể cả trong vé; chỉ có hash."
    relationships:
      - { to: AdminAccount, cardinality: "0..1 – 1", direction: "PendingLogin → AdminAccount" }

  - name: AdminSession
    description: Thực thể của U1, thêm một thuộc tính.
    attributes:
      - { name: usedRecoveryCode, type: boolean, required: true, default: false, constraints: "true khi phiên được tạo bằng một mã khôi phục (BR13.5); để endpoint `session` trả `usedRecoveryCodeThisSession` (BR15.1); migration thêm cột với giá trị mặc định false nên tương thích ngược" }
```

## Tóm tắt

Ba thực thể mới hỗ trợ ba việc: bản ghi lâu dài của 2FA (`TotpCredential`, `RecoveryCode`) và trạng thái chờ ngắn hạn (`PendingLogin`) giữ khóa chưa xác nhận cùng hash của mười mã khôi phục cho tới khi người dùng xác nhận đã lưu mã. Thiết lập bỏ dở không để lại gì ngoài một `PendingLogin` hết hạn nên không có 2FA nào "nửa bật". Bí mật chỉ tồn tại ở dạng mã hóa (khóa TOTP) hoặc băm (mã khôi phục, mã vé). Migration chỉ thêm ba bảng và một cột có giá trị mặc định nên image của SHA trước vẫn chạy trên schema mới.

## Assumptions & Open Questions

### Assumptions

- Khóa TOTP dài 20 byte (160 bit) từ bộ sinh số ngẫu nhiên mật mã, mã hóa dạng Base32 không đệm khi hiển thị theo chuẩn `otpauth`. [assumption]
- `confirmedStep` là một thuộc tính kỹ thuật của `PendingLogin` do thiết kế thêm để bảo đảm FR3.2 ngay sau thiết lập; không có yêu cầu riêng cho nó. [assumption]
- Mã khôi phục có 31 ký tự khả dụng (`23456789ABCDEFGHJKMNPQRSTUVWXYZ`, bỏ 0, 1, I, L, O), 10 ký tự, khoảng 49,5 bit; đủ với tấn công trực tuyến vì mỗi mã chỉ dùng một lần và bị giới hạn bởi khóa tài khoản ở U3. [Q2]
- Mã vé (256 bit ngẫu nhiên) băm bằng SHA-256 là đủ. Mã khôi phục chỉ có khoảng 49,5 bit nên không dùng SHA-256 trần: dùng HMAC-SHA256 với khóa dẫn xuất từ khóa mã hóa, để bản sao cơ sở dữ liệu bị rò rỉ không đủ dò ngoại tuyến. Rủi ro còn lại: kẻ có cả cơ sở dữ liệu và khóa mã hóa thì bẻ được; đổi khóa làm mã cũ vô hiệu. [assumption]

### Open questions

None.

## Sources

- `inception/domain-design/components.md`
- `inception/units-generation/unit-of-work.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-summary.md`
- `construction/u1-password-login/functional-design/entities.md`
- `construction/u2-two-factor/functional-design/functional-design-questions.md` ([Q1]–[Q3])
