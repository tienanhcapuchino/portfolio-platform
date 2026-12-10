# Functional Spec – u1-password-login

> **Cập nhật bởi u2-two-factor (2026-12-09):** cờ `ADMIN_TWO_FACTOR_REQUIRED` / `AdminAuth__TwoFactorRequired` và đường đăng nhập chỉ bằng mật khẩu mà tài liệu này mô tả **đã bị thay thế bởi U2**: `login` luôn chỉ cấp vé chờ (`pf_pending`), phiên chỉ do bước 2 hoặc thiết lập 2FA tạo ra. Biến mới là `ADMIN_ENCRYPTION_KEY` (bí mật). Xem `construction/u2-two-factor/` và `deploy/README.md` mục 1.8. Phần còn lại của tài liệu giữ nguyên là bản ghi của U1.

Đầu vào: `entities.md` và `rules.md` (cùng thư mục), `stories.md`, `mockups.md`, `interaction-spec.md`, `contract-summary.md`, và [Q1]–[Q4] trong `functional-design-questions.md`.

Tài liệu này là nguồn chính cho các quy trình và máy trạng thái của U1. Unit này là **walking skeleton** (lát cắt mỏng đầu tiên chạy xuyên suốt): từ lệnh seed trên VPS tới trang chủ admin tối thiểu, chưa có 2FA (cờ `TwoFactorRequired` tắt). Stories mà Unit này thực hiện: US1.1 (bước 1 và lỗi chung), US4.1 (phiên, đăng xuất, cookie, CSRF), US5.1 (khung tối thiểu), US6.1 (cơ chế song ngữ và L1), US7.1 (lệnh seed). Phần các story này thuộc Unit khác nằm trong `traceability.json`.

## Quy trình

### W1 – Seed tài khoản (US7.1)

1. Người vận hành chạy `docker exec portfolio-api-1 dotnet Portfolio.Api.dll seed-admin` với `ADMIN_SEED_EMAIL` và `ADMIN_SEED_PASSWORD` trong môi trường của lệnh.
2. Lệnh kiểm tra đầu vào: biến thiếu hoặc rỗng, email sai định dạng hoặc dài quá 254 ký tự thì in điều sai, thoát mã 2, chưa mở CSDL (BR1.5).
3. Chuẩn hóa email (cắt khoảng trắng, chữ thường).
4. Mở giao dịch đã tuần tự hóa (BR1.1) và đếm AdminAccount; lỗi hạ tầng bất ngờ thoát mã 1.
   - Chưa có: băm mật khẩu (BR1.1), tạo tài khoản, in `Admin account created`, thoát mã 0.
   - Có, cùng email: thay hash, đặt `updatedAt`, hủy mọi phiên chưa hủy (BR1.2, BR1.3), in `Admin password changed`, thoát mã 0.
   - Có, email khác: không ghi gì, in rằng chỉ có một tài khoản admin, thoát mã 3 (BR1.4).
5. Lệnh không in hay ghi mật khẩu ở bất kỳ bước nào (BR1.6, BR8.1).

### W2 – Đăng nhập bằng mật khẩu (US1.1 phần U1)

1. Người dùng mở admin; nếu chưa có phiên, admin hiện L1 (BR6.1).
2. Người dùng nhập email và mật khẩu rồi bấm Tiếp tục. Trường rỗng thì hiện lỗi dưới ô và dừng (BR5.1); đang gửi thì nút bị khóa (BR5.2).
3. Admin gửi `POST /api/admin/auth/login` với header `X-Portfolio-Admin: 1` và `Origin` cùng origin; thiếu một trong hai thì `403 forbidden` (BR4.2).
4. API kiểm tra đầu vào: thiếu hoặc sai định dạng thì `422 validation_failed` (BR2.3).
5. API tìm tài khoản theo email chuẩn hóa. Không có tài khoản thì vẫn băm giả một lần; có thì so hash mật khẩu (BR2.2).
6. Sai: `401 invalid_credentials`; admin hiện thông báo chung, giữ email, xóa mật khẩu và đặt focus vào ô mật khẩu (BR5.3).
7. Đúng và cờ `TwoFactorRequired` tắt: tạo AdminSession (BR3.1), dọn phiên cũ (BR3.6), đặt cookie `pf_session` (BR4.1) và trả `200 { "next": "session" }` (BR2.1).
8. Admin nhận `next = session`, tải trạng thái phiên (W3) và vào trang chủ.

