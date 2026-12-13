# Unit Test Instructions – u6-admin-content

Backend: xUnit và Testcontainers (cần Docker đang chạy; test tích hợp chạy PostgreSQL thật). Admin và web: Vitest, Testing Library, MSW. E2E: Playwright cùng `@axe-core/playwright`. Cấu hình sẵn có, không thêm bộ chạy; gói mới chỉ là `Markdig` (.NET) và `remark-directive` (web).

## Lệnh chạy theo Unit (chạy từ thư mục gốc dự án)

Test của Unit đặt trong các thư mục `AdminContent` (backend), `content` (admin) và `u6-admin-content` (web) riêng để lọc đúng Unit.

```powershell
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "FullyQualifiedName~Portfolio.UnitTests.AdminContent"
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.AdminContent"
```

```powershell
pnpm --filter admin exec vitest run src/__tests__/content
```

```powershell
pnpm --filter web exec vitest run src/__tests__/u6-admin-content
```

Test của Unit trước bị sửa (sidebar, đọc công khai, quy tắc Compose, media):

```powershell
pnpm --filter admin exec vitest run src/__tests__/shell
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Persistence"
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Content"
```

```powershell
pwsh -File scripts/tests/u1-repo-rules.tests.ps1
```

Spec E2E chạy qua `scripts/e2e.ps1` (cần Docker): `admin-u6-projects.spec.ts`, `admin-u6-editor.spec.ts`, `admin-u6-profile-experience-skill.spec.ts`, `web-u6-content.spec.ts`.

`pwsh -File scripts/verify.ps1` do chủ dự án tự chạy (xem quy ước ở kế hoạch Step 21); AI không chạy.

## Mục tiêu độ phủ

Sàn 80% dòng cho toàn bộ backend và toàn bộ UI (web và admin) được Build and Test đo trên bộ test đầy đủ bằng `scripts/checks/coverage.ps1`; không đổi ngưỡng và các lệnh Unit-scoped ở trên không phán quyết sàn này. Mỗi thành phần 5 đến 8 test; module Markdown, xuất bản theo ngôn ngữ và khóa phiên bản nhắm trên 90% dòng riêng. Các ngưỡng chất lượng giữ nguyên: xem trước p95 ≤ 300 ms với 100.000 ký tự, Lighthouse ≥ 95, không lỗi axe nghiêm trọng.

## Mock và dữ liệu

- Đơn vị: kho và repository giả trong bộ nhớ, đồng hồ giả, `IRevalidationNotifier` giả.
- Tích hợp: PostgreSQL thật; dữ liệu mẫu gồm Dự án nháp, đã xuất bản một ngôn ngữ, thùng rác, 1.000 Dự án và 1.000 Kỹ năng cho phân trang.
- Markdown: bộ mẫu chung `contracts/markdown/samples/*.md` kèm `*.expected.html`, chạy bằng cả xUnit và Vitest; hai bên phải ra cùng kết quả.
- Admin và web: MSW cho mọi lời gọi; không dùng dữ liệu thật.
- E2E: dữ liệu seed cố định, tài khoản admin seed, Turnstile test key; môi trường test không có Cloudflare Access.
