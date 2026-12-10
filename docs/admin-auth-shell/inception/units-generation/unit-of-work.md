# Unit of Work – đăng nhập admin và khung admin

> **Cập nhật bởi u2-two-factor (2026-12-09):** cờ `ADMIN_TWO_FACTOR_REQUIRED` / `AdminAuth__TwoFactorRequired` và đường đăng nhập chỉ bằng mật khẩu mà tài liệu này mô tả **đã bị thay thế bởi U2**: `login` luôn chỉ cấp vé chờ (`pf_pending`), phiên chỉ do bước 2 hoặc thiết lập 2FA tạo ra. Biến mới là `ADMIN_ENCRYPTION_KEY` (bí mật). Xem `construction/u2-two-factor/` và `deploy/README.md` mục 1.8. Phần còn lại của tài liệu giữ nguyên là bản ghi của U1.

Đầu vào: `components.md` và `decisions.md` (Domain Design), `requirements.md`, `stories.md`, `mockups.md`, `interaction-spec.md`, và [Q1]–[Q2] trong `units-generation-questions.md`. Bốn Unit theo lát cắt dọc của backlog gốc; mỗi Unit đi qua đủ API, giao diện và kiểm thử của phần mình. Mọi Unit nằm trong ảnh `api` và `admin` hiện có, không có dịch vụ mới. **Cổng deploy:** không deploy production trước khi U3 xong, vì khóa tài khoản và giới hạn tần suất là biện pháp duy nhất chống đoán mã TOTP 6 số; U4 có thể deploy sau. Quy trình nhánh [Q2]: PR tài liệu của nhánh `unit/u4-auth-admin-shell` (tên nhánh của intent, không phải Unit `u4-admin-shell`) merge vào `main` trước; mỗi Unit sau đó có nhánh `unit/<tên Unit>` từ `main` và PR riêng, với `ci.yml` và `test.yml` xanh trước khi merge. Mỗi Unit đo coverage ≥ 90% cho module đăng nhập mình thêm, chạy axe cho các màn mình dựng, và có E2E Playwright cho luồng của mình.

## Danh sách Unit

| Unit ID | Directory | Kind | Độ phức tạp | Mô tả ngắn |
|---|---|---|---|---|
| U1 | u1-password-login | service | L | Walking skeleton: seed tài khoản, đăng nhập bằng mật khẩu, phiên, đăng xuất, màn L1, khung admin tối thiểu, nginx `/api/` |
| U2 | u2-two-factor | service | L | TOTP, mã khôi phục, thiết lập 2FA, màn L2 và E1, lệnh đặt lại 2FA |
| U3 | u3-lockout-limits | service | M | Khóa tài khoản, giới hạn tần suất, SecurityAudit, màn L3 |
| U4 | u4-admin-shell | ui | M | Khung admin đầy đủ: 8 mục mờ, nhắc mã khôi phục, sáng/tối, hoàn thiện song ngữ và luồng hết phiên |

## U1 – u1-password-login (walking skeleton)

- **Mô tả và ranh giới:** lát cắt mỏng chạy xuyên suốt từ lệnh seed trên VPS tới trang chủ admin: seed tạo tài khoản; chủ site đăng nhập bằng email và mật khẩu ở màn L1; có phiên lưu trong PostgreSQL; vào khung admin tối thiểu (lời chào và đăng xuất); đăng xuất hủy phiên. Chưa có 2FA: ở U1, đăng nhập đúng mật khẩu tạo phiên đầy đủ ngay, sau một cờ cấu hình `TwoFactorRequired` mặc định tắt cho tới khi U2 bật; không deploy production trước khi U2 bật cờ. [assumption]
- **Trách nhiệm:**
  - Component: AdminIdentity (tài khoản, băm mật khẩu, xác minh mật khẩu), AdminSessions (toàn bộ), AdminAuthApi (đăng nhập, đăng xuất, thông tin phiên, cookie, CSRF), AdminOpsCommands (lệnh seed), AdminApp (khung chạy, màn L1, trang chủ tối thiểu, cơ chế song ngữ VI/EN và nút `[VI|EN]`).
  - Hạ tầng: route nginx `/api/` ở admin, danh sách proxy tin cậy, biến môi trường email/mật khẩu seed, test CSP của admin vẫn xanh.
  - Màn hình và lệnh: L1; H1 bản tối thiểu; lệnh seed.
- **Mô hình triển khai:** nhúng vào dịch vụ `api` và `admin` hiện có; thêm bảng và migration tương thích ngược.
- **Ghi chú thực hiện:** `SecretProtector` chưa cần (chưa có khóa TOTP); coverage ≥ 90% cho module đăng nhập bắt đầu từ Unit này; mở rộng `scripts/checks/coverage.ps1` kiểm tra 90% ở đây; E2E Playwright đầu tiên: seed → đăng nhập → trang chủ → đăng xuất, cùng test API về cookie.

## U2 – u2-two-factor

