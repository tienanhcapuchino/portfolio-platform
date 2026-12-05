# Hướng dẫn test – u2-content-api

## Khung test

| Phần | Công cụ |
|---|---|
| Domain, Application, khung giới hạn tần suất | xUnit, `tests/Portfolio.UnitTests/Content/` |
| Schema, truy cập dữ liệu, API, lệnh nạp | xUnit và Testcontainers (PostgreSQL 17), `tests/Portfolio.IntegrationTests/Content/` |
| Chốt an toàn và luật Compose | PowerShell 7, `scripts/tests/u2-content-api.tests.ps1` |

Cần .NET SDK theo `global.json`, Docker đang chạy và PowerShell 7. Khung test của U1 đã có; U2 chỉ thêm thư mục và một file test script.

## Lệnh chạy riêng cho Unit

Chạy từ thư mục gốc của workspace.

```powershell
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "FullyQualifiedName~Portfolio.UnitTests.Content"
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Content"
```

```powershell
pwsh -NoProfile -File scripts/tests/u2-content-api.tests.ps1
```

Mọi test mới của U2 nằm trong namespace `...Content` để hai lệnh đầu bao đủ.

## Phạm vi (chiến lược Standard)

| Thành phần | Số test dự kiến | Nội dung chính |
|---|---|---|
| Domain Content | 16 | chuỗi trống, slug, giới hạn, đường dẫn, tính công khai, khóa slug |
| Dựng phản hồi | 8 | thiếu ngôn ngữ, khối hệ thống, không lộ trường quản trị |
| Schema và migration | 6 | ràng buộc, xóa mềm, thời điểm |
| Truy cập dữ liệu | 10 | ma trận trạng thái, thứ tự, số truy vấn, database treo |
| API | 16 | sáu đường dẫn, 404, 422, `ETag`, lỗi, log |
| Giới hạn tần suất | 8 | đếm chung, chỉ qua proxy, hành vi U1 giữ nguyên, cấu hình sai |
| Lệnh nạp | 7 | chốt môi trường, nạp lại, giao dịch, độ bao phủ mẫu |
| Script | 10 | từng nhánh của chốt an toàn, luật Compose mới |

## Độ phủ

Sàn 80% line coverage cho toàn bộ backend, không hạ. Build and Test đo trên bộ test đầy đủ; ba lệnh trên không chấm sàn này.

## Giả lập và dữ liệu test

- Thời gian: `TimeProvider` giả, không dùng đồng hồ thật cho tính công khai.
- Database: PostgreSQL thật trong container; mỗi nhóm test tạo database riêng. Test "database treo" dùng container riêng và tạm dừng nó.
- Proxy tin cậy: dùng header giả địa chỉ kết nối của `ApiFactory`.
- Chốt an toàn: test hàm quyết định với đầu vào giả; không bật, dừng hay xóa container.
- Dữ liệu test dựng trong từng test; không dùng dữ liệu của máy dev và không chứa secret.

## Ngoài ba lệnh trên

`pwsh -File scripts/verify.ps1` phải xanh trước khi đề nghị duyệt. `scripts/e2e.ps1` và `scripts/measure-read-latency.ps1` chạy ở checkpoint U2 và trước khi merge, cần `deploy/.env` của máy dev.
