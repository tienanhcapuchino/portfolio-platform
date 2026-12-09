# Components – đăng nhập admin và khung admin (U4)

Đầu vào: `requirements.md`, `stories.md`, `architecture.md` và `component-inventory.md` (codekb), `team-practices.md`, và [Q1]–[Q4] trong `domain-design-questions.md`. Đây là các khối logic mới của U4; các thành phần đã có (Portfolio.Api, Application, Domain, Infrastructure, DbTools, admin, `@portfolio/api-client`, bộ giới hạn tần suất) là nền để các khối này đặt vào, không vẽ lại. Quyết định nằm trong `decisions.md`.

## Component catalogue

```yaml
components:
  - name: AdminIdentity
    summary: Tài khoản admin duy nhất, mật khẩu, xác thực hai bước (TOTP và mã khôi phục) và khóa tài khoản.
    behaviour: >
      Một tài khoản admin duy nhất, đăng nhập bằng email không phân biệt hoa thường. Mật khẩu lưu dạng hash có salt.
      Đếm lỗi dùng chung cho mật khẩu sai, mã TOTP sai và mã khôi phục sai (kể cả ở bước xác nhận thiết lập 2FA);
      sau 5 lần sai liên tiếp khóa cố định 60 phút, mọi lần thử khi đang khóa bị từ chối kể cả mật khẩu đúng mà
      không đổi giờ mở khóa; hết 60 phút hoặc đăng nhập đúng qua cả hai bước thì bộ đếm về 0. Email không tồn tại
      trả cùng lỗi chung và không tạo bộ đếm riêng. TOTP 6 số, 30 giây, lệch ±1 chu kỳ, một mã đã dùng không dùng
      lại trong cùng cửa sổ. Khóa bí mật TOTP lưu mã hóa (số phiên bản khóa và id tài khoản đi kèm làm dữ liệu xác
      thực thêm); giải mã thất bại là lỗi hệ thống, không tính vào bộ đếm lỗi. 10 mã khôi phục lưu dạng hash, mỗi mã
      dùng một lần. 2FA chỉ có hiệu lực khi người dùng hoàn tất thiết lập (đã xác nhận mã và đã chọn "đã lưu mã").
      Trạng thái chờ giữa các bước (PendingLogin) thuộc AdminIdentity vì nó giữ khóa TOTP đang thiết lập và hash của
      10 mã khôi phục vừa sinh (mã gốc chỉ trả về một lần khi xác nhận mã ở bước 2); khi hoàn tất thiết lập,
      AdminIdentity chuyển chúng thành TotpCredential và RecoveryCode trong một giao dịch rồi xóa PendingLogin. Hạn
      tuyệt đối 5 phút cho bước 2 đăng nhập và 15 phút cho thiết lập 2FA, không gia hạn, một lần dùng, hủy khi đăng
      nhập thành công hoặc khi bị khóa; được thử lại mã sai tới khi hết hạn hoặc bị khóa. Bỏ giữa chừng thì khóa
      TOTP đang thiết lập mất theo. Bộ đếm lỗi cập nhật nguyên tử (khóa hàng) để request song song không vượt 5 lần.
      PendingLogin hết hạn bị xóa dần mỗi lần có request đăng nhập mới.
    responsibilities:
      - Xác minh email và mật khẩu, trả lỗi chung khi sai.
      - Xác minh mã TOTP và mã khôi phục, chống phát lại.
      - Sinh khóa TOTP và 10 mã khôi phục khi thiết lập; kích hoạt 2FA khi hoàn tất.
      - Tạo, tiêu thụ và dọn trạng thái chờ (PendingLogin).
      - Quản lý bộ đếm lỗi và trạng thái khóa.
      - Tạo hoặc cập nhật tài khoản (seed) và đặt lại 2FA khi được lệnh VPS gọi.
    depends_on:
      - component: SecretProtector
        interaction: Mã hóa và giải mã khóa bí mật TOTP.
        style: sync
      - component: SecurityAudit
        interaction: Ghi SecurityEvent khi khóa, khi seed và khi đặt lại 2FA.
        style: sync
    dependents:
      - component: AdminAuthApi
        interaction: Gọi xác minh, thiết lập và kiểm tra trạng thái tài khoản.
      - component: AdminOpsCommands
        interaction: Seed tài khoản và đặt lại 2FA.
    external_dependencies:
      - name: PostgreSQL
        kind: database
        purpose: Lưu tài khoản, khóa TOTP mã hóa, mã khôi phục dạng hash.
    entities:
      - name: AdminAccount
        identifier: id
        attributes: [id, email, passwordHash, failedAttempts, lockedUntil, twoFactorEnabled, createdAt, updatedAt]
      - name: TotpCredential
        identifier: id
        attributes: [id, accountId, encryptedSecret, enabledAt, lastUsedStep]
        references:
          - entity: AdminAccount
            owned_by: AdminIdentity
            relationship: mỗi TotpCredential thuộc một AdminAccount
      - name: RecoveryCode
        identifier: id
        attributes: [id, accountId, codeHash, usedAt]
        references:
          - entity: AdminAccount
            owned_by: AdminIdentity
            relationship: mỗi RecoveryCode thuộc một AdminAccount
      - name: PendingLogin
        identifier: id
        attributes: [id, accountId, tokenHash, purpose, pendingTotpSecret, pendingRecoveryCodeHashes, expiresAt, consumedAt]
        references:
          - entity: AdminAccount
            owned_by: AdminIdentity
            relationship: mỗi PendingLogin thuộc một AdminAccount

  - name: AdminSessions
    summary: Phiên đăng nhập đầy đủ (tạo, kiểm tra, hủy, dọn).
    behaviour: >
      Phiên lưu trong PostgreSQL; cookie chỉ giữ mã ngẫu nhiên, bảng lưu hash của mã. Phiên hết hạn sau 8 giờ không
      hoạt động hoặc tối đa 7 ngày kể từ lúc đăng nhập; mỗi lần đăng nhập tạo mã phiên mới (không dùng lại mã cũ).
      Đăng xuất, seed đổi mật khẩu và đặt lại 2FA hủy phiên phía máy chủ. AdminSession chỉ giữ `accountId` dạng giá
      trị (không có điều hướng thực thể sang AdminIdentity), nên không có phụ thuộc chiều ngược lại. Phiên hết hạn
      hoặc đã hủy bị xóa dần mỗi lần tạo phiên mới.
    responsibilities:
      - Tạo, kiểm tra, gia hạn idle và hủy phiên.
      - Dọn phiên hết hạn hoặc đã hủy.
      - Sinh và so khớp mã ngẫu nhiên bằng hash.
    depends_on: []
    dependents:
      - component: AdminAuthApi
        interaction: Tạo phiên sau khi đăng nhập, kiểm tra phiên cho mọi request admin, hủy khi đăng xuất.
      - component: AdminOpsCommands
        interaction: Hủy mọi phiên khi seed đổi mật khẩu hoặc đặt lại 2FA.
    external_dependencies:
      - name: PostgreSQL
        kind: database
        purpose: Lưu phiên (hash mã).
    entities:
      - name: AdminSession
        identifier: id
        attributes: [id, accountId, tokenHash, createdAt, lastSeenAt, expiresAt, revokedAt]
        references:
          - entity: AdminAccount
            owned_by: AdminIdentity
            relationship: mỗi AdminSession thuộc một AdminAccount (chỉ bằng id)

  - name: SecretProtector
    summary: Mã hóa và giải mã bí mật nhỏ bằng khóa 256-bit lấy từ biến môi trường.
    behaviour: >
      AES-GCM với nonce ngẫu nhiên cho mỗi lần mã hóa; khóa 256-bit chỉ đọc từ biến môi trường lúc khởi động, không
      ghi ra đĩa, repo, ảnh Docker hay log. Thiếu hoặc sai độ dài khóa thì API không khởi động (fail fast).
      Không có key ring vì container API chạy `read_only`.
    responsibilities:
      - Mã hóa và giải mã giá trị (khóa TOTP).
      - Kiểm tra khóa khi khởi động.
    depends_on: []
    dependents:
      - component: AdminIdentity
        interaction: Bảo vệ khóa bí mật TOTP.
    external_dependencies:
      - name: Biến môi trường cấp qua `.env` quyền 600 hoặc GitHub Environment
        kind: other
        purpose: Nguồn của khóa mã hóa.
    entities: []

  - name: SecurityAudit
    summary: Ghi các SecurityEvent (khóa, seed, đặt lại 2FA) không chứa bí mật.
    behaviour: >
      Mỗi sự kiện có loại, thời điểm và id tài khoản; không ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên hay cookie.
      Cũng ghi ra log có cấu trúc (Seq) với cùng nội dung đã lọc.
    responsibilities:
      - Ghi SecurityEvent vào CSDL và log có cấu trúc.
    depends_on: []
    dependents:
      - component: AdminIdentity
        interaction: Ghi khóa, seed, đặt lại 2FA.
    external_dependencies:
      - name: PostgreSQL
        kind: database
        purpose: Lưu SecurityEvent.
      - name: Seq
        kind: other
        purpose: Log có cấu trúc.
    entities:
      - name: SecurityEvent
        identifier: id
        attributes: [id, type, occurredAt, accountId]

  - name: AdminAuthApi
    summary: Các endpoint đăng nhập admin, cookie phiên, chống CSRF và giới hạn tần suất.
    behaviour: >
      Endpoint dưới `/api/admin/auth/`: đăng nhập, xác minh bước 2, thiết lập 2FA, đăng xuất, thông tin phiên. Cookie
      `HttpOnly`, `Secure`, `SameSite=Strict`, cùng origin với admin (nginx chuyển tiếp `/api/`). Request thay đổi dữ
      liệu chỉ được nhận khi có header tùy biến `X-Portfolio-Admin: 1` và `Origin`/`Host` khớp origin của admin; nhờ cùng origin và
      `SameSite=Strict` nên không cần token CSRF lưu trữ và không dùng Antiforgery (cần key ring, bị loại bởi ADR-005).
      Mọi endpoint đăng nhập có giới hạn tần suất theo IP thật từ header Cloudflare đã tin
      cậy: vượt thì 429 `rate_limited` kèm `Retry-After`, xét trước khi tính lần sai. Trả mã lỗi ổn định
      (`invalid_credentials`, `invalid_code`, `account_locked` 423 kèm `Retry-After`, `session_expired`,
      `unauthenticated`, `rate_limited`); phiên hết hạn trả `session_expired`, không có phiên trả `unauthenticated`.
    responsibilities:
      - Nhận request, gọi AdminIdentity và AdminSessions, đặt và xóa cookie.
      - Bảo vệ mọi endpoint admin bằng kiểm tra phiên.
      - Áp giới hạn tần suất và CSRF.
    depends_on:
      - component: AdminIdentity
        interaction: Xác minh mật khẩu, mã và thiết lập 2FA.
        style: sync
      - component: AdminSessions
        interaction: Tạo, kiểm tra và hủy phiên (trạng thái chờ do AdminIdentity quản lý).
        style: sync
    dependents:
      - component: AdminApp
        interaction: Gọi qua HTTP cùng origin bằng `@portfolio/api-client`.
    external_dependencies:
      - name: Bộ giới hạn tần suất của Portfolio.Application
        kind: other
        purpose: Chính sách giới hạn theo cấu hình đã có.
    entities: []

  - name: AdminOpsCommands
    summary: Lệnh dòng lệnh trên VPS để seed tài khoản admin và đặt lại 2FA.
    behaviour: >
      Hai lệnh chạy qua Docker Compose như `seed-cv`: seed đọc email và mật khẩu từ biến môi trường, dừng với mã
      thoát khác 0 khi thiếu hoặc rỗng, tạo hoặc cập nhật mật khẩu và giữ 2FA, từ chối email khác khi đã có tài
      khoản; đặt lại 2FA xóa khóa TOTP và mã khôi phục, không làm gì nếu 2FA chưa bật. Cả hai hủy mọi phiên, không
      đụng bộ đếm lỗi và trạng thái khóa; SecurityEvent được AdminIdentity ghi khi lệnh gọi vào. Lệnh không cần khóa mã
      hóa TOTP (chỉ xóa, không giải mã). Không có endpoint web nào làm việc này (ADR-005 cũ).
    responsibilities:
      - Seed tài khoản; đặt lại 2FA.
      - Hủy phiên (SecurityEvent do AdminIdentity ghi).
    depends_on:
      - component: AdminIdentity
        interaction: Tạo hoặc cập nhật tài khoản, đặt lại 2FA.
        style: sync
      - component: AdminSessions
        interaction: Hủy mọi phiên.
        style: sync
    dependents: []
    external_dependencies:
      - name: Biến môi trường
        kind: other
        purpose: Email và mật khẩu khởi tạo.
    entities: []

  - name: AdminApp
    summary: Giao diện admin: đăng nhập, thiết lập 2FA, khung admin, trang chủ, song ngữ.
    behaviour: >
      SPA React trong `apps/admin`: LoginCard (L1, L2, L3), SetupWizard (E1), AdminShell và trang chủ (H1), từ điển
      Việt/Anh theo mã lỗi, nút `[VI|EN]` và sáng/tối (Could). Dùng shadcn/ui, Tailwind và `@portfolio/design-tokens`.
      Không lưu mật khẩu, mã hay mã khôi phục vào bộ nhớ trình duyệt; chỉ giữ cờ ngôn ngữ, sáng/tối và cờ đã đóng nhắc.
      Chuyển về đăng nhập khi API trả `session_expired` hoặc `unauthenticated`.
    responsibilities:
      - Trình bày các màn L1–L3, E1, H1 theo mockup.
      - Dịch thông báo theo mã lỗi; chuyển ngôn ngữ.
      - Điều hướng theo trạng thái phiên.
    depends_on:
      - component: AdminAuthApi
        interaction: Gọi các endpoint đăng nhập và thông tin phiên.
        style: sync
    dependents: []
    external_dependencies:
      - name: nginx của admin
        kind: other
        purpose: Phục vụ SPA và chuyển tiếp `/api/` sang API cùng origin.
    entities: []
```