### W3 – Phiên và trang chủ tối thiểu (US4.1, US5.1 phần U1)

1. Khi mở bất kỳ route nào trừ L1, admin gọi `GET /api/admin/auth/session`.
2. 200: hiện khung tối thiểu với lời chào kèm email; header có logo, `[VI|EN]`, menu tài khoản (BR6.2). Đang tải thì vùng chào hiện khung chờ; lỗi không phải 401 thì thông báo kèm Thử lại (BR6.3).
3. 401 (`unauthenticated` hoặc `session_expired`): chuyển về L1 (BR6.1, BR3.3). `404` JSON khi API chưa bật đăng nhập: màn "chưa bật đăng nhập" (BR6.5, BR3.7); `200` HTML hoặc lỗi mạng hoặc 5xx: lỗi "không kết nối được API" kèm Thử lại.
4. Mỗi request hợp lệ gia hạn idle (chỉ ghi khi quá 1 phút kể từ lần ghi trước) nhưng không vượt hạn tuyệt đối 7 ngày (BR3.2).

### W4 – Đăng xuất (US4.1)

1. Người dùng bấm Đăng xuất trong menu tài khoản.
2. Admin gọi `POST /api/admin/auth/logout` với header CSRF (BR4.2).
3. API hủy phiên hiện tại nếu có, xóa cookie và trả 204 kể cả khi phiên đã hết hạn (BR3.4).
4. Admin về L1 kèm thông báo ngắn; các phiên khác của tài khoản vẫn hoạt động.

### W5 – Ngôn ngữ (US6.1)

1. Lần đầu mở: chọn ngôn ngữ theo trình duyệt, ngôn ngữ khác thì tiếng Anh (BR7.1).
2. Bấm `[VI|EN]`: áp dụng ngay và ghi `pf-admin-lang` vào localStorage (BR7.2).
3. Mọi thông báo lỗi lấy từ từ điển theo mã lỗi; mã lạ dùng câu chung (BR7.3).

## Máy trạng thái của phiên

```mermaid
stateDiagram-v2
  [*] --> Active: đăng nhập đúng (BR3.1)
  Active --> Active: request hợp lệ, gia hạn idle (BR3.2)
  Active --> Revoked: đăng xuất hoặc seed đổi mật khẩu (BR3.4, BR1.3)
  Active --> Expired: idle 8 giờ hoặc quá 7 ngày (BR3.2)
  Revoked --> [*]: bị dọn khi tạo phiên mới (BR3.6)
  Expired --> [*]: bị dọn khi tạo phiên mới (BR3.6)
```

<!-- Text fallback: một phiên bắt đầu ở Active khi đăng nhập đúng; request hợp lệ giữ nó ở Active; đăng xuất hoặc seed đổi mật khẩu chuyển nó sang Revoked; quá 8 giờ idle hoặc 7 ngày chuyển sang Expired; cả hai trạng thái cuối bị dọn khi có phiên mới. -->

## Phản hồi của endpoint U1

| Endpoint | Thành công | Lỗi |
|---|---|---|
| `POST /api/admin/auth/login` | `200 { next: "session" }` + cookie | 401 `invalid_credentials`, 422 `validation_failed`, 400, 403 `forbidden` |
| `POST /api/admin/auth/logout` | 204 | 403 `forbidden` |
| `GET /api/admin/auth/session` | `200 { email, twoFactorEnabled:false, recoveryCodesRemaining:0, usedRecoveryCodeThisSession:false, expiresAt }` | 401 `unauthenticated` hoặc `session_expired` |

Mã 423 `account_locked` và 429 `rate_limited` được U3 thêm vào các endpoint này; U1 không khai chúng (`contract-summary.md`).

## Sơ đồ thực thể (suy ra từ `entities.md`)

```mermaid
erDiagram
  AdminAccount ||--o{ AdminSession : "có nhiều phiên (accountId)"
  AdminAccount {
    identifier id
    text email
    text passwordHash
    instant createdAt
    instant updatedAt
  }
  AdminSession {
    identifier id
    identifier accountId
    text tokenHash
    instant createdAt
    instant lastSeenAt
    instant expiresAt
    instant revokedAt
  }
```

