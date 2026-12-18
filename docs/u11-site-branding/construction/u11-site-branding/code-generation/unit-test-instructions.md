# Unit Test Instructions – u11-site-branding

Backend: xUnit và Testcontainers (cần Docker đang chạy; test tích hợp chạy PostgreSQL thật). Design tokens, admin và web: Vitest, Testing Library, MSW. E2E: Playwright cùng `@axe-core/playwright`. Cấu hình sẵn có, không thêm bộ chạy và không thêm gói mới.

**Quy ước của chủ dự án:** AI không chạy test hay `verify.ps1`. Ở mỗi điểm dừng của kế hoạch, AI đưa lệnh dưới đây, kết thúc lượt; chủ dự án chạy rồi báo xong; AI đọc kết quả.

## Lệnh chạy theo Unit (chạy từ thư mục gốc dự án)

Test của Unit đặt trong các thư mục `Branding` (backend), `branding` (admin), `u11-site-branding` (web và design-tokens) riêng để lọc đúng Unit.

```powershell
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "FullyQualifiedName~Portfolio.UnitTests.Branding"
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Branding"
```

```powershell
pnpm --filter @portfolio/design-tokens exec vitest run src/__tests__/u11-site-branding
```

```powershell
pnpm --filter admin exec vitest run src/__tests__/branding
```

```powershell
pnpm --filter web exec vitest run src/__tests__/u11-site-branding
```

Test của Unit trước bị sửa (sidebar, media, đọc công khai, Persistence):

```powershell
pnpm --filter admin exec vitest run src/__tests__/shell src/__tests__/media
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Persistence"
```

Spec E2E chạy qua `scripts/e2e.ps1` (cần Docker): `admin-u11-branding.spec.ts`, `web-u11-branding.spec.ts`, `admin-u11-login-brand.spec.ts`.

### Test bổ sung của loop-back 1 (Step 22 đến 24)

Các lệnh Unit ở trên đã gồm các file mới (cùng thư mục `Branding`, `branding`, `u11-site-branding`). File mới theo NFR:

| NFR | File | Chạy bằng |
|---|---|---|
| NFR2.11, NFR23.13, NFR22.15 (mức dịch vụ) | `tests/Portfolio.UnitTests/Branding/Application/BrandingObservabilityTests.cs` | lệnh xUnit đơn vị |
| NFR22.12 | `BrandingRepositoryTests` (test mới: lưu song song với xóa ảnh, 10 vòng) | lệnh xUnit tích hợp |
| NFR25.2 | `tests/Portfolio.IntegrationTests/Branding/Persistence/BrandingRollbackTests.cs` | lệnh xUnit tích hợp |
| NFR22.15 (413, 429), NFR23.5, NFR23.10, NFR23.11, NFR23.13, NFR23.14 | `tests/Portfolio.IntegrationTests/Branding/Api/BrandingLogAndErrorTests.cs` | lệnh xUnit tích hợp |
| NFR22.10, NFR22.1 | `apps/web/src/__tests__/u11-site-branding/branding-failure-recovery.test.ts` (một test chờ 1 giây thật) | lệnh Vitest web |
| NFR24.2 | `apps/admin/src/__tests__/branding/no-text-leak.test.tsx` | lệnh Vitest admin |
| NFR24.1 (360 px), NFR22.15 và NFR23.10 (quét log trong Seq của stack E2E) | `admin-u11-branding.spec.ts` (hai test cuối) | `scripts/e2e.ps1`; test quét log tự dừng với thông báo nếu không đọc được Seq (`SEQ_URL`, mặc định `http://seq`) |

`pwsh -File scripts/verify.ps1` do chủ dự án tự chạy (xem Step 21 của kế hoạch); AI không chạy.

## Mục tiêu độ phủ

Sàn 80% dòng cho toàn bộ backend và toàn bộ UI (web và admin) được Build and Test đo trên bộ test đầy đủ bằng `scripts/checks/coverage.ps1`; không đổi ngưỡng và các lệnh Unit-scoped ở trên không phán quyết sàn này. Mỗi thành phần 5 đến 8 test; `BrandingRules` (chỗ chèn bản quyền, độ dài, bản tối cần bản sáng, favicon) và khóa phiên bản nhắm trên 90% dòng riêng. Các ngưỡng chất lượng giữ nguyên: Lighthouse ≥ 95, không lỗi axe nghiêm trọng, tương phản ≥ 4,5:1 cho chữ thường và ≥ 3:1 cho chữ lớn ở mọi theme và chế độ.

## Mock và dữ liệu

- Đơn vị: kho và repository giả trong bộ nhớ, đồng hồ giả (năm của `{year}`), `IRevalidationNotifier` giả.
- Tích hợp: PostgreSQL thật; dữ liệu mẫu gồm ảnh Media có kích thước vuông và không vuông, bản ghi `site_settings` đã lưu, Hồ sơ có tên.
- Bảng ca biên chỗ chèn `contracts/branding/placeholder-cases.json` dùng chung cho xUnit, web và admin.
- Admin và web: MSW cho mọi lời gọi; API giả chậm, lỗi 5xx và trả HTML cho các ca suy giảm êm.
- E2E: dữ liệu seed cố định, tài khoản admin seed, Turnstile test key; môi trường test không có Cloudflare Access; nginx e2e đã chuyển mọi `/api/` nên không kiểm được route Tunnel (kiểm tay ở Operation).
