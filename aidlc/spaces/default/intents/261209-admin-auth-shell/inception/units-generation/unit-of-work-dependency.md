# Unit of Work Dependency – đăng nhập admin và khung admin

> **Cập nhật bởi u2-two-factor (2026-12-09):** cờ `ADMIN_TWO_FACTOR_REQUIRED` / `AdminAuth__TwoFactorRequired` và đường đăng nhập chỉ bằng mật khẩu mà tài liệu này mô tả **đã bị thay thế bởi U2**: `login` luôn chỉ cấp vé chờ (`pf_pending`), phiên chỉ do bước 2 hoặc thiết lập 2FA tạo ra. Biến mới là `ADMIN_ENCRYPTION_KEY` (bí mật). Xem `construction/u2-two-factor/` và `deploy/README.md` mục 1.8. Phần còn lại của tài liệu giữ nguyên là bản ghi của U1.

Đầu vào: `unit-of-work.md`, `components.md`, `decisions.md`, [Q1]–[Q2].

## Dependency DAG

- U1 `u1-password-login` không phụ thuộc Unit nào (walking skeleton).
- U2 `u2-two-factor` phụ thuộc U1: dùng phiên, tài khoản và endpoint đăng nhập của U1.
- U3 `u3-lockout-limits` phụ thuộc U2: bộ đếm lỗi dùng chung tính cả mã bước 2 (TOTP và mã khôi phục) và lỗi bước xác nhận thiết lập 2FA.
- U4 `u4-admin-shell` phụ thuộc U3: hoàn thiện khung và các thông báo dựa trên toàn bộ luồng đăng nhập đã có (nhắc mã khôi phục từ U2, trạng thái khóa từ U3).

```mermaid
graph LR
  U1[u1-password-login] --> U2[u2-two-factor]
  U2 --> U3[u3-lockout-limits]
  U3 --> U4[u4-admin-shell]
```

<!-- Text fallback: U2 phụ thuộc U1, U3 phụ thuộc U2, U4 phụ thuộc U3. Không có vòng và không có Unit nào chạy song song. -->

```yaml
units:
  - name: u1-password-login
    kind: service
    depends_on: []
  - name: u2-two-factor
    kind: service
    depends_on: [u1-password-login]
  - name: u3-lockout-limits
    kind: service
    depends_on: [u2-two-factor]
  - name: u4-admin-shell
    kind: ui
    depends_on: [u3-lockout-limits]
```

## Integration points

| Giữa | Điểm tích hợp | Hợp đồng |
|---|---|---|
| U1 và U2 | Endpoint `/api/admin/auth/login` đổi từ tạo phiên sang tạo trạng thái chờ khi `TwoFactorRequired` bật; thêm endpoint bước 2 và thiết lập | Contract Design (C4) |
| U1 và U2 | Bảng `admin_account` thêm cột 2FA; bảng mới `totp_credential`, `recovery_code`, `pending_login` | Migration tương thích ngược |
| U2 và U3 | Bộ đếm lỗi gọi từ mọi bước xác minh (mật khẩu, TOTP, mã khôi phục, xác nhận thiết lập) | AdminIdentity nội bộ |
| U3 và U1/U2 | `account_locked` 423 và `rate_limited` 429 thêm vào mọi endpoint đăng nhập | Mã lỗi đã có trong `ErrorCodes` |
| U1 và U4 | Khung admin tối thiểu của U1 được thay bằng AdminShell đầy đủ ở U4; cùng route và cùng cơ chế song ngữ | Thành phần giao diện |
| Mọi Unit | nginx admin `/api/` và proxy tin cậy (U1), khóa mã hóa (U2) | Infrastructure Design |

## Parallel development opportunities

Không có: bốn Unit nối thành một chuỗi theo [Q1]; một người phát triển nên cũng không cần song song. Các phần hạ tầng (route nginx, biến môi trường) của Unit sau không cần chờ Unit trước ở mức tài liệu, nhưng mã và test của mỗi Unit cần mã của Unit trước để chạy.

## Walking skeleton

U1 là lát cắt tích hợp đầu: seed tài khoản → đăng nhập bằng mật khẩu qua nginx `/api/` → phiên trong PostgreSQL → trang chủ admin tối thiểu → đăng xuất. U1 chạy được trước các Unit sau vì `TwoFactorRequired` tắt, nên không cần mã của U2 hay U3.

## Assumptions & Open Questions

### Assumptions

- Phụ thuộc tuyến tính là lựa chọn đơn giản nhất cho một người; không có ràng buộc kỹ thuật cứng giữa U3 và U4 ngoài việc thông báo khóa nằm ở U3. [assumption]

### Open questions

None.

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/domain-design/components.md`
- `inception/domain-design/decisions.md`
- `inception/units-generation/units-generation-questions.md` ([Q1]–[Q2])
