# Functional Spec – u3-lockout-limits

Đầu vào: `entities.md` và `rules.md` (cùng Unit), `unit-of-work.md` (U3), `unit-of-work-story-map.md`, `stories.md` (US3.1, US8.1; phần SecurityEvent của AC7.2.3 và nhánh "bị khóa" của AC1.1.6 do U1 và U2 để lại), `requirements.md` (FR6, FR10, FR11), `contract-summary.md` (423, 429, vòng đời `pf_pending`), `functional-spec.md` của U1 và U2, và [Q1]–[Q4].

U3 thêm khóa tài khoản và giới hạn tần suất lên các luồng của U1 và U2, ghi SecurityEvent, và thêm màn L3 (trạng thái bị khóa của L1) cùng Alert 429. Mọi luồng của U1 và U2 giữ nguyên khi không bị khóa và không vượt ngưỡng; phần dưới chỉ mô tả điểm khác.

## Luồng chính

### W1. Thứ tự kiểm chung của năm endpoint đăng nhập (BR21.1)

1. Giới hạn tần suất theo IP và endpoint: vượt 10 request/phút thì `429 rate_limited` kèm `Retry-After`, dừng ở đây (BR22.1, BR22.4).
2. Bảo vệ chung của U1 và U2: CSRF (`X-Portfolio-Admin`, `Origin`), giới hạn thân, JSON, kiểm đầu vào (`403`, `400`, `422`).
3. Tài khoản đang khóa (`lockedUntil` ở tương lai): `423 account_locked` kèm `Retry-After`, xóa `pf_pending`, dừng ở đây; không kiểm mật khẩu hay vé, không đổi bộ đếm hay giờ mở khóa (BR20.4, BR21.3, BR21.7).
4. Chỉ khi qua ba bước trên mới đến kiểm vé (BR11.2) hoặc băm mật khẩu (BR2.2).

### W2. Đăng nhập bước 1 có tính lần sai

1. Sau W1, `login` kiểm email và mật khẩu như U1.
2. Mật khẩu sai hoặc email không tồn tại (băm giả cùng chi phí): cộng một lần sai vào bộ đếm chung (W5). Lần đó chưa khóa thì `401 invalid_credentials`; lần đó làm khóa thì `423` (BR21.2, BR20.3).
3. Mật khẩu đúng: như U2 (cấp vé, `{ next: verify|setup }`); trước khi xóa vé cũ và chèn vé mới, cập nhật có điều kiện "không đang khóa" trên hàng tài khoản; không khớp (một lần khóa vừa commit) thì `423`, không có vé nào sống sót (BR21.8). Bộ đếm **không** đổi (chỉ đăng nhập qua cả hai bước mới đặt về 0, BR20.5).

### W3. Bước 2 và thiết lập có tính lần sai

1. `2fa/verify` (TOTP hoặc mã khôi phục) và `2fa/setup/confirm` chạy như U2 sau W1.
2. Thứ tự trong giao dịch bước 2 (BR21.8): trước hết cập nhật có điều kiện hàng tài khoản ("không đang khóa", đặt bộ đếm về 0); không khớp thì `423`. Sau đó xóa vé (không khớp thì `401 session_expired`), rồi kiểm mã và tạo phiên.
3. Mã sai: giao dịch bước 2 hủy để vé và bộ đếm cũ còn nguyên (BR11.3); sau đó lần sai được cộng trong giao dịch riêng, commit xong mới phản hồi (BR21.5). Chưa khóa thì `401 invalid_code`, vé và hạn không đổi. Làm khóa thì xóa vé, `423` (BR20.7).
4. Mã đúng: giao dịch bước 2 commit, tạo phiên và bộ đếm về 0; nếu một lần khóa đã commit trước đó thì cập nhật tài khoản không khớp, hủy, trả `423` và không có phiên, không bao giờ `session_expired` (BR20.5, BR21.6).
5. `setup/start` và `setup/complete` không có lần sai để tính; chỉ chịu W1 (khóa và giới hạn tần suất), và `setup/complete` tạo phiên theo bước 3.

### W4. Khóa tài khoản (trong W5)

1. Thao tác nguyên tử cộng lần sai và, nếu đạt 5, đặt `lockedUntil = bây giờ + 60 phút` (BR20.2, BR20.3).
2. Cùng giao dịch: xóa mọi `PendingLogin` của tài khoản và ghi một `SecurityEvent` `account_locked` (BR20.7, BR23.3). Phiên đang đăng nhập giữ nguyên.
3. Phản hồi `423 account_locked` kèm `Retry-After` = số giây tới `lockedUntil` làm tròn lên, xóa `pf_pending`.
4. Ghi log có cấu trúc cùng ba trường của SecurityEvent, không chứa bí mật, email hay IP (BR23.2).

### W5. Cộng một lần sai (thao tác nguyên tử)

