# Unit Test Instructions – u2-admin-inbox

Backend: xUnit và Testcontainers (cần Docker). Admin: Vitest, Testing Library, MSW. Cấu hình sẵn có, không thêm bộ chạy.

## Lệnh chạy theo Unit (chạy từ thư mục gốc dự án)

Test đặt trong các thư mục `Inbox` riêng để lọc đúng Unit.

```powershell
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "FullyQualifiedName~Portfolio.UnitTests.Inbox"
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Inbox"
```

```powershell
pnpm --filter admin exec vitest run src/__tests__/inbox
```

Test bị sửa của Unit trước (chỉ mục, sidebar):

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Contact.ContactSchemaTests"
```

```powershell
pnpm --filter admin exec vitest run src/__tests__/shell
```

## Mục tiêu độ phủ

Sàn 80% dòng cho backend và admin được Build and Test đo trên toàn bộ bộ test; không đổi ngưỡng. 5 đến 8 test cho mỗi thành phần.

## Mock và dữ liệu

- API: database thật trong container; lỗi DB giả bằng cách ngắt kết nối như test liên hệ.
- Admin: MSW cho mọi lời gọi; giả bề rộng màn hình cho hai bố cục.
- Dữ liệu giả, không dùng email thật.

## Kiểm tra cuối Unit

`pwsh -File scripts/verify.ps1` xanh. Spec E2E chạy qua `scripts/e2e.ps1`.
