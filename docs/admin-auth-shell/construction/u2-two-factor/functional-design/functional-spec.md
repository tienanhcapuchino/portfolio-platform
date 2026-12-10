# Functional Spec – u2-two-factor

Đầu vào: `entities.md`, `rules.md` (cùng Unit), `functional-spec.md` của U1, `contract-summary.md` (C1, C3, C4, C5, C6), `stories.md` (US1.1 phần bước 2, US1.2, US1.3, US2.1, US7.2), `unit-of-work.md`, và [Q1]–[Q3].

Phạm vi: xác thực hai bước cho đăng nhập admin. Sau bước 1 (mật khẩu, U1) hệ thống cấp một **vé chờ** và chủ site hoàn tất ở bước 2 bằng mã TOTP hoặc mã khôi phục, hoặc đi qua thiết lập 2FA lần đầu. Phiên đầy đủ (`pf_session`) chỉ được cấp khi bước 2 hoặc thiết lập hoàn tất. Lệnh `reset-admin-2fa` trên VPS xóa 2FA. Đường đăng nhập chỉ bằng mật khẩu của U1 bị gỡ (BR19.1).

Stories của Unit này: US1.1 (phần chuyển bước 2 và hạn vé: AC1.1.1, AC1.1.5, AC1.1.6; AC1.1.2–AC1.1.4 thuộc U1), US1.2, US1.3, US2.1, US7.2.

## Luồng chính

### W1. Đăng nhập bước 1 và chuyển bước (thay đổi `login` của U1)

1. Admin gửi `POST /api/admin/auth/login` (CSRF, giới hạn thân và kiểm mật khẩu như U1, BR2.2).
2. Mật khẩu sai: `401 invalid_credentials`, như U1.
3. Mật khẩu đúng: xóa vé cũ của tài khoản, dọn tối đa 100 vé hết hạn, tạo vé mới (BR11.1, BR11.4).
4. Tài khoản có `TotpCredential`: vé purpose = verify, hạn 5 phút, `200 { next: "verify" }`. Chưa có: purpose = setup, hạn 15 phút, `200 { next: "setup" }`. Cả hai đặt cookie `pf_pending` (HttpOnly, Secure, SameSite=Strict, `Path=/api/admin/auth`) và không đặt `pf_session`.
5. Admin chuyển sang L2 (`verify`) hoặc E1 (`setup`) (BR18.1).

### W2. Đăng nhập bước 2 bằng mã TOTP

1. L2 hiện ô mã, focus tự nhảy vào ô (BR18.2). Chủ site nhập mã 6 số, Enter hoặc bấm Tiếp tục.
2. `POST /api/admin/auth/2fa/verify` với `{ code, kind: "totp" }` (cookie `pf_pending`, CSRF).
3. Máy chủ kiểm vé (BR11.2): thiếu, lạ, hết hạn hoặc sai mục đích thì `401 session_expired` và xóa `pf_pending`.
4. `code` rỗng hoặc quá 64 ký tự: `422 validation_failed` (BR12.3). Giải mã khóa TOTP; thất bại là lỗi hệ thống `500` (BR17.3).
5. Mã khớp một trong ba bước T-1, T, T+1 và bước đó lớn hơn `lastUsedStep` (BR12.1, BR12.2): trong một giao dịch ghi `lastUsedStep`, xóa vé, tạo phiên mới (`usedRecoveryCode` = false); trả `204` kèm `pf_session`, xóa `pf_pending` (BR12.4). Admin vào trang chủ.
6. Mã sai hoặc đã dùng: `401 invalid_code`, vé và hạn không đổi (BR11.3); L2 hiện thông báo chung, xóa ô mã, ở lại bước 2 (BR18.3).

### W3. Đăng nhập bằng mã khôi phục

