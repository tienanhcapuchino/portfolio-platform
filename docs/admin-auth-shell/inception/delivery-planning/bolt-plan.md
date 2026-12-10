# Bolt Plan – đăng nhập admin và khung admin

> **Cập nhật bởi u2-two-factor (2026-12-09):** cờ `ADMIN_TWO_FACTOR_REQUIRED` / `AdminAuth__TwoFactorRequired` và đường đăng nhập chỉ bằng mật khẩu mà tài liệu này mô tả **đã bị thay thế bởi U2**: `login` luôn chỉ cấp vé chờ (`pf_pending`), phiên chỉ do bước 2 hoặc thiết lập 2FA tạo ra. Biến mới là `ADMIN_ENCRYPTION_KEY` (bí mật). Xem `construction/u2-two-factor/` và `deploy/README.md` mục 1.8. Phần còn lại của tài liệu giữ nguyên là bản ghi của U1.

Đầu vào: `unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md`, `components.md`, `requirements.md`, `stories.md`, `mockups.md`, `team-practices.md` và [Q1]–[Q2] trong `delivery-planning-questions.md`.

**Bolt** là một lượt xây một phần của công việc, kết thúc bằng thứ chạy được và kiểm chứng được. Theo [Q1], mỗi Bolt đúng bằng một Unit of Work (phần việc có nhánh `unit/<tên>`, một Pull Request và một checkpoint). **Walking skeleton** là lát cắt mỏng đầu tiên chạy xuyên suốt; ở đây là Bolt 1. Xây tuần tự. Không dùng mô hình chấm điểm vì chuỗi phụ thuộc cố định thứ tự (xem `risk-and-sequencing-rationale.md`).

## Thứ tự các Bolt

| Bolt | Unit | Directory | Phụ thuộc (phải xong trước) | Độ phức tạp |
|---|---|---|---|---|
| 1 | U1 | u1-password-login | – | L |
| 2 | U2 | u2-two-factor | U1 | L |
| 3 | U3 | u3-lockout-limits | U2 | M |
| 4 | U4 | u4-admin-shell | U3 | M |

Thứ tự này đúng bằng thứ tự topo duy nhất của đồ thị trong `unit-of-work-dependency.md`; không có Bolt chạy song song.

**Quy trình nhánh:** PR tài liệu của nhánh `unit/u4-auth-admin-shell` (nhánh của intent) merge vào `main` trước Bolt 1; mỗi Bolt sau đó có nhánh `unit/<tên Unit>` từ `main` và PR riêng, `ci.yml` và `test.yml` xanh trước khi merge. **Cổng deploy:** không deploy production trước khi Bolt 3 xong.

## Bolt 1 – U1 u1-password-login (walking skeleton)

- **Walking skeleton:** có. Chứng minh các điểm tích hợp: lệnh seed trên VPS, đăng nhập mật khẩu qua nginx `/api/` cùng origin, phiên trong PostgreSQL, trang chủ admin tối thiểu, đăng xuất.
- **Definition of Done:** `pwsh -File scripts/verify.ps1` xanh; `docker compose up` cục bộ chạy được và luồng seed → đăng nhập → trang chủ → đăng xuất chạy qua E2E; test CSP của admin vẫn xanh; migration tương thích ngược; `scripts/checks/coverage.ps1` kiểm được ngưỡng 90% cho module đăng nhập.
- **Confidence hypothesis:** đường nginx `/api/` cùng origin với cookie `SameSite=Strict` và IP thật qua Cloudflare hoạt động trên hạ tầng thật; khung song ngữ và phiên đủ làm nền cho các Unit sau.
- **Expected demo:** chạy lệnh seed, mở admin, đăng nhập bằng mật khẩu, thấy lời chào, đăng xuất. 2FA chưa bật (cờ `TwoFactorRequired` tắt).
- **Mob:** aidlc-developer-agent.

## Bolt 2 – U2 u2-two-factor