## Component Diagram

```mermaid
graph LR
  AdminApp -->|HTTP cùng origin| AdminAuthApi
  AdminAuthApi --> AdminIdentity
  AdminAuthApi --> AdminSessions
  AdminOpsCommands --> AdminIdentity
  AdminOpsCommands --> AdminSessions
  AdminIdentity --> SecretProtector
  AdminIdentity --> SecurityAudit
```

<!-- Text fallback: AdminApp gọi AdminAuthApi; AdminAuthApi gọi AdminIdentity và AdminSessions; AdminOpsCommands cũng gọi AdminIdentity và AdminSessions; AdminIdentity gọi SecretProtector và SecurityAudit. Không có vòng. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| AdminIdentity | Tài khoản, mật khẩu, 2FA, khóa, trạng thái chờ | SecretProtector, SecurityAudit | AdminAuthApi, AdminOpsCommands | AdminAccount, TotpCredential, RecoveryCode, PendingLogin |
| AdminSessions | Phiên đầy đủ | — | AdminAuthApi, AdminOpsCommands | AdminSession |
| SecretProtector | Mã hóa bí mật bằng khóa từ môi trường | — | AdminIdentity | — |
| SecurityAudit | Ghi SecurityEvent | — | AdminIdentity | SecurityEvent |
| AdminAuthApi | Endpoint đăng nhập, cookie, CSRF, giới hạn | AdminIdentity, AdminSessions | AdminApp | — |
| AdminOpsCommands | Seed và đặt lại 2FA trên VPS | AdminIdentity, AdminSessions | — | — |
| AdminApp | Giao diện admin | AdminAuthApi | — | — |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| AdminAccount | AdminIdentity | id | id, email, passwordHash, failedAttempts, lockedUntil, twoFactorEnabled, createdAt, updatedAt | — |
| TotpCredential | AdminIdentity | id | id, accountId, encryptedSecret, enabledAt, lastUsedStep | AdminAccount |
| RecoveryCode | AdminIdentity | id | id, accountId, codeHash, usedAt | AdminAccount |
| AdminSession | AdminSessions | id | id, accountId, tokenHash, createdAt, lastSeenAt, expiresAt, revokedAt | AdminAccount |
| PendingLogin | AdminIdentity | id | id, accountId, tokenHash, purpose, pendingTotpSecret, pendingRecoveryCodeHashes, expiresAt, consumedAt | AdminAccount |
| SecurityEvent | SecurityAudit | id | id, type, occurredAt, accountId | — |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| AdminIdentity | PostgreSQL | database | Tài khoản, khóa TOTP mã hóa, mã khôi phục |
| AdminIdentity (thêm) | PostgreSQL | database | PendingLogin |
| AdminSessions | PostgreSQL | database | Phiên |
| SecretProtector | Biến môi trường | other | Khóa mã hóa 256-bit |
| SecurityAudit | PostgreSQL, Seq | database, other | SecurityEvent và log có cấu trúc |
| AdminAuthApi | Bộ giới hạn tần suất của Application | other | Chính sách theo cấu hình |
| AdminOpsCommands | Biến môi trường | other | Email, mật khẩu khởi tạo |
| AdminApp | nginx của admin | other | Phục vụ SPA, chuyển tiếp `/api/` |