1. Ở L2 chủ site chọn "dùng mã khôi phục"; focus chuyển vào ô mới và thông báo qua `aria-live` (BR18.2).
2. `POST /api/admin/auth/2fa/verify` với `{ code, kind: "recovery" }`.
3. Chuẩn hóa mã (bỏ khoảng trắng và dấu gạch, chữ hoa); sai hình dạng thì `invalid_code` không tra CSDL (BR13.2). Ngược lại tính HMAC-SHA256 và cập nhật có điều kiện `usedAt` rỗng thành bây giờ (BR13.3).
4. Một hàng được cập nhật: trong cùng giao dịch xóa vé có điều kiện (đúng một hàng, BR11.4) và tạo phiên với `usedRecoveryCode` = true; `204` (BR13.5). Admin vào trang chủ; trang chủ thấy `usedRecoveryCodeThisSession` qua endpoint `session` (BR15.1) để U4 hiển thị nhắc "còn N mã".
5. Không hàng nào (mã không tồn tại, đã dùng): `401 invalid_code`, cùng thân như mã sai (BR13.4).

### W4. Thiết lập 2FA lần đầu (E1, ba bước)

1. Sau `next = setup`, E1 gọi `POST /api/admin/auth/2fa/setup/start`: vé purpose = setup còn hạn; sinh khóa 20 byte mới, mã hóa lưu vào vé; trả `{ secret, otpauthUri, expiresAt }` (BR14.1). Gọi lại trong cùng vé thay khóa chưa xác nhận bằng khóa mới.
2. Bước 1 của E1: admin dựng mã QR từ `otpauthUri` ở trình duyệt (có văn bản thay thế) và hiện khóa nhập tay. Chủ site thêm khóa vào ứng dụng xác thực.
3. Bước 2: nhập mã TOTP; `POST /api/admin/auth/2fa/setup/confirm` với `{ code }`. Sai: `invalid_code`, ở bước 2. Đúng và chưa confirm: sinh 10 mã khôi phục, lưu hash và `confirmedStep` vào vé, trả `200 { recoveryCodes: [10] }` dạng rõ, một lần (BR14.2). 2FA chưa có hiệu lực.
4. Bước 3: E1 hiện 10 mã (có nút chép và tải). Nút Hoàn tất chỉ bật khi tick "đã lưu mã"; nếu chủ site đóng tab hoặc rời đi, trình duyệt cảnh báo (BR18.6).
5. Hoàn tất: `POST /api/admin/auth/2fa/setup/complete` với `{ acknowledged: true }`. Trong một giao dịch tạo `TotpCredential` (khóa mã hóa, `lastUsedStep` = `confirmedStep`), 10 `RecoveryCode`, xóa vé, tạo phiên (`usedRecoveryCode` = false); `204` kèm `pf_session`, xóa `pf_pending` (BR14.3). Admin vào trang chủ.
6. Hết vé (15 phút) hoặc bỏ dở trước `complete`: không lưu gì; lần đăng nhập sau thiết lập lại từ đầu với khóa mới (BR14.4); admin về L1 với thông báo hết thời gian (BR18.5).

### W5. Lệnh đặt lại 2FA trên VPS

1. Người vận hành chạy `docker exec portfolio-api-1 dotnet Portfolio.Api.dll reset-admin-2fa` (qua `release.sh`, cùng mẫu `seed-admin`), không tham số.
2. Chưa có tài khoản admin: không ghi gì, thoát 3. Tham số lạ: thoát 2 (BR16.3).
3. Tài khoản có `TotpCredential`: trong một giao dịch xóa `TotpCredential`, mọi `RecoveryCode` và `PendingLogin` của tài khoản, hủy mọi `AdminSession`; in `2FA reset`, thoát 0 (BR16.1).
4. Không có `TotpCredential`: không ghi gì, in `2FA was not enabled`, thoát 0 (BR16.2).
5. Lần đăng nhập sau (mật khẩu đúng) cho `next = setup` và nhận 10 mã mới (AC7.2.2, BR11.1).

### W6. Đăng xuất và Quay lại

`logout` (U1) xóa cả `pf_session` và `pf_pending` và xóa vé tương ứng (BR11.5). Nút "Quay lại" ở L2 gọi `logout`, rồi về L1 (BR18.4).

## Vòng đời PendingLogin

