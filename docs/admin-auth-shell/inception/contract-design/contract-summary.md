# Contract Summary – đăng nhập admin và khung admin

Đầu vào: `unit-of-work.md`, `unit-of-work-dependency.md`, `components.md`, `decisions.md`, `requirements.md`, `stories.md`, và [Q1]–[Q2] trong `contract-design-questions.md`. Hợp đồng C4 của lần làm trước (`docs/inception/contract-design/contract-summary.md`) được mở rộng: đổi thiết lập 2FA thành ba endpoint, thêm `rate_limited`, trạng thái bảo mật trong `session`, và thêm các hợp đồng trong tiến trình, nginx và lệnh VPS. Quy tắc hợp đồng cũ vẫn áp dụng: một Unit chủ cho mỗi hợp đồng, không đánh số phiên bản, thay đổi phá vỡ sửa cả hai phía trong một PR, client TypeScript sinh lại từ `packages/api-client/openapi/portfolio-api.json` (`scripts/update-contract.ps1`).

## Contracts

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | U1 (mở rộng ở U2, U3, U4) | External: AdminApp trong trình duyệt | REST/HTTP, OpenAPI | U1 |
| C2 | U1 (nginx admin) | U1–U4 (API) | Chuyển tiếp HTTP cùng origin (shared schema) | U1 |
| C3 | U1 (mở rộng ở U2, U3) | AdminAuthApi, AdminOpsCommands | Giao diện trong tiến trình (shared schema) | U1 |
| C4 | U1 | AdminAuthApi, AdminOpsCommands | Giao diện trong tiến trình (shared schema) | U1 |
| C5 | U1 (seed), U2 (đặt lại 2FA) | External: người vận hành trên VPS | Lệnh dòng lệnh (shared schema) | U1 |
| C6 | U1, U2 | External: người vận hành (Compose, `.env`) | Cấu hình môi trường (shared schema) | U1 |

## C1 – Đăng nhập, 2FA và phiên admin (AdminApp → AdminAuthApi)

Dùng chung chuẩn lỗi `ProblemDetails` và `ErrorCodes` đã có (`invalid_credentials`, `account_locked`, `invalid_code`, `session_expired`, `unauthenticated`, `validation_failed`, `rate_limited`). Hai cookie: `pf_session` (phiên đầy đủ) và `pf_pending` (vé chờ ngắn hạn, chỉ gửi tới `/api/admin/auth`); cả hai `HttpOnly`, `Secure`, `SameSite=Strict`. Request thay đổi dữ liệu bắt buộc header `X-Portfolio-Admin: 1` và `Origin` khớp, thiếu thì `403 forbidden`.

