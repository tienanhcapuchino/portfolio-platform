# Hướng dẫn test tích hợp – admin-auth-shell (U1–U4)

Chiến lược Standard: các test ở ranh giới giữa các Unit và với PostgreSQL, API, trình duyệt thật. Đầu vào: `unit-test-instructions.md` và `code-summary.md` của U1–U4, `code-generation-plan.md` của từng Unit.

## Ranh giới được kiểm

| Ranh giới | Các Unit | Bộ test |
|---|---|---|
| Đăng nhập bước 1 → vé → bước 2 TOTP/mã khôi phục → phiên | U1, U2 | xUnit tích hợp (`Portfolio.IntegrationTests.Admin`), E2E `admin-u1-*`, `admin-u2-*` |
| Khóa tài khoản sau 5 lần sai trên cả ba bước, giới hạn tần suất, `423`/`429` | U1, U2, U3 | xUnit tích hợp song song (N ≥ 20), E2E `admin-u3-*` |
| Turnstile trước cổng khóa và băm mật khẩu (`403 turnstile_failed`, bộ đếm không đổi) | U3, U4 | xUnit tích hợp với bộ xác minh giả, E2E `admin-u4-turnstile` |
| Khung admin ↔ `GET session`, kiểm lại phiên khi tab hiện lại, hết phiên → L1 | U1, U4 | Vitest + MSW, E2E `admin-u4-session` |
| Số mã khôi phục còn lại hiển thị ở khung | U2, U4 | Vitest, E2E `admin-u4-recovery-notice` |
| CSP, `config.js` lúc chạy, nginx của ảnh admin | U1, U4 | test script, `container-files.test.ts`, E2E trên ảnh Docker |
| Migration lên/xuống, tương thích ngược với ảnh trước | U1, U2, U3 | xUnit tích hợp trên PostgreSQL thật (Testcontainers) |

## Chạy

Toàn bộ test backend (đơn vị + tích hợp), cần Docker:

```
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --nologo
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --nologo
```

E2E Playwright trên chính ảnh Docker sẽ deploy (`docker-compose.e2e.yml`, dữ liệu seed cố định, môi trường test không có Cloudflare Access):

```
pwsh -File scripts/e2e.ps1
```

Lighthouse (năm trang web công khai, mỗi hạng mục ≥ 95) và smoke test:

```
pwsh -File scripts/lighthouse.ps1
```

Trên CI, workflow `test.yml` (chạy tay) gồm các bước tương ứng và là bằng chứng chính thức cho từng PR của Unit.

## Dữ liệu và môi trường

- Tài khoản admin seed và mật khẩu giả: `tests/e2e/support/admin-account.ts`; khóa TOTP cố định cho môi trường test; khóa mã hóa thử sinh ngẫu nhiên mỗi lần chạy.
- E2E dùng `storageState` cho các luồng cần phiên; trình duyệt Chromium do Playwright điều khiển (trình duyệt thật, không phải DOM giả).
- Đồng hồ: backend dùng `TimeProvider` giả cho khóa/hết hạn; Vitest dùng đồng hồ giả của Vitest, không `setInterval`.

## Mục tiêu độ phủ

Sàn 80% line coverage cho toàn bộ backend và UI; tối thiểu 90% cho module đăng nhập (`scripts/checks/coverage.ps1`, bước `coverage floor` của `verify.ps1`). Không hạ ngưỡng nào.
