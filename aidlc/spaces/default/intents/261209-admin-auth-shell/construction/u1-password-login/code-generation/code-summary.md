# Code Summary – u1-password-login

> **Cập nhật bởi u2-two-factor (2026-12-09):** cờ `ADMIN_TWO_FACTOR_REQUIRED` / `AdminAuth__TwoFactorRequired` và đường đăng nhập chỉ bằng mật khẩu mà tài liệu này mô tả **đã bị thay thế bởi U2**: `login` luôn chỉ cấp vé chờ (`pf_pending`), phiên chỉ do bước 2 hoặc thiết lập 2FA tạo ra. Biến mới là `ADMIN_ENCRYPTION_KEY` (bí mật). Xem `construction/u2-two-factor/` và `deploy/README.md` mục 1.8. Phần còn lại của tài liệu giữ nguyên là bản ghi của U1.

Đăng nhập admin bằng email và mật khẩu, phiên phía máy chủ, lệnh `seed-admin`, màn đăng nhập song ngữ và khung admin tối thiểu. Cả 29 bước của kế hoạch đã được tick. Số liệu dưới đây lấy từ báo cáo của agent developer (đã chạy `pwsh -File scripts/verify.ps1`, kết quả "verify passed"); conductor sẽ chạy lại ở Build and Test.

## Tệp tạo và sửa

- Backend: `src/Portfolio.{Domain,Application,Infrastructure,Api}/Admin/` (thực thể `AdminAccount`, `AdminSession`; `AdminAuthSettings`; `PasswordHasher`; `SessionToken`; `IAdminIdentity`, `IAdminSessions`; EF `AdminModelConfiguration`; `AdminSessionStore`, `AdminIdentityService`, `SeedAdminService`; handler xác thực phiên, bộ lọc CSRF/giới hạn thân/no-store, ba endpoint), `Commands/SeedAdminCommand.cs`, migration `20261209063633_AddAdminAuthTables`, `RequestEvent.cs`; sửa `Program.cs`, `ErrorHandlingMiddleware`, `RequestSummaryMiddleware`, `PortfolioDbContext`, snapshot; contract OpenAPI và `schema.d.ts` sinh lại.
- Admin SPA: `apps/admin/src/{features/auth,features/shell,i18n,components/ui,lib}`, `App.tsx`, `main.tsx`, `styles.css`, cấu hình Vite/Vitest, `package.json`, `pnpm-lock.yaml` (react-router, Tailwind 4).
- Hạ tầng và script: `deploy/docker-compose.yml`, `docker-compose.e2e.yml`, `admin/nginx.e2e.conf`, `remote/release.sh` (lệnh con `seed-admin`), `.env.example`, `README.md`; `scripts/lib/compose-rules.ps1`, `coverage.ps1` (sàn 90% login backend), `bundle-size.mjs` và `check-bundle-size.ps1` (ngân sách admin 250 KB gzip), `e2e.ps1` (bước seed-admin), các test script.
- Test: `tests/Portfolio.UnitTests/Admin/`, `tests/Portfolio.IntegrationTests/Admin/`, `apps/admin/src/__tests__/{auth,shell,i18n,support}`, `tests/e2e/specs/admin-u1-password-login.spec.ts`, `tests/e2e/support/admin-account.ts`.

## Quyết định cài đặt chính

- Hai bảng đúng như kế hoạch (`admin_account` có `singleton_key` duy nhất ép một tài khoản; `admin_session` có chỉ mục `expires_at`); không thêm phần tử dữ liệu nào khác.
- E2E đặt `AdminAuth__AllowedOrigin=http://admin:8080` (trình duyệt test chạy trong mạng Compose) và đặt thẳng biến `AdminAuth__*` trong `docker-compose.e2e.yml`.
- Mã thoát `seed-admin`: 0, 1 (hạ tầng), 2, 3 theo thiết kế; `release.sh seed-admin` hỏi hai lần bằng `read -s`, chỉ truyền tên biến cho `docker exec -e`, từ chối tham số dòng lệnh.
- `ADMIN_TWO_FACTOR_REQUIRED` được khai báo nhưng chưa dùng (U2).
- `SeedAdminService` dùng giao dịch read committed cộng khóa duy nhất `singleton_key` và thử lại một lần khi trùng khóa (23505), thay vì giao dịch tuần tự hóa như chữ trong thiết kế; kết quả đúng và test đạt.
- `admin_session.account_id` không có khóa ngoại tới `admin_account` (phiên mồ côi không hợp lệ vì khi xác thực có nối bảng); thiết kế không nêu khóa ngoại.
- Sau review READY: thêm `depends_on: api` cho `admin` trong `docker-compose.e2e.yml` (nginx phân giải `api` lúc nạp cấu hình), và chỉnh hai target traceability (BR3.5, BR3.7). Các chỉnh này chưa được reviewer xem lại.

## Kết quả kiểm thử (theo báo cáo của developer)

- Đơn vị `Admin`: 69 đạt. Tích hợp `Admin`: 56 đạt. Vitest admin: 66 đạt. Script: u1 43, deployment-pipeline 34, node 26 đạt.
- Coverage: backend 94,66%; backend login 95,74% (sàn 90%); web 98,21%; admin 98,48% (auth 98,33%, ngưỡng 90%).
- Bundle: web ≤ 139,3 KB (ngân sách 150), admin 94,7 KB gzip (ngân sách 250).

## Đã viết nhưng chưa chạy ở stage này

- Spec Playwright `admin-u1-password-login.spec.ts` (6 test) và `skeleton.spec.ts` đã sửa, bước seed-admin trong `e2e.ps1`, `docker-compose.e2e.yml` và `nginx.e2e.conf`: cần Docker stack E2E, chạy ở Build and Test.
- `release.sh seed-admin` chỉ chạy với shim Docker, chưa chạy trên VPS thật.

## Lệch khỏi kế hoạch

- Sửa `tests/e2e/specs/skeleton.spec.ts` (ngoài danh sách bước) vì placeholder admin bị thay bằng trang đăng nhập; sửa `ContentSchemaTests.cs` cho schema mới.
- Kịch bản "hết phiên" không có trong E2E (đã có test API và UI tương ứng).
- Mật khẩu E2E cố định (`owner@example.test` và một mật khẩu test) nằm trong `scripts/e2e.ps1` và `tests/e2e/support/admin-account.ts`: giá trị test, không phải bí mật thật.
- `contract-summary.md` (C2, C5, C6) chưa cập nhật, như đã ghi ở Infrastructure Design.

## Rủi ro

- Production không có nginx proxy `/api`: route Tunnel 4 phải đứng trước route 5, thiếu thì admin báo không kết nối API (README đã ghi).
- Chưa có giới hạn tần suất và khóa tài khoản (U3): chỉ bật `ADMIN_AUTH_ENABLED` trên VPS sau U3.