```mermaid
stateDiagram-v2
    [*] --> Verify: login đúng, đã bật 2FA (hạn 5 phút)
    [*] --> SetupStarted: login đúng, chưa bật 2FA (hạn 15 phút)
    SetupStarted --> SetupStarted: setup/start lại (khóa mới)
    SetupStarted --> SetupConfirmed: setup/confirm đúng mã (10 mã khôi phục)
    SetupConfirmed --> SetupStarted: setup/start lại (khóa và mã mới)
    SetupConfirmed --> [*]: setup/complete (2FA bật, phiên cấp)
    Verify --> [*]: 2fa/verify đúng (phiên cấp)
    Verify --> Verify: invalid_code (không gia hạn)
    SetupStarted --> Expired: quá hạn
    SetupConfirmed --> Expired: quá hạn
    Verify --> Expired: quá hạn
    Verify --> [*]: logout hoặc login mới (vé bị thay)
    SetupStarted --> [*]: logout hoặc login mới
    SetupConfirmed --> [*]: logout hoặc login mới
    Expired --> [*]: dọn dần (BR11.4)
```

Văn bản thay thế: vé bắt đầu ở verify hoặc setup tùy tài khoản đã bật 2FA; setup đi qua trạng thái đã xác nhận rồi hoàn tất; mọi trạng thái đều có thể hết hạn hoặc bị thay bằng vé mới; mã sai không đổi trạng thái hay hạn.

## Bảng endpoint

| Endpoint | Thành công | Lỗi |
|---|---|---|
| `POST /api/admin/auth/login` (đổi) | `200 { next: "verify" \| "setup" }` + `pf_pending` | 401 `invalid_credentials`, 422, 400, 403 `forbidden` (như U1) |
| `POST /api/admin/auth/2fa/verify` | `204` + `pf_session`, xóa `pf_pending` | 401 `invalid_code` hoặc `session_expired`, 422 `validation_failed` (`kind` lạ hoặc `code` rỗng, quá dài), 413, 403, 400, 500 |
| `POST /api/admin/auth/2fa/setup/start` | `200 { secret, otpauthUri, expiresAt }` | 401 `session_expired`, 403, 500 |
| `POST /api/admin/auth/2fa/setup/confirm` | `200 { recoveryCodes: [10] }` | 401 `invalid_code` hoặc `session_expired`, 422 `validation_failed`, 413, 403, 500 |
| `POST /api/admin/auth/2fa/setup/complete` | `204` + `pf_session`, xóa `pf_pending` | 401 `session_expired`, 422 `validation_failed`, 403 |
| `GET /api/admin/auth/session` (mở rộng) | `200 { email, twoFactorEnabled, recoveryCodesRemaining, usedRecoveryCodeThisSession, expiresAt }` | 401 như U1 |
| `POST /api/admin/auth/logout` (mở rộng) | `204`, xóa cả hai cookie | 403 |

Mọi endpoint `2fa/*` thuộc nhóm `/api/admin` của U1 và khai báo `AllowAnonymous` (xác thực bằng vé `pf_pending`, không phải phiên): kiểm CSRF (`X-Portfolio-Admin`, `Origin`), giới hạn thân 4 KB, `Cache-Control: no-store`, và chỉ ánh xạ khi `AdminAuth__Enabled` bật. Phản hồi `423` và `429` do U3 thêm.

## Màn hình

| Màn | Nội dung |
|---|---|
| L2 (bước 2) | Tiêu đề, ô mã, chuyển đổi "mã ứng dụng" và "mã khôi phục", nút Tiếp tục (khóa khi đang gửi), Quay lại, vùng thông báo `aria-live`, nút ngôn ngữ; lỗi `invalid_code` thông báo chung (BR18.2–BR18.4) |
| E1 bước 1 | Hướng dẫn, mã QR (văn bản thay thế), khóa nhập tay, thời gian còn lại (BR18.6) |
| E1 bước 2 | Ô nhập mã TOTP xác nhận, lỗi `invalid_code` thông báo chung |
| E1 bước 3 | 10 mã khôi phục, nút chép và tải, ô tick "đã lưu mã", nút Hoàn tất bị khóa tới khi tick, cảnh báo khi rời trang |
| L1 | Thêm thông báo "hết thời gian xác minh, hãy đăng nhập lại" khi vé hết hạn (BR18.5) |

Mọi chuỗi mới có trong từ điển VI/EN của U1 (BR7.3); thông báo lỗi dịch theo mã lỗi ổn định, không lấy chữ từ API.

## Trường hợp biên

