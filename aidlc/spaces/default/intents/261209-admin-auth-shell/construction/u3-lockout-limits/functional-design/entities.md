# Entities – u3-lockout-limits

Đầu vào: `components.md` (AdminIdentity: bộ đếm, khóa; SecurityAudit: SecurityEvent), `unit-of-work.md` (U3), `requirements.md` (FR6.1–FR6.9, FR11.1, FR10), `contract-summary.md` (C4 và các ghi chú về 423/429), thực thể của U1 và U2 (`AdminAccount`, `PendingLogin`), và [Q1]–[Q4] trong `functional-design-questions.md`.

U3 thêm một thực thể mới (`SecurityEvent`) và hai thuộc tính cho `AdminAccount` (`failedAttempts`, `lockedUntil`). Trạng thái "đang khóa" **không phải cột riêng**: tài khoản đang khóa khi `lockedUntil` còn ở tương lai. Không thêm bảng cho giới hạn tần suất: bộ đếm theo IP nằm trong bộ nhớ của tiến trình API, như các chính sách giới hạn hiện có (đặt lại khi API khởi động lại).

```yaml
entities:
  - name: AdminAccount
    description: Tài khoản admin duy nhất (đã có từ U1); U3 thêm bộ đếm lỗi dùng chung và thời điểm mở khóa.
    attributes:
      - { name: failedAttempts, type: integer, required: true, default: 0, min: 0, max: 20, constraints: "không vượt ngưỡng cấu hình `MaxFailedAttempts` (mặc định 5, hợp lệ 1 đến 20, BR20.8); số lần sai liên tiếp tính chung cho mật khẩu sai, mã TOTP sai, mã khôi phục sai và mã sai ở bước xác nhận thiết lập 2FA (BR20.1); về 0 khi đăng nhập đúng qua cả hai bước (BR20.5) hoặc khi khóa hết hạn (BR20.6) hoặc khi lệnh seed chạy (BR25.3); chỉ tăng bằng một thao tác nguyên tử (BR20.2)" }
      - { name: lockedUntil, type: instant, required: false, constraints: "rỗng khi không khóa; đặt bằng thời điểm khóa cộng 60 phút khi lần sai thứ 5 xảy ra (BR20.3); không bao giờ đổi trong lúc đang khóa (BR20.4); giá trị đã qua nghĩa là khóa đã hết" }
    constraints:
      - "failedAttempts và lockedUntil chỉ do AdminIdentity và lệnh seed ghi; lệnh seed đặt về 0 và rỗng, lệnh đặt lại 2FA không đổi hai cột này (BR25.3)."
      - "Tài khoản đang khóa khi lockedUntil lớn hơn thời điểm hiện tại; đó là cách duy nhất xác định trạng thái khóa."
    relationships: []

  - name: SecurityEvent
    description: Một dòng ghi lại sự kiện bảo mật của tài khoản: khóa, seed hoặc đặt lại 2FA. Chỉ ghi thêm, không sửa, không xóa ở U3.
    attributes:
      - { name: id, type: identifier, required: true, unique: true }
      - { name: type, type: text, required: true, allowed_values: [account_locked, admin_seeded, two_factor_reset], constraints: "đóng: loại mới phải thêm bằng thay đổi thiết kế (BR23.1)" }
      - { name: occurredAt, type: instant, required: true }
      - { name: accountId, type: identifier, required: true, references: AdminAccount }
    constraints:
      - "Không có cột nào có thể chứa mật khẩu, mã TOTP, mã khôi phục, mã phiên, cookie, email hay địa chỉ IP (NFR2, BR23.2)."
      - "Giữ mãi: U3 không có tác vụ hay lệnh xóa SecurityEvent ([Q4])."
      - "Mỗi lần khóa có đúng một SecurityEvent loại account_locked, ghi cùng giao dịch với việc đặt lockedUntil (BR23.3)."
    relationships:
      - { to: AdminAccount, cardinality: "0..* – 1", direction: "SecurityEvent → AdminAccount" }

  - name: PendingLogin
    description: Vé chờ giữa bước 1 và bước 2 (đã có từ U2); U3 không đổi cấu trúc, chỉ thêm việc xóa vé khi khóa.
    attributes: []
    constraints:
      - "Khi tài khoản bị khóa, mọi vé của tài khoản bị xóa trong cùng giao dịch với việc khóa (BR20.7, [Q2]); phiên (AdminSession) giữ nguyên."
    relationships: []
```

## Tóm tắt

| Thực thể | Thay đổi ở U3 | Ghi chú |
|---|---|---|
| AdminAccount | Thêm `failedAttempts`, `lockedUntil` | Một tài khoản duy nhất, nên một bộ đếm chung (FR6.2) |
| SecurityEvent | Mới | Ba loại: `account_locked`, `admin_seeded`, `two_factor_reset`; không có bí mật, email hay IP |
| PendingLogin | Không đổi cấu trúc | Bị xóa khi khóa |
| AdminSession | Không đổi | Không bị hủy khi khóa ([Q2]) |

## Assumptions & Open Questions

### Assumptions

- Hai cột mới của `AdminAccount` có giá trị mặc định (0 và rỗng) nên migration cộng thêm, tương thích ngược với image của SHA trước. [assumption]
- Bộ đếm giới hạn tần suất theo IP chỉ nằm trong bộ nhớ, mất khi API khởi động lại; không lưu CSDL vì một người dùng và vì khóa tài khoản đã là lớp bảo vệ bền. [assumption]
- SecurityEvent không lưu IP: giữ nguyên thuộc tính đã chốt ở Domain Design (id, type, occurredAt, accountId). [assumption]

### Open questions

None.

## Sources

- `inception/domain-design/components.md` (SecurityAudit, AdminIdentity)
- `inception/requirements-analysis/requirements.md` (FR6, FR11, NFR2)
- `inception/units-generation/unit-of-work.md` (U3)
- `construction/u3-lockout-limits/functional-design/functional-design-questions.md` ([Q1]–[Q4])