1. Đầu vào: một lần thử sai được tính (BR21.4). Một câu lệnh có điều kiện duy nhất (không đọc rồi ghi).
2. Đang khóa: không đổi gì, kết quả "đang khóa" (không ghi SecurityEvent).
3. Khóa đã hết hạn: coi bộ đếm là 0 và xóa `lockedUntil`, rồi cộng 1 (BR20.6).
4. Cộng 1; đạt ngưỡng thì khóa (W4) và kết quả "vừa khóa"; chưa đạt thì kết quả "chưa khóa".
5. Lỗi lưu trữ: giao dịch hủy, `500`, bộ đếm không tăng (BR23.4).

### W6. Màn hình bị khóa L3 và Alert 429

1. `login` trả `423` (kể cả lần sai thứ 5): thẻ L1 hiện thông báo khóa kèm giờ mở khóa HH:mm (giờ hiện tại của trình duyệt cộng `Retry-After`); form vẫn hiển thị và gửi lại được (BR24.1).
2. `2fa/verify` hoặc `2fa/setup/*` trả `423`: bỏ L2 hoặc E1, về L1 ở trạng thái trên, không giữ mã đã nhập (BR24.2).
3. Bất kỳ endpoint nào trả `429`: Alert "Quá nhiều yêu cầu, thử lại sau N giây"; màn hình ở nguyên bước, vé không mất, cho gửi lại (BR24.3).
4. Thông báo lấy từ từ điển VI/EN theo mã `account_locked` và `rate_limited` (BR24.4).

### W7. Lệnh vận hành ghi SecurityEvent

1. `seed-admin` (U1): trong cùng giao dịch với tạo tài khoản hoặc đổi mật khẩu, ghi `SecurityEvent` `admin_seeded` và đặt `failedAttempts` = 0, `lockedUntil` rỗng (BR25.1, BR25.3).
2. `reset-admin-2fa` (U2): khi hoàn tất với một tài khoản (kể cả chưa bật 2FA), ghi `SecurityEvent` `two_factor_reset` trong cùng giao dịch với việc xóa `TotpCredential`, mã khôi phục và vé; không có tài khoản thì không ghi (BR25.2).
3. `reset-admin-2fa` không đổi `failedAttempts` hay `lockedUntil`; chủ site bị khóa mở khóa bằng `seed-admin` (BR25.3).

## Vòng đời khóa tài khoản

```mermaid
stateDiagram-v2
    [*] --> BinhThuong
    BinhThuong --> BinhThuong: lần sai chưa đạt 5 (failedAttempts + 1)
    BinhThuong --> BiKhoa: lần sai thứ 5 (lockedUntil = bây giờ + 60 phút; xóa vé; ghi SecurityEvent)
    BinhThuong --> BinhThuong: đăng nhập đúng qua cả hai bước (failedAttempts = 0)
    BiKhoa --> BiKhoa: mọi lần thử (423; không đổi gì)
    BiKhoa --> BinhThuong: lockedUntil đã qua (lần thử kế tiếp coi bộ đếm là 0)
```

<!-- Text fallback: Bình thường -> (lần sai thứ 5) -> Bị khóa; Bị khóa giữ nguyên trạng thái với mọi lần thử cho tới khi lockedUntil qua, rồi quay về Bình thường với bộ đếm 0; trong Bình thường, đăng nhập đúng qua cả hai bước đặt bộ đếm về 0. -->

## Bảng endpoint (phần U3 thêm)

| Endpoint | 429 | 423 | Tính lần sai | Ghi chú |
|---|---|---|---|---|
| `POST /api/admin/auth/login` | thêm | thêm | mật khẩu sai, email lạ | 423 cho mọi email khi đang khóa |
| `POST /api/admin/auth/2fa/verify` | thêm | thêm | TOTP sai, mã khôi phục sai | 423 xóa `pf_pending` |
| `POST /api/admin/auth/2fa/setup/start` | thêm | thêm | không | |
| `POST /api/admin/auth/2fa/setup/confirm` | thêm | thêm | mã xác nhận sai | |
| `POST /api/admin/auth/2fa/setup/complete` | thêm | thêm | không | tạo phiên có điều kiện "không khóa" |
| `GET .../session`, `POST .../logout` | không | không | không | không thuộc nhóm giới hạn |

## Màn hình

| Màn | Thay đổi ở U3 |
|---|---|
| L1 | Thêm trạng thái L3 (thông báo khóa, giờ HH:mm) và Alert 429; form luôn hiển thị |
| L2 | `423` về L1; `429` hiện Alert và ở lại bước 2 |
| E1 | `423` về L1; `429` hiện Alert và ở lại bước hiện tại |

## Trường hợp biên

