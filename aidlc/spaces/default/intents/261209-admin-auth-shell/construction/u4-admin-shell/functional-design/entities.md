# Entities – u4-admin-shell

Đầu vào: `components.md` (AdminApp: AdminShell, SidebarItem, trang chủ, thông báo), `unit-of-work.md` (U4), `requirements.md` (FR5.2, FR8.1, FR8.3, FR9.1–FR9.3), `contract-summary.md` (C1: endpoint `session`), `entities.md` của U1, U2 và U3, và [Q1]–[Q4] trong `functional-design-questions.md`.

U4 **không thêm bảng, cột hay endpoint nào** ở máy chủ ([Q2]). Các thực thể dưới đây là dữ liệu phía trình duyệt: một dạng xem của dữ liệu `session` đã có từ U2, và hai khóa lưu cục bộ. Hai thực thể phía máy chủ (`AdminAccount`, `AdminSession`) giữ nguyên.

```yaml
entities:
  - name: SecuritySummary
    description: Dạng xem phía trình duyệt của phản hồi `session` (đã có từ U2): chỉ để hiển thị khối trạng thái bảo mật và hai thông báo mã khôi phục. Không lưu ở đâu; mất khi tải lại và được lấy lại từ máy chủ.
    attributes:
      - { name: email, type: text, required: true, constraints: "hiện trong lời chào; không ghi vào log hay lưu cục bộ" }
      - { name: twoFactorEnabled, type: boolean, required: true, constraints: "luôn true với một phiên đầy đủ (BR19.1 của U2); vẫn hiển thị như trạng thái" }
      - { name: recoveryCodesRemaining, type: integer, required: true, min: 0, max: 10, constraints: "số mã khôi phục chưa dùng; nguồn duy nhất là máy chủ" }
      - { name: usedRecoveryCodeThisSession, type: boolean, required: true, constraints: "true khi phiên này được tạo bằng mã khôi phục (AdminSession.usedRecoveryCode của U2)" }
    constraints:
      - "Chỉ đọc: U4 không có thao tác nào đổi giá trị này; mọi thay đổi (dùng mã, đặt lại 2FA) xảy ra ở U2 và được thấy khi lấy lại `session`."
    relationships:
      - { to: AdminSession, cardinality: "1 – 1", direction: "SecuritySummary → AdminSession (phiên hiện tại)" }

  - name: RecoveryNoticeDismissal
    description: Cờ phía trình duyệt cho biết chủ site đã đóng nhắc "Còn N mã" trong phiên hiện tại ([Q2]). Chỉ ảnh hưởng nhắc đóng được; cảnh báo ≤ 2 mã không bao giờ bị cờ này tắt.
    attributes:
      - { name: dismissedForExpiresAt, type: instant, required: false, constraints: "lưu ở `sessionStorage` của tab, khóa cố định `admin-recovery-notice-dismissed`; giá trị là `expiresAt` của phiên đã đóng nhắc, nên chỉ có hiệu lực khi khớp phiên hiện tại; không chứa email, mã hay số mã" }
    constraints:
      - "Bị xóa khi đăng xuất, khi phiên hết hạn, khi đăng nhập mới và khi hoàn tất thiết lập 2FA; giá trị không khớp `expiresAt` của phiên hiện tại bị bỏ qua, nên cờ sót lại ở tab khác không ảnh hưởng phiên mới (BR28.3, BR28.4)."
      - "Tab khác của cùng trình duyệt không thấy cờ này nên nhắc hiện lại ở tab mới trong cùng phiên: độ lệch có chủ ý khỏi AC5.2.2 theo [Q2]."
    relationships: []

  - name: ThemePreference
    description: Lựa chọn sáng/tối của chủ site (AC5.1.4), nhớ cục bộ.
    attributes:
      - { name: choice, type: text, required: false, allowed_values: [light, dark], constraints: "lưu ở `localStorage`, khóa cố định `admin-theme`; vắng mặt nghĩa là theo hệ điều hành (BR29.1)" }
    constraints:
      - "Không chứa dữ liệu cá nhân; không bị xóa khi đăng xuất (là sở thích giao diện, như ngôn ngữ ở U1)."
    relationships: []

  - name: TurnstileSettings
    description: Cấu hình xác minh bot ở bước 1 (BR32.5); không phải bảng, chỉ là cấu hình ứng dụng.
    attributes:
      - { name: enabled, type: boolean, required: true, default: true, constraints: "chỉ Development và môi trường test được tắt; production từ chối khởi động nếu tắt" }
      - { name: siteKey, type: text, required: true, constraints: "công khai, đi vào `config.js` của admin" }
      - { name: expectedHostname, type: text, required: false, constraints: "hostname của admin; khi có thì kết quả `siteverify` phải khớp, bỏ qua với khóa test" }
      - { name: secretKey, type: text, required: true, constraints: "chỉ từ biến môi trường `Turnstile__SecretKey`; không bao giờ trong repository, ảnh Docker, CSDL hay log" }
    constraints:
      - "Token `turnstileToken` của request không được lưu và không được ghi log."
    relationships: []

  - name: AdminSession
    description: Phiên đã có từ U1 và U2; U4 chỉ đọc qua endpoint `session`.
    attributes: []
    constraints:
      - "U4 không đổi vòng đời phiên: hết sau 8 giờ không hoạt động hoặc 7 ngày (BR3 của U1); việc gọi lại `session` khi tab được chú ý lại tính là hoạt động như mọi lời gọi khác (BR30.2)."
    relationships: []
```

## Sơ đồ quan hệ thực thể

```mermaid
erDiagram
    ADMIN_SESSION ||--|| SECURITY_SUMMARY : "được đọc qua endpoint session"
    BROWSER ||--o| RECOVERY_NOTICE_DISMISSAL : "sessionStorage"
    BROWSER ||--o| THEME_PREFERENCE : "localStorage"
```

<!-- Text fallback: AdminSession được đọc thành SecuritySummary qua endpoint session; trình duyệt giữ tối đa một RecoveryNoticeDismissal (sessionStorage) và một ThemePreference (localStorage). -->

## Assumptions & Open Questions

### Assumptions

- Phản hồi `session` của U2 đã có đủ các trường cần cho U4 (`email`, `twoFactorEnabled`, `recoveryCodesRemaining`, `usedRecoveryCodeThisSession`, `expiresAt`); phần khung của U4 không đổi hợp đồng API (`unit-of-work.md`); chỉ `login` đổi vì BR32. [assumption]
- Các khóa `admin-recovery-notice-dismissed` và `admin-theme` là tên đề xuất, chốt ở Code Generation. [assumption]
- Giá trị cờ đóng nhắc là `expiresAt` của phiên (sửa sau review vòng 1) để cờ cũ không nuốt nhắc của phiên mới. [assumption]

### Open questions

None.

## Sources

- `inception/units-generation/unit-of-work.md` (U4)
- `inception/requirements-analysis/requirements.md` (FR5.2, FR8.1, FR8.3, FR9.1–FR9.3)
- `inception/contract-design/contract-summary.md` (C1)
- `construction/u2-two-factor/functional-design/entities.md`
- `inception/application-design/components.md`, `inception/units-generation/unit-of-work-story-map.md`
- `construction/u4-admin-shell/functional-design/functional-design-questions.md` ([Q1], [Q2])