## Rationale

| Component | Vì sao là khối riêng | Phương án khác đã loại |
|---|---|---|
| AdminIdentity | Quy tắc danh tính và khóa thay đổi cùng nhau, sở hữu mọi dữ liệu thông tin xác thực | Tách "Lockout" riêng: bộ đếm và 2FA luôn đổi trong cùng một giao dịch nên tách chỉ thêm gọi chéo (ADR-001) |
| AdminSessions | Vòng đời khác (phút, giờ, ngày), được lệnh VPS và API dùng chung, không biết gì về mật khẩu | Gộp vào AdminIdentity: lệnh VPS phải kéo cả logic 2FA chỉ để hủy phiên |
| SecretProtector | Một mối quan tâm bảo mật nhỏ, dễ kiểm thử, có thể đổi sang khóa luân phiên sau | Dùng Data Protection (ADR-005) |
| SecurityAudit | Nhiều component ghi sự kiện; sau này các Unit khác dùng lại | Ghi thẳng vào log: mất truy vết lâu dài |
| AdminAuthApi | Lớp HTTP, cookie và CSRF khác tốc độ thay đổi với logic | Đặt trong AdminIdentity: trộn HTTP vào miền |
| AdminOpsCommands | Chạy ngoài tiến trình web, đường vào duy nhất khôi phục | Endpoint web (ADR-005 cũ bị loại) |
| AdminApp | SPA tách khỏi API, có chu kỳ triển khai riêng | — |