```yaml
openapi: 3.1.0
info: { title: Portfolio Admin Auth API, version: "1" }
paths:
  /api/admin/auth/login:
    post:
      summary: Đăng nhập bước 1 bằng email và mật khẩu
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [email, password]
              properties:
                email: { type: string, format: email }
                password: { type: string }
      responses:
        "200":
          description: >
            Đúng mật khẩu. `next=verify` (cần bước 2) hoặc `next=setup` (cần thiết lập 2FA): cấp `pf_pending`
            (hạn 5 phút cho verify, 15 phút cho setup). `next=session` chỉ khi cờ TwoFactorRequired tắt (U1): cấp `pf_session`.
          content:
            application/json:
              schema:
                type: object
                required: [next]
                properties:
                  next: { type: string, enum: [verify, setup, session] }
        "401": { description: "invalid_credentials, lỗi chung cho email hoặc mật khẩu sai" }
        "422": { description: "validation_failed, thiếu email hoặc mật khẩu" }
        "423": { description: "account_locked, kèm header Retry-After (giây)" }
        "429": { description: "rate_limited, kèm header Retry-After" }
  /api/admin/auth/2fa/verify:
    post:
      summary: Đăng nhập bước 2 bằng mã TOTP hoặc mã khôi phục
      description: Cần cookie `pf_pending` còn hạn với mục đích verify.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [code, kind]
              properties:
                code: { type: string }
                kind: { type: string, enum: [totp, recovery] }
      responses:
        "204": { description: "Đã vào: cấp pf_session mới, xóa pf_pending; mã khôi phục dùng xong bị đánh dấu đã dùng" }
        "401": { description: "invalid_code (mã sai, đã dùng hoặc đã phát lại) hoặc session_expired (thiếu hoặc hết hạn pf_pending)" }
        "423": { description: "account_locked, kèm Retry-After; pf_pending bị hủy" }
        "429": { description: "rate_limited, kèm Retry-After" }
  /api/admin/auth/2fa/setup/start:
    post:
      summary: Bắt đầu thiết lập 2FA, nhận khóa bí mật và URI otpauth
      description: Cần `pf_pending` mục đích setup. Khóa mới mỗi lần gọi; admin tự dựng mã QR từ `otpauthUri`.
      responses:
        "200":
          description: Khóa và hạn của thiết lập
          content:
            application/json:
              schema:
                type: object
                required: [secret, otpauthUri, expiresAt]
                properties:
                  secret: { type: string, description: Khóa nhập tay dạng Base32 }
                  otpauthUri: { type: string }
                  expiresAt: { type: string, format: date-time }
        "401": { description: session_expired }
        "429": { description: rate_limited }
  /api/admin/auth/2fa/setup/confirm:
    post:
      summary: Xác nhận bằng một mã TOTP đúng và nhận 10 mã khôi phục (chỉ hiện một lần)
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [code]
              properties:
                code: { type: string }
      responses:
        "200":
          description: Mười mã khôi phục dạng rõ, chỉ trả một lần; 2FA chưa có hiệu lực
          content:
            application/json:
              schema:
                type: object
                required: [recoveryCodes]
                properties:
                  recoveryCodes: { type: array, minItems: 10, maxItems: 10, items: { type: string } }
        "401": { description: "invalid_code hoặc session_expired" }
        "423": { description: "account_locked; thiết lập bị hủy" }
        "429": { description: rate_limited }
  /api/admin/auth/2fa/setup/complete:
    post:
      summary: Hoàn tất thiết lập sau khi người dùng xác nhận đã lưu mã
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [acknowledged]
              properties:
                acknowledged: { type: boolean, enum: [true] }
      responses:
        "204": { description: "2FA có hiệu lực; cấp pf_session; xóa pf_pending" }
        "401": { description: "session_expired (thiết lập hết hạn: các mã vừa hiện không còn hiệu lực)" }
        "422": { description: "validation_failed nếu acknowledged khác true hoặc chưa gọi confirm" }
  /api/admin/auth/logout:
    post:
      summary: Đăng xuất, hủy phiên phía máy chủ và xóa cookie
      responses:
        "204": { description: OK (idempotent, kể cả khi đã hết phiên) }
  /api/admin/auth/session:
    get:
      summary: Trạng thái phiên hiện tại và trạng thái bảo mật
      responses:
        "200":
          description: Còn hạn
          content:
            application/json:
              schema:
                type: object
                required: [email, twoFactorEnabled, recoveryCodesRemaining, usedRecoveryCodeThisSession, expiresAt]
                properties:
                  email: { type: string }
                  twoFactorEnabled: { type: boolean }
                  recoveryCodesRemaining: { type: integer, minimum: 0, maximum: 10 }
                  usedRecoveryCodeThisSession: { type: boolean }
                  expiresAt: { type: string, format: date-time, description: Hạn tuyệt đối (7 ngày) của phiên }
        "401": { description: "unauthenticated (không có phiên) hoặc session_expired (phiên đã hết hạn)" }
```

