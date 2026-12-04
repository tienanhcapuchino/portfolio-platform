# Unit Test Instructions – u1-skeleton

## Cài đặt khung test

- Backend: xUnit trong `tests/Portfolio.UnitTests` và `tests/Portfolio.IntegrationTests`; test của Unit này gắn trait `Unit=u1-skeleton`. Test tích hợp dùng Testcontainers với PostgreSQL 17 và `WebApplicationFactory`; cần Docker đang chạy.
- UI: Vitest + React Testing Library + MSW; test của Unit này nằm trong `src/__tests__/u1/` của `apps/web`, `apps/admin`, `packages/design-tokens`.
- Script: `scripts/tests/u1-repo-rules.tests.ps1`, không cần module ngoài; Node có sẵn cho test của smoke và seq-init.
- Chuẩn bị một lần ở gốc dự án: `pnpm install --frozen-lockfile` sau khi lock file đã có (lần đầu ở Step 2: `pnpm install`), `dotnet restore Portfolio.slnx`.

## Lệnh chạy test của Unit (từ gốc dự án)

Lệnh dùng được ngay từ Step 2:

```powershell
dotnet test tests/Portfolio.UnitTests/Portfolio.UnitTests.csproj --filter "Unit=u1-skeleton"
```

```powershell
dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "Unit=u1-skeleton"
```

```powershell
pnpm --filter ./packages/design-tokens exec vitest run src/__tests__/u1
```

```powershell
pnpm --filter ./apps/web exec vitest run src/__tests__/u1
```

```powershell
pnpm --filter ./apps/admin exec vitest run src/__tests__/u1
```

```powershell
pwsh -File scripts/tests/u1-repo-rules.tests.ps1
```

## Số lượng và trọng tâm

| Thành phần | Số test khoảng | Trọng tâm |
|---|---|---|
| Database và migrator | 7 | Áp và chạy lại migration, vai trò, quy ước |
| Truy cập dữ liệu và `check-isolation` | 8 | Thời gian chờ, thử lại, ba kết cục của phép thử cách ly |
| Logic nền | 22 | Lỗi, giới hạn tần suất, proxy tin cậy, cấu hình, readiness |
| API (tích hợp) | 18 | Health, C10, header, log, tài liệu API theo môi trường |
| Design token | 5 | Tương phản sáng và tối |
| web | 14 | Dòng trạng thái, CSP nonce, header, health |
| admin | 6 | Trang giữ chỗ, cấu hình lúc chạy, nginx |
| Script, smoke, seq-init | 10 | Mỗi luật có trường hợp đạt và vi phạm |

Mỗi nhóm có đường thành công và ít nhất hai trường hợp lỗi hoặc biên.

## Test thêm khi trả nợ U1 (Step 22–28)

| Phần | Số test khoảng | Chạy bằng |
|---|---|---|
| Log 503 có thân của web | 2 | `pnpm --filter ./apps/web exec vitest run src/__tests__/u1` |
| Bộ lọc job `contract` | 2 | `pwsh -File scripts/tests/u1-repo-rules.tests.ps1` |
| Trung vị Lighthouse | 2 | `pwsh -File scripts/tests/u1-repo-rules.tests.ps1` (gồm test Node) |

## Coverage

Sàn 80% line coverage riêng cho backend, web và admin; `pwsh -File scripts/verify.ps1` và Build and Test đo trên toàn bộ test. Các lệnh theo Unit ở trên không bật ngưỡng coverage. Không hạ ngưỡng và không loại mã viết tay khỏi phép đo; chỉ loại mã sinh tự động và file cấu hình công cụ.

## Mock và stub

- web: MSW giả api (200, 503, lỗi mạng, treo quá 2 giây).
- api: đồng hồ giả (`TimeProvider`) cho giới hạn tần suất và cache readiness; endpoint thử giới hạn chỉ đăng ký trong host test.
- Seq và smoke: máy chủ HTTP giả cục bộ.
- Không giả PostgreSQL trong test tích hợp.

## Dữ liệu test

Mỗi lớp test tích hợp dùng database mới trong container; mật khẩu test sinh lúc chạy, không ghi vào repo.

## Ngoài lệnh theo Unit

Playwright (E2E, axe), smoke trong Compose, phép thử cách ly trên PostgreSQL của máy và Lighthouse cần stack đang chạy; chạy bằng `scripts/skeleton-check.ps1` ở Step 20 nếu máy đủ điều kiện, nếu không thì ghi là chưa chạy.