- Hai request `verify` song song với cùng một mã TOTP hoặc cùng một mã khôi phục: chỉ một thành công nhờ cập nhật có điều kiện (BR12.2, BR13.3).
- Mã TOTP vừa dùng để xác nhận thiết lập bị từ chối ở lần đăng nhập ngay sau (BR12.2).
- Đồng hồ máy lệch tới 30 giây vẫn được chấp nhận (±1 chu kỳ); lệch hơn thì `invalid_code`.
- Mở E1 ở hai tab cùng lúc: `login` ở tab sau thay vé của tab trước nên thao tác tiếp theo ở tab trước nhận `session_expired` và về L1.
- Mất phản hồi `confirm`: phải `setup/start` lại, nhận khóa và mã mới (BR14.2).
- `reset-admin-2fa` khi đang có phiên: mọi phiên bị hủy, request sau của admin nhận `session_expired` (U1).
- Khóa mã hóa đổi hoặc hỏng: `verify` trả `500`, không đánh dấu mã đã dùng (BR17.3); lệnh `reset-admin-2fa` vẫn chạy vì chỉ xóa bản ghi (không cần giải mã).

## Sơ đồ quan hệ thực thể (dẫn xuất từ entities.md)

```mermaid
erDiagram
    ADMIN_ACCOUNT ||--o| TOTP_CREDENTIAL : "có (2FA bật)"
    ADMIN_ACCOUNT ||--o{ RECOVERY_CODE : "có tối đa 10"
    ADMIN_ACCOUNT ||--o| PENDING_LOGIN : "có tối đa một vé"
    ADMIN_ACCOUNT ||--o{ ADMIN_SESSION : "có"
```

## Tóm tắt quy tắc (dẫn xuất từ rules.md)

| Nhóm | Quy tắc |
|---|---|
| Vé chờ | BR11.1–BR11.5 |
| TOTP | BR12.1–BR12.4 |
| Mã khôi phục | BR13.1–BR13.5 |
| Thiết lập | BR14.1–BR14.4 |
| Trạng thái phiên | BR15.1 |
| Đặt lại 2FA | BR16.1–BR16.3 |
| Mã hóa | BR17.1–BR17.3 |
| Màn hình | BR18.1–BR18.6 |
| Gỡ đường mật khẩu | BR19.1 |

## Assumptions & Open Questions

### Assumptions

- Việc dựng mã QR ở trình duyệt cần một thư viện nhỏ hoặc mã tự viết; lựa chọn thuộc NFR Requirements (kích thước bundle) chứ không đổi hành vi ở đây. [assumption]
- Nút chép và tải mười mã khôi phục ở E1 là tiện ích giao diện, không đổi hợp đồng; nội dung tải chỉ gồm các mã và ngày tạo. [assumption]
- Hai tab đăng nhập cùng lúc không được hỗ trợ ngoài việc tab sau thắng (vé duy nhất mỗi tài khoản). [assumption]
- Rủi ro khi chưa có U3, chấp nhận vì cổng deploy chặn production tới khi U3 xong: (1) thử mã TOTP trong hạn một vé (5 phút) chưa bị giới hạn số lần; (2) khi tài khoản chưa có 2FA, ai nhập đúng mật khẩu trước sẽ tự đăng ký TOTP của mình (với tài khoản chỉ có một chủ và Cloudflare Access đứng trước, và seed vừa tạo tài khoản xong thì chủ site đi qua thiết lập ngay); (3) rollback về SHA của U1 trên cơ sở dữ liệu đã có TotpCredential khôi phục đường chỉ-mật-khẩu của U1 và bỏ qua 2FA, nên không được rollback về U1 sau khi bật 2FA trên môi trường nào có dữ liệu thật. [assumption]
- Hai phần bị hoãn sang U3 theo `unit-of-work.md` dù bảng truy vết ghi OK: phần SecurityEvent của AC7.2.3 và nhánh "bị khóa" của AC1.1.6 (khóa tài khoản và SecurityAudit thuộc U3). [assumption]

### Open questions

None.

## Sources

- `construction/u2-two-factor/functional-design/entities.md`
- `construction/u2-two-factor/functional-design/rules.md`
- `construction/u2-two-factor/functional-design/functional-design-questions.md` ([Q1]–[Q3])
- `construction/u1-password-login/functional-design/functional-spec.md`
- `inception/contract-design/contract-summary.md`
- `inception/user-stories/stories.md`
- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-story-map.md`
