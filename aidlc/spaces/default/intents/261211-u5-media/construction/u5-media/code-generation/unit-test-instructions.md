# Unit Test Instructions – u5-media

Backend: xUnit và Testcontainers (cần Docker đang chạy; test tích hợp chạy PostgreSQL và image RustFS 1.0.7 đã pin). Admin và web: Vitest, Testing Library, MSW. E2E: Playwright cùng `@axe-core/playwright`. Cấu hình sẵn có, không thêm bộ chạy.

## Lệnh chạy theo Unit (chạy từ thư mục gốc dự án)

Test của Unit đặt trong các thư mục `Media` riêng để lọc đúng Unit.

```powershell
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "FullyQualifiedName~Portfolio.UnitTests.Media"
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Media"
```

```powershell
pnpm --filter admin exec vitest run src/__tests__/media
```

```powershell
pnpm --filter web exec vitest run src/__tests__/u5-media
```

Test của Unit trước bị sửa (sidebar, hợp đồng, quy tắc Compose):

```powershell
pnpm --filter admin exec vitest run src/__tests__/shell
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Persistence"
```

```powershell
pwsh -File scripts/tests/u1-repo-rules.tests.ps1
```

Spec E2E chạy qua `scripts/e2e.ps1` (cần Docker): `admin-u6-media.spec.ts`, `web-u5-project-cover.spec.ts`.

## Mục tiêu độ phủ

Sàn 80% dòng cho toàn bộ backend và toàn bộ UI (web và admin) được Build and Test đo trên bộ test đầy đủ bằng `scripts/checks/coverage.ps1`; không đổi ngưỡng và lệnh Unit-scoped ở trên không phán quyết sàn này. Mỗi thành phần 5 đến 8 test; module Media nhắm trên 80% dòng riêng.

## Mock và dữ liệu

- Đơn vị: kho ảnh giả trong bộ nhớ, repository giả, đồng hồ giả cho cổng đồng thời và dọn mồ côi.
- Tích hợp: PostgreSQL thật và image RustFS thật trong container; ảnh mẫu tạo trong test (JPEG có EXIF, PNG, WebP, GIF động, SVG, file đổi đuôi, ảnh sát và vượt 40 triệu điểm ảnh, file 5 MB và 5 MB cộng 1 byte).
- Admin và web: MSW cho mọi lời gọi; không dùng ảnh hay dữ liệu thật.
- Khóa RustFS dùng trong test là khóa riêng của môi trường test, không phải khóa production.

## Kiểm tra cuối Unit

`pwsh -File scripts/verify.ps1` xanh (cần Docker). Test bộ nhớ hai ảnh 40 triệu điểm ảnh đồng thời dưới `mem_limit` 448m chạy trong bước này; nếu không đạt thì hạ ngưỡng điểm ảnh theo NFR Design, không hạ sàn nào.