## Assumptions & Open Questions

### Assumptions

- Các giá trị đánh dấu [assumption] của requirements và stories (băm mật khẩu, TOTP ±1, chờ 5 và 15 phút, 10 request/phút/IP, nhiều phiên đồng thời) được dùng nguyên ở đây. [assumption]
- `pendingTotpSecret` và hash 10 mã khôi phục nằm trong PendingLogin (khóa TOTP mã hóa) để thiết lập dở dang tự mất; mã khôi phục gốc chỉ trả một lần ở bước 2. [assumption]
- CSRF dùng header tùy biến cộng kiểm tra `Origin`/`Host` thay token lưu trữ, dựa vào cùng origin và `SameSite=Strict`. [assumption]

### Open questions

- Thuật toán băm mật khẩu cụ thể và tham số chốt ở Functional Design.
- Định dạng mã khôi phục và chính sách độ mạnh mật khẩu chốt ở Functional Design (OQ0).
- Chi tiết route nginx `/api/` và biến môi trường chốt ở Infrastructure Design.

## Sources

- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `aidlc/spaces/default/codekb/portfolio-platform/architecture.md`
- `aidlc/spaces/default/codekb/portfolio-platform/component-inventory.md`
- `inception/practices-discovery/team-practices.md`
- `inception/domain-design/domain-design-questions.md` ([Q1]–[Q4])
- `docs/inception/domain-design/decisions.md` (ADR-004, ADR-005 của lần làm trước)