- **Mô tả và ranh giới:** thêm xác thực hai bước vào U1: thiết lập 2FA lần đầu (3 bước), bước 2 đăng nhập bằng TOTP hoặc mã khôi phục, lệnh đặt lại 2FA, và bật cờ `TwoFactorRequired` mặc định. Trạng thái chờ giữa các bước với hạn 5 phút (bước 2) và 15 phút (thiết lập).
- **Trách nhiệm:**
  - Component: AdminIdentity (TotpCredential, RecoveryCode, PendingLogin, kích hoạt 2FA), SecretProtector (toàn bộ), AdminOpsCommands (lệnh đặt lại 2FA), AdminAuthApi (endpoint bước 2 và thiết lập), AdminApp (màn L2 và E1).
  - API trạng thái bảo mật: mở rộng endpoint thông tin phiên và phản hồi bước 2 để trả số mã khôi phục còn lại và cờ "phiên này đã dùng mã khôi phục" (U4 chỉ hiển thị).
  - Hạ tầng: biến môi trường khóa mã hóa 256-bit, kiểm tra khóa khi khởi động.
- **Mô hình triển khai:** nhúng vào `api` và `admin`; migration thêm bảng.
- **Ghi chú thực hiện:** TOTP 6 số, 30 giây, ±1 chu kỳ, chống phát lại; E2E Playwright cho luồng TOTP và mã khôi phục với khóa TOTP cố định trong môi trường test; xoá hẳn đường đăng nhập chỉ bằng mật khẩu: khi bật cờ `TwoFactorRequired` thì không còn phiên chỉ có mật khẩu, và production từ chối khởi động nếu cờ tắt; E2E của U1 chuyển sang đi qua bước 2 bằng khóa TOTP cố định. Chưa deploy production ở Unit này (xem cổng deploy ở đầu tài liệu).

## U3 – u3-lockout-limits

- **Mô tả và ranh giới:** thêm khóa tài khoản và giới hạn tần suất lên các luồng của U1–U2: bộ đếm lỗi chung, khóa cố định 60 phút, giờ mở khóa, giới hạn 10 request/phút/IP cho các endpoint đăng nhập, SecurityEvent khi khóa, seed và đặt lại 2FA.
- **Trách nhiệm:**
  - Component: AdminIdentity (bộ đếm nguyên tử, khóa), SecurityAudit (toàn bộ), AdminAuthApi (mã `account_locked` 423, `rate_limited` 429, `Retry-After`), AdminApp (màn L3 và Alert 429).
  - Lệnh: AdminOpsCommands ghi SecurityEvent qua AdminIdentity; vì SecurityAudit chỉ có từ U3, phần ghi SecurityEvent của lệnh seed (U1) và đặt lại 2FA (U2) cũng được thêm ở U3 (AC7.2.3 phần SecurityEvent hoàn tất ở đây).
- **Mô hình triển khai:** nhúng vào `api` và `admin`; migration thêm bảng SecurityEvent và cột bộ đếm.
- **Ghi chú thực hiện:** E2E Playwright cho khóa sau 5 lần sai (mật khẩu, TOTP, mã khôi phục) và test API về giới hạn tần suất; kiểm tra IP thật qua `CF-Connecting-IP` từ proxy tin cậy.

## U4 – u4-admin-shell

- **Mô tả và ranh giới:** hoàn thiện khung admin: 8 mục sidebar mờ (`aria-disabled`, "Sắp có"), menu tài khoản, khối trạng thái bảo mật, cảnh báo còn ≤ 2 mã (mọi trang) và nhắc "Còn N mã" đóng được, nút sáng/tối (Could), hoàn thiện song ngữ cho mọi màn, luồng hết phiên (toast, về L1, vào trang chủ), ngăn kéo dưới 1024 px, và kiểm tra trợ năng (axe, Lighthouse).
- **Trách nhiệm:**
  - Component: AdminApp (AdminShell, SidebarItem, trang chủ, các thông báo).
  - Màn hình: H1 đầy đủ, toast hết phiên và đăng xuất.
- **Mô hình triển khai:** nhúng vào `admin`; không thêm dịch vụ hay bảng.
- **Ghi chú thực hiện:** Lighthouse Accessibility ≥ 95 cho trang đăng nhập; E2E Playwright hết phiên; `scripts/verify.ps1` xanh.

## Assumptions & Open Questions

### Assumptions

- Cờ cấu hình `TwoFactorRequired` mặc định tắt ở U1 và bật ở U2 (U2 xoá đường chỉ-mật-khẩu và production từ chối khởi động nếu cờ tắt); không deploy production trước khi U3 xong. [assumption]
- Chuyển về L1 khi chưa đăng nhập (AC4.1.4) thuộc U1; Alert "hết thời gian xác minh" (AC1.1.5) thuộc U2; toast hết phiên thuộc U4. [assumption]
- Cơ chế song ngữ nằm ở U1 (cùng màn L1) và U4 hoàn thiện cho phần còn lại. [assumption]
- Phụ thuộc tuyến tính U1→U2→U3→U4 theo [Q1]; Delivery Planning quyết định thứ tự kinh tế. [assumption]

### Open questions

- Ngưỡng coverage 90% cho module đăng nhập đo bằng công cụ nào: chốt ở NFR Requirements hoặc Code Generation của U1.

## Sources

- `inception/domain-design/components.md`
- `inception/domain-design/decisions.md`
- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/refined-mockups/mockups.md`
- `inception/refined-mockups/interaction-spec.md`
- `inception/units-generation/units-generation-questions.md` ([Q1]–[Q2])