- **Walking skeleton:** không.
- **Definition of Done:** `verify.ps1` xanh; E2E Playwright cho TOTP, mã khôi phục, thiết lập 2FA ba bước và lệnh đặt lại 2FA, với khóa TOTP cố định trong môi trường test; cờ `TwoFactorRequired` bật và production từ chối khởi động nếu tắt; khóa mã hóa từ biến môi trường được kiểm khi khởi động; coverage ≥ 90% cho module 2FA.
- **Confidence hypothesis:** thiết lập 2FA dở dang và hết hạn 5/15 phút xử lý đúng; mã khôi phục dùng một lần; không còn đường đăng nhập chỉ bằng mật khẩu.
- **Expected demo:** đăng nhập lần đầu đi qua thiết lập 2FA, đăng nhập bằng TOTP, rồi bằng một mã khôi phục; chạy lệnh đặt lại 2FA và thấy buộc thiết lập lại.
- **Mob:** aidlc-developer-agent.

## Bolt 3 – U3 u3-lockout-limits

- **Walking skeleton:** không.
- **Definition of Done:** `verify.ps1` xanh; E2E khóa sau 5 lần sai (mật khẩu, TOTP, mã khôi phục, xác nhận thiết lập) với giờ mở khóa HH:mm; test API về giới hạn tần suất (429, `Retry-After`) và khóa 423; SecurityEvent cho khóa, seed và đặt lại 2FA; bộ đếm nguyên tử dưới request song song; coverage ≥ 90% cho module khóa.
- **Confidence hypothesis:** khóa cố định 60 phút và giới hạn 10 request/phút/IP chặn được việc đoán mật khẩu hoặc mã TOTP mà không khóa nhầm chủ site trong dùng thường.
- **Expected demo:** nhập sai 5 lần, thấy thông báo khóa kèm giờ mở khóa, thử lại khi đang khóa vẫn bị từ chối. Sau Bolt này mới được deploy production.
- **Mob:** aidlc-developer-agent.

## Bolt 4 – U4 u4-admin-shell

- **Walking skeleton:** không.
- **Definition of Done:** `verify.ps1` xanh; khung admin đầy đủ (8 mục mờ, menu tài khoản, trạng thái bảo mật, cảnh báo mã khôi phục, nhắc "Còn N mã"); toast hết phiên và đăng xuất; song ngữ cho mọi màn; sáng/tối (Could); axe không có lỗi nghiêm trọng và Lighthouse Accessibility ≥ 95 cho trang đăng nhập; E2E hết phiên.
- **Confidence hypothesis:** khung đủ rõ để các Unit nội dung sau gắn vào mà không phải sửa cấu trúc.
- **Expected demo:** đăng nhập, thấy khung đầy đủ và sidebar mờ, để phiên hết hạn rồi thấy toast và về màn đăng nhập.
- **Mob:** aidlc-developer-agent.

## Cài đặt Construction đề xuất

- Lặp theo Unit (`unit-major`), tuần tự (`serial`); checkpoint hoàn tất sau mỗi Unit; theo mặc định của framework. Lựa chọn tự động hay duyệt từng checkpoint được hỏi khi vào Construction.

## Assumptions & Open Questions

### Assumptions

- Độ phức tạp L/L/M/M lấy từ `unit-of-work.md`. [assumption]
- Walking skeleton U1 kiểm bằng `verify.ps1` cộng `docker compose up` cục bộ, theo thực hành của nhóm. [assumption]

### Open questions

None.

## Sources

- `inception/units-generation/unit-of-work.md`
- `inception/units-generation/unit-of-work-dependency.md`
- `inception/units-generation/unit-of-work-story-map.md`
- `inception/contract-design/contract-summary.md`
- `inception/domain-design/components.md`
- `inception/requirements-analysis/requirements.md`
- `inception/user-stories/stories.md`
- `inception/refined-mockups/mockups.md`
- `inception/practices-discovery/team-practices.md`
- `inception/delivery-planning/delivery-planning-questions.md` ([Q1]–[Q2])