- **Vòng đời `pf_pending`:** `Path=/api/admin/auth`, một vé duy nhất cho mỗi tài khoản: `login` thành công lần mới thu hồi vé cũ. Vé gắn với mục đích (verify hoặc setup); gọi sai mục đích trả `401 session_expired`. `invalid_code` giữ nguyên vé và hạn tuyệt đối (không gia hạn), cho thử lại. Vé bị hủy và phản hồi kèm `Set-Cookie` xóa (`Max-Age=0`) khi: đăng nhập hoặc hoàn tất thành công (204), `423 account_locked`, hoặc hết hạn.
- **Cookie phiên và đăng xuất:** `pf_session` có `Path=/api/` (dùng cho mọi endpoint admin sau này); `logout` xóa cả `pf_session` và `pf_pending`. AdminAuthApi quyết định `next` từ trạng thái tài khoản và cờ `TwoFactorRequired` (đã bật 2FA thì `verify`, chưa thì `setup`, cờ tắt thì `session`).
- **Thiết lập lặp lại:** `setup/start` gọi lại trong cùng vé thay khóa chưa xác nhận bằng khóa mới; `setup/confirm` chỉ thành công một lần cho mỗi khóa, gọi lại trả `422 validation_failed`; mất phản hồi `confirm` thì phải `setup/start` lại (khóa và mã mới), vì mã khôi phục dạng rõ không bao giờ được trả lần hai. [assumption]
- **Khi khóa:** khi tài khoản đang bị khóa, `login` trả `423` cho mọi email (không phân biệt email đúng hay sai) để `423` không dò được email; email không tồn tại trả `401 invalid_credentials` sau khi băm giả cùng chi phí và cộng vào bộ đếm chung của tài khoản duy nhất. [assumption]
- **Lỗi chung của lớp bảo vệ:** thiếu `X-Portfolio-Admin`, thiếu hoặc sai `Origin` trả `403 forbidden` (đóng khi thiếu); JSON hỏng trả `400`; `setup/start`, `setup/confirm`, `setup/complete` cũng trả `423` khi tài khoản đang khóa (FR6.6). Các mã `403`/`400` thuộc mọi endpoint POST dù không liệt kê lặp lại.
- **Không log:** không ghi thân request/response và giá trị cookie của `/api/admin/auth/*` vào log, audit hay Seq; redact header `Cookie` và `Set-Cookie`. Cờ `Secure` trong E2E: môi trường E2E chạy HTTP nên cờ này đặt qua cấu hình và test cookie ở mức API kiểm bản production.
- **Phiên hết hạn:** mọi endpoint admin trả `401 session_expired` (có phiên nhưng hết hạn hoặc đã hủy) hoặc `401 unauthenticated` (không có cookie); AdminApp coi cả hai là về màn đăng nhập. Mọi request có phiên hợp lệ làm mới hạn idle 8 giờ (chỉ ghi DB khi quá 1 phút kể từ lần ghi trước); hạn tuyệt đối 7 ngày không đổi nên thăm dò định kỳ không giữ phiên sống quá 7 ngày. Mã `423` cần được ánh xạ trong `ErrorMap` của Application (làm ở U3).
- **Không lộ trạng thái:** `401 invalid_credentials` giống nhau cho email không tồn tại hay mật khẩu sai; chỉ `423` cho biết khóa và thời điểm mở khóa qua `Retry-After`.
- **Thời gian chờ và thử lại phía client:** không thử lại tự động các request đăng nhập (tránh tính thêm lần sai); lỗi mạng cho người dùng bấm Thử lại.
- **Phân kỳ theo Unit:** U1 có `login` (chỉ `next=session`), `logout`, `session` (không có trường 2FA ngoài giá trị mặc định); U2 thêm `2fa/*` và các trường 2FA trong `session`, bỏ `next=session`; U3 thêm các phản hồi `423` và `429` (và ánh xạ `ErrorMap`) vào spec của mọi endpoint đã có; ở U1–U2 spec chưa khai hai mã này và C3 `VerifyPassword`/`VerifySecondFactor` chưa trả `Locked`; U4 không đổi hợp đồng. Giới hạn tần suất dùng khung `RateLimiting` hiện có: một policy có tên cho từng endpoint đăng nhập, xô theo endpoint và IP (không chung giữa các endpoint), cấu hình theo policy như các policy khác.

## C2 – nginx admin chuyển tiếp `/api/` (nginx → API)