- Bốn lần sai rồi đăng nhập đúng qua cả hai bước: bộ đếm về 0; lần sai kế tiếp là lần thứ nhất (BR20.5).
- Bốn lần sai rải rác nhiều ngày rồi một lần sai: vẫn khóa, vì bộ đếm không hết hạn khi chưa khóa ([Q3], BR20.6).
- Hai lần sai đồng thời ở bộ đếm 4: đúng một lần khóa và ghi một SecurityEvent, lần kia nhận 423 (BR20.2, BR23.3).
- Mã đúng đến cùng lúc với lần sai thứ 5: hai giao dịch nối đuôi nhau ở hàng tài khoản (không deadlock, BR21.8). Nếu khóa trước thì mã đúng nhận 423 và không có phiên; nếu mã đúng tạo phiên trước thì bộ đếm về 0 và lần sai trở thành lần thứ nhất (BR21.6).
- `login` mật khẩu đúng song song với lần khóa: nhận 423, không nhận `200 { next }` và không có vé sống sót (BR21.8).
- Chủ site bị khóa liên tục: chạy `seed-admin` trên VPS để mở khóa (BR25.3).
- Request mang vé đã bị xóa lúc khóa: 423, không phải `session_expired` (BR21.3).
- Khóa hết hạn rồi mật khẩu đúng: đăng nhập bình thường, bộ đếm 0 (BR20.6).
- 429 khi đang khóa: nhận 429 trước (BR22.4).
- Header `CF-Connecting-IP` giả từ nguồn không tin cậy: bị bỏ qua, đếm theo địa chỉ kết nối (BR22.3).
- Lỗi lưu SecurityEvent: 500, không khóa (BR23.4).
- Chủ site bị khóa chạy lệnh reset 2FA: khóa vẫn đến hết giờ; chạy lệnh seed thì khóa mở ngay (BR25.3).

## Sơ đồ quan hệ thực thể (dẫn xuất từ entities.md)

```mermaid
erDiagram
    ADMIN_ACCOUNT ||--o{ SECURITY_EVENT : "có"
    ADMIN_ACCOUNT ||--o| PENDING_LOGIN : "có tối đa một vé"
    ADMIN_ACCOUNT ||--o{ ADMIN_SESSION : "có"
    ADMIN_ACCOUNT {
        int failedAttempts
        instant lockedUntil
    }
    SECURITY_EVENT {
        identifier id
        text type
        instant occurredAt
        identifier accountId
    }
```

<!-- Text fallback: AdminAccount có nhiều SecurityEvent, tối đa một PendingLogin và nhiều AdminSession; AdminAccount mang failedAttempts và lockedUntil; SecurityEvent có id, type, occurredAt, accountId. -->

## Tóm tắt quy tắc (dẫn xuất từ rules.md)

| Quy tắc | Nội dung |
|---|---|
| BR20.1–BR20.8 | Bộ đếm chung, nguyên tử, khóa 60 phút ở lần sai thứ 5 (trả 423 ngay), đang khóa không đổi gì, về 0 khi đăng nhập đúng hoặc hết khóa, khóa xóa vé và giữ phiên, cấu hình |
| BR21.1–BR21.8 | Thứ tự kiểm, email lạ, 423 ở bước 2, lỗi nào tính, ghi lần sai riêng, đăng nhập đúng không thắng khóa, hình dạng 423, thứ tự khóa hàng và ánh xạ 423 hay 401 |
| BR22.1–BR22.4 | 10 request/phút/IP/endpoint, cấu hình, IP Cloudflare tin cậy, 429 trước mọi thứ |
| BR23.1–BR23.4 | Loại sự kiện, không bí mật, một sự kiện mỗi lần khóa, lỗi lưu thì 500 |
| BR24.1–BR24.4 | L3, 423 về L1, Alert 429, song ngữ |
| BR25.1–BR25.3 | seed và reset ghi SecurityEvent; seed mở khóa, reset không đổi khóa |

## Assumptions & Open Questions

### Assumptions

- Cách phân giải lần sai thứ 5, vé khi khóa, bộ đếm rải rác và thời gian giữ SecurityEvent theo [Q1]–[Q4]. [assumption]
- Hai nhánh U1 và U2 đã hoãn sang U3 (AC1.1.6 nhánh khóa, AC7.2.3 phần SecurityEvent) hoàn tất ở đây qua BR20.4, BR21.1, BR25.1 và BR25.2. [assumption]
- Giới hạn tần suất theo IP nằm trong bộ nhớ một bản API; nếu sau này chạy nhiều bản thì giới hạn là theo từng bản, còn khóa tài khoản vẫn đúng vì ở CSDL. [assumption]

### Open questions

None.

## Sources

- `inception/user-stories/stories.md` (US3.1, US8.1, AC7.2.3, AC1.1.6)
- `inception/requirements-analysis/requirements.md` (FR6, FR10, FR11)
- `inception/contract-design/contract-summary.md`
- `construction/u1-password-login/functional-design/functional-spec.md`
- `construction/u2-two-factor/functional-design/functional-spec.md`
- `construction/u3-lockout-limits/functional-design/entities.md`, `rules.md`, `functional-design-questions.md`
