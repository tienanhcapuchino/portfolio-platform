# Entities – u1-password-login

Đầu vào: `components.md` (AdminIdentity, AdminSessions), `unit-of-work.md` (U1), `requirements.md` (FR1, FR7, NFR8), và [Q1]–[Q4] trong `functional-design-questions.md`.

U1 chỉ thêm phần dữ liệu cần cho đăng nhập bằng mật khẩu và phiên. Các cột và bảng của 2FA (U2: `twoFactorEnabled`, khóa TOTP, mã khôi phục, trạng thái chờ) và khóa tài khoản (U3: bộ đếm lỗi, `lockedUntil`, SecurityEvent) được thêm ở Unit sau bằng migration cộng thêm, nên không nằm trong U1.

```yaml
entities:
  - name: AdminAccount
    description: Tài khoản admin duy nhất của chủ site, tạo hoặc cập nhật bằng lệnh seed.
    attributes:
      - { name: id, type: identifier, required: true, unique: true, constraints: "do ứng dụng sinh, không đoán được thứ tự" }
      - { name: email, type: text, required: true, unique: true, constraints: "đã cắt khoảng trắng và đổi sang chữ thường; so khớp luôn theo dạng này; tối đa 254 ký tự" }
      - { name: passwordHash, type: text, required: true, constraints: "chuỗi tự mô tả gồm phiên bản thuật toán, số vòng, salt ngẫu nhiên 16 byte và giá trị băm PBKDF2-HMAC-SHA512; không chứa mật khẩu rõ" }
      - { name: createdAt, type: instant, required: true }
      - { name: updatedAt, type: instant, required: true }
    constraints:
      - "Tối đa một bản ghi, được ép bằng một khóa duy nhất cố định của bảng và việc tạo được tuần tự hóa (BR1.1); email khác khi đã có tài khoản bị từ chối (BR1.4)."
      - "Mật khẩu đổi thì updatedAt đổi theo."
    relationships:
      - { to: AdminSession, cardinality: "1 – 0..n", direction: "AdminSession tham chiếu AdminAccount chỉ bằng accountId" }

  - name: AdminSession
    description: Phiên đăng nhập đầy đủ, lưu phía máy chủ; cookie chỉ giữ mã ngẫu nhiên, bảng chỉ giữ giá trị băm của mã.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: accountId, type: identifier, required: true, references: AdminAccount, constraints: "chỉ là giá trị, không có điều hướng thực thể sang AdminIdentity" }
      - { name: tokenHash, type: text, required: true, unique: true, constraints: "SHA-256 của mã ngẫu nhiên 32 byte; mã gốc không bao giờ lưu" }
      - { name: createdAt, type: instant, required: true }
      - { name: lastSeenAt, type: instant, required: true, constraints: "làm mới khi có request hợp lệ, nhưng chỉ ghi khi đã quá 1 phút kể từ lần ghi trước" }
      - { name: expiresAt, type: instant, required: true, constraints: "createdAt + 7 ngày, không đổi (hạn tuyệt đối)" }
      - { name: revokedAt, type: instant, required: false, constraints: "đặt khi đăng xuất hoặc khi seed đổi mật khẩu; rỗng nghĩa là chưa hủy" }
    constraints:
      - "Phiên hợp lệ khi chưa hủy, now < expiresAt và now - lastSeenAt < 8 giờ."
      - "Mỗi lần đăng nhập tạo phiên mới với mã mới; không dùng lại mã cũ."
      - "Cho phép nhiều phiên hợp lệ cùng lúc cho một tài khoản [Q4]."
    relationships:
      - { to: AdminAccount, cardinality: "n – 1", direction: "AdminSession → AdminAccount" }
```

## Tóm tắt

Hai thực thể: AdminAccount (một bản ghi) và AdminSession (nhiều bản ghi, hết hạn thì bị dọn). Dữ liệu nhạy cảm chỉ tồn tại dạng băm: mật khẩu (PBKDF2, [Q1]) và mã phiên (SHA-256). Migration chỉ tạo hai bảng mới nên tương thích ngược: image của SHA trước vẫn chạy được trên schema mới vì nó không đọc các bảng này (NFR8). Bảng AdminAccount có ràng buộc chỉ một bản ghi (khóa duy nhất cố định). Tên bảng, kiểu khóa và cách đặt thời điểm tạo, sửa theo quy ước của nhóm thuộc Code Generation.

## Assumptions & Open Questions

### Assumptions

- Mã phiên dài 32 byte ngẫu nhiên từ bộ sinh số ngẫu nhiên mật mã, băm bằng SHA-256 (mã đã đủ entropy nên không cần băm chậm). [assumption]
- Email tối đa 254 ký tự theo giới hạn địa chỉ thư thông dụng. [assumption]
- Chỉ ghi `lastSeenAt` khi quá 1 phút để một phiên bận không gây ghi CSDL ở mỗi request (theo `contract-summary.md`). [assumption]

### Open questions

None.

## Sources

- `inception/domain-design/components.md`
- `inception/units-generation/unit-of-work.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-summary.md`
- `construction/u1-password-login/functional-design/functional-design-questions.md` ([Q1]–[Q4])