## Tóm tắt quy tắc (suy ra từ `rules.md`)

| Nhóm | Quy tắc |
|---|---|
| Seed | BR1.1–BR1.6 |
| Đăng nhập | BR2.1–BR2.3 |
| Phiên | BR3.1–BR3.6 |
| Cookie và CSRF | BR4.1–BR4.3 |
| Màn L1 | BR5.1–BR5.3 |
| Khung admin | BR6.1–BR6.4 |
| Song ngữ | BR7.1–BR7.3 |
| Log | BR8.1 |

## Trường hợp biên đã xét

- Hai request đăng nhập cùng lúc: mỗi request tạo phiên riêng (nhiều phiên được phép [Q4]); không có bộ đếm lỗi ở U1 nên không có tranh chấp cần khóa hàng.
- Seed chạy song song hai lần: việc tạo được tuần tự hóa và bảng chỉ cho một bản ghi (BR1.1), nên một lần tạo, lần kia đổi mật khẩu (cùng email) hoặc dừng với mã 3 (email khác); không bao giờ có hai bản ghi tài khoản. Lỗi hạ tầng bất ngờ thoát mã 1.
- Đường đi sang U2: cột "đã dùng mã khôi phục" của phiên thêm ở U2 với mặc định false; nhánh theo cờ `TwoFactorRequired` nằm đúng một chỗ (bước 7 của W2) để U2 gỡ bỏ; các cột 2FA và khóa tài khoản thêm bằng migration cộng thêm.
- Các AC AC4.1.2 và AC5.1.1 chỉ được U1 làm một phần: toast hết phiên (U4) và khối trạng thái bảo mật với số mã còn lại (U2 cấp dữ liệu, U4 hiển thị) nằm ở Unit sau.
- Cookie bị sửa hay mã lạ: phiên không tìm thấy, trả `session_expired` nếu có cookie (BR3.3) và xóa cookie.
- Đồng hồ máy chủ nhảy lùi: `now - lastSeenAt` âm không làm phiên hết hạn; hạn tuyệt đối vẫn theo `expiresAt`.
- Email viết hoa hay có khoảng trắng đầu cuối: chuẩn hóa trước khi so (BR1.1, BR2.2).
- Mật khẩu có ký tự Unicode: băm theo byte UTF-8 của chuỗi gốc, không chuẩn hóa thêm.

## Assumptions & Open Questions

### Assumptions

- Hai giá trị cấu hình mới: `AdminAuth__AllowedOrigin` (BR4.2) và số vòng băm trong khoảng 210.000–5.000.000 (BR1.1); `contract-summary.md` mục C6 cần thêm biến `AdminAuth__AllowedOrigin` và mã thoát 1 (lỗi hạ tầng) cho `seed-admin` khi Contract Design được cập nhật. [assumption]
- Mã trả về khi có cookie nhưng phiên không tồn tại (cookie lạ) là `session_expired`; chỉ khi không có cookie mới là `unauthenticated`. [assumption]
- Thông báo ngắn sau đăng xuất là một dòng chữ trên L1 (không phải toast, vì toast hết phiên thuộc U4). [assumption]
- Admin gọi `GET session` ngay sau đăng nhập thay vì dùng thân của `login`, để chỉ có một nơi dựng trạng thái. [assumption]

### Open questions

None.

## Sources

- `construction/u1-password-login/functional-design/entities.md`
- `construction/u1-password-login/functional-design/rules.md`
- `inception/user-stories/stories.md`
- `inception/refined-mockups/mockups.md`
- `inception/refined-mockups/interaction-spec.md`
- `inception/contract-design/contract-summary.md`
- `construction/u1-password-login/functional-design/functional-design-questions.md` ([Q1]–[Q4])

## Bổ sung bởi U3 (u3-lockout-limits)

`seed-admin` nay cũng mở khóa tài khoản: trong cùng giao dịch nó đặt `failed_attempts` = 0, xóa `locked_until` và ghi một `SecurityEvent` `admin_seeded` (cả khi tạo mới lẫn khi đổi mật khẩu). Các hành vi khác của U1 giữ nguyên. Chi tiết: `construction/u3-lockout-limits/functional-design/rules.md` (BR25).
