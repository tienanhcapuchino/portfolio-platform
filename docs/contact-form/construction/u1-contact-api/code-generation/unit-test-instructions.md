# Unit Test Instructions – u1-contact-api

Phương pháp: test-after theo từng tầng (Domain, Application, Infrastructure, Api); chiến lược Standard (5–8 test mỗi thành phần, cộng test tích hợp cho các ranh giới chính). Test runner đã có sẵn: xUnit trong `tests/Portfolio.UnitTests` và `tests/Portfolio.IntegrationTests` (Testcontainers PostgreSQL 17, cần Docker Desktop đang chạy cho test tích hợp).

## Lệnh chạy theo Unit (chạy từ thư mục gốc dự án)

Test đơn vị (không cần Docker), mọi test của Unit nằm trong namespace `Portfolio.UnitTests.Contact`:

```powershell
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "FullyQualifiedName~Portfolio.UnitTests.Contact"
```

Test tích hợp (cần Docker), mọi test của Unit nằm trong namespace `Portfolio.IntegrationTests.Contact`:

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Contact"
```

Test của `TurnstileVerifier` thêm `Capacity` nằm cạnh test hiện có, chạy bằng:

```powershell
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "FullyQualifiedName~Portfolio.UnitTests.Admin.Application.TurnstileVerifierTests"
```

## Mục tiêu độ phủ

- Code mới của Unit: tối thiểu 80% line coverage; sàn 80% cho toàn backend do `scripts/checks/coverage.ps1` kiểm tra trên toàn bộ bộ test ở Build and Test (một lần chạy theo Unit không đánh giá sàn này). Không hạ ngưỡng trong `tests/coverlet.runsettings`.

## Mock và dữ liệu

- Turnstile: dùng `FakeTurnstileVerifier` có sẵn (`tests/Portfolio.IntegrationTests/Admin/Api/FakeTurnstileVerifier.cs`) hoặc thêm một bản giả cho kết quả `Capacity`; không gọi Cloudflare thật.
- Thời gian: `FakeTimeProvider` (Microsoft.Extensions.TimeProvider.Testing) cho bộ đếm tần suất và tác vụ xóa.
- Cơ sở dữ liệu: `PostgresFixture` và `ContentDb`/`ApiFactory` có sẵn; mỗi test tạo cơ sở dữ liệu riêng.
- IP: dùng tiêu đề `ApiFactory.ConnectionAddressHeader` để giả lập địa chỉ kết nối và `CF-Connecting-IP`; proxy tin cậy `172.30.0.10`.
- Dữ liệu cá nhân trong test là chuỗi giả có thể nhận diện (ví dụ `test-name-…`) để kiểm tra chúng không xuất hiện trong log.

## Kiểm tra cuối Unit

- `pwsh -File scripts/verify.ps1` phải xanh (Docker đang chạy), gồm kiểm tra hợp đồng API và Compose.