```yaml
shared-schema:
  name: admin-api-proxy
  route: "location /api/ { proxy_pass http://api:8080; }"
  forwarded_headers:
    - CF-Connecting-IP   # chuyển nguyên vẹn từ Cloudflare
    - X-Forwarded-For
    - X-Forwarded-Proto
    - Host               # giữ Host của admin để kiểm tra Origin/Host
  rules:
    - Không đổi và không thêm header bảo mật của admin (CSP giữ `default-src 'self'`).
    - Địa chỉ nginx của admin nằm trong ClientAddress:TrustedProxies của API.
    - Không publish port; chỉ đi qua mạng Compose.
    - `location /api/` không có `add_header` riêng (một `add_header` trong `location` sẽ làm mất toàn bộ header bảo mật cấp server). Header `Cache-Control` cấp server dùng `map $cache_control`; thêm nhánh `~^/api/ ""` để nginx không thêm `Cache-Control` cho `/api/`, tránh header trùng.
    - API tự đặt `Cache-Control: no-store` trên mọi phản hồi `/api/admin/` (để Cloudflare và trình duyệt không cache phản hồi có cookie); header bảo mật của admin vẫn áp dụng ở cấp server.
```

## C3 – Giao diện AdminIdentity (AdminAuthApi, AdminOpsCommands → AdminIdentity)

```yaml
shared-schema:
  name: IAdminIdentity
  operations:
    - VerifyPassword(email, password) -> { Account, Result: Ok | Invalid | Locked(until) }          # U1; khóa ở U3
    - BeginPending(account, purpose: verify | setup) -> PendingTicket(token, expiresAt)              # U2
    - VerifySecondFactor(ticket, code, kind: totp | recovery) -> Ok(AccountId, UsedRecoveryCode) | InvalidCode | Locked | Expired  # U2
    - StartSetup(ticket) -> { Secret, OtpauthUri, ExpiresAt }                                          # U2
    - ConfirmSetup(ticket, code) -> { RecoveryCodes[10] } | InvalidCode | Locked | Expired            # U2
    - CompleteSetup(ticket) -> Ok(AccountId) | Expired                                                # U2
    - GetSecurityStatus(accountId) -> { TwoFactorEnabled, RecoveryCodesRemaining }                    # U2
    - SeedAccount(email, password) -> Created | PasswordChanged | RefusedOtherEmail                   # U1
    - ResetTwoFactor(accountId) -> Reset | NothingToReset                                              # U2
  rules:
    - Mọi cập nhật bộ đếm lỗi nguyên tử (U3); giải mã thất bại là lỗi hệ thống, không tính lần sai.
    - Mọi thao tác thay đổi khóa, seed, đặt lại 2FA ghi SecurityEvent qua SecurityAudit (từ U3).
```

## C4 – Giao diện AdminSessions (AdminAuthApi, AdminOpsCommands → AdminSessions)

```yaml
shared-schema:
  name: IAdminSessions
  operations:
    - Create(accountId, usedRecoveryCode) -> { Token, ExpiresAt }   # mã ngẫu nhiên mới mỗi lần; chỉ lưu hash; cờ usedRecoveryCode lưu theo phiên để `session` trả lại
    - Validate(token) -> { AccountId, UsedRecoveryCode } | Expired | Unknown   # làm mới hạn idle 8 giờ (chỉ ghi DB khi quá 1 phút kể từ lần ghi trước), tối đa 7 ngày
    - Revoke(token)
    - RevokeAll(accountId)                               # seed đổi mật khẩu, đặt lại 2FA
    - Purge()                                            # xóa dần phiên hết hạn hoặc đã hủy
```

## C5 – Lệnh VPS (người vận hành → API)

```yaml
shared-schema:
  name: admin-ops-commands
  invocation: "docker exec portfolio-api-1 dotnet Portfolio.Api.dll <lệnh>"   # cùng mẫu với seed-cv
  commands:
    seed-admin:
      unit: U1
      env: [ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD]
      exit_codes:
        0: "Đã tạo hoặc đã đổi mật khẩu (in `Admin account created` hoặc `Admin password changed`; không in mật khẩu)"
        2: "Thiếu hoặc rỗng biến môi trường bắt buộc"
        3: "Đã có tài khoản với email khác (từ chối)"
      effects: "Hủy mọi phiên khi đổi mật khẩu; giữ 2FA; không đổi bộ đếm lỗi hay trạng thái khóa"
    reset-admin-2fa:
      unit: U2
      exit_codes:
        0: "Đã xóa khóa TOTP và mã khôi phục, hoặc 2FA chưa bật (in `2FA reset` hoặc `2FA was not enabled`)"
        3: "Chưa có tài khoản admin"
      effects: "Hủy mọi phiên; buộc thiết lập 2FA ở lần đăng nhập sau; không đổi bộ đếm lỗi hay trạng thái khóa"
  rules:
    - Không in, không ghi log mật khẩu, mã hay khóa.
    - Không có endpoint web nào làm việc này.
```

## C6 – Cấu hình môi trường

```yaml
shared-schema:
  name: admin-auth-config
  variables:
    ADMIN_SEED_EMAIL:      { unit: U1, secret: false, used_by: seed-admin }
    ADMIN_SEED_PASSWORD:   { unit: U1, secret: true,  used_by: seed-admin, note: "chỉ cấp khi chạy lệnh, không giữ trong .env lâu dài" }
    AdminAuth__EncryptionKey: { unit: U2, secret: true, format: "base64 của 32 byte", used_by: API, note: "thiếu hoặc sai độ dài thì API không khởi động" }
    AdminAuth__TwoFactorRequired: { unit: U1, secret: false, default: false, note: "U2 bật và production từ chối khởi động nếu tắt" }
    RateLimiting (policy của từng endpoint đăng nhập): { unit: U3, secret: false, default: "10 request/phút/IP/endpoint", note: "khóa cấu hình cụ thể theo mẫu RateLimitingRegistration hiện có, chốt ở Functional Design" }
  rules:
    - Bí mật nằm trong `.env` quyền 600 hoặc GitHub Environment; không có trong repo, ảnh Docker hay CSDL.
```

## Quy tắc sở hữu và thay đổi hợp đồng

- Mỗi hợp đồng có đúng một Unit chủ; Unit chủ giữ spec và là nơi sửa đầu tiên. Hợp đồng mở rộng qua U2, U3: Unit sau chỉ thêm (endpoint, trường, mã lỗi), không đổi nghĩa phần của Unit trước, ngoại trừ việc U2 bỏ `next=session` có chủ đích.
- Thay đổi cộng thêm an toàn: người nhận bỏ qua trường lạ. Thay đổi phá vỡ chỉ được làm khi sửa cả hai phía trong cùng một PR (không có đánh số phiên bản); rollback về SHA trước vẫn chạy được nhờ migration tương thích ngược.
- Client TypeScript của admin sinh lại từ OpenAPI; `git diff` hoặc `tsc` phát hiện lệch.

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| C1 | Tên cookie `pf_session` và `pf_pending`, tên header `X-Portfolio-Admin` và đường dẫn `/2fa/setup/{start,confirm,complete}` là đề xuất, chốt ở Functional Design | U1, U2 |
| C1 | Định dạng mã khôi phục (độ dài, bộ ký tự) | U2 |
| C2 | Cách API tin header chuyển tiếp khi nginx admin là proxy (danh sách TrustedProxies cụ thể) | U1 (Infrastructure Design) |
| C5 | Có cần in SecurityEvent ra stdout của lệnh để người vận hành xác nhận hay không | U3 |
| C6 | Cách cấp `ADMIN_SEED_PASSWORD` mà không để lại trong lịch sử shell | U1 (Infrastructure Design) |

## Assumptions & Open Questions

### Assumptions

- Tên endpoint, cookie, header, biến môi trường và mã thoát ở trên là đề xuất của bước này dựa trên [Q1]–[Q2] và Domain Design, chưa được chủ site xác nhận riêng. [assumption]
- 10 request/phút/IP, `Cache-Control: no-store` cho `/api/admin/`, và việc `session` làm mới hạn idle là giả định của bước này. [assumption]

### Open questions

Xem bảng "Open questions" ở trên.

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/domain-design/components.md`
- `inception/domain-design/decisions.md`
- `inception/requirements-analysis/requirements.md`
- `inception/contract-design/contract-design-questions.md` ([Q1]–[Q2])
- `docs/inception/contract-design/contract-summary.md` (C4 cũ)
