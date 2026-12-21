# Hướng dẫn build – U11 site-branding

Mọi lệnh chạy từ thư mục gốc dự án, bằng PowerShell 7. Theo quy ước của chủ dự án, AI không chạy build, test hay `verify.ps1`: chủ dự án chạy rồi báo xong, AI đọc kết quả.

## Cài đặt phụ thuộc và môi trường

- .NET SDK theo `global.json`, Node theo `.nvmrc`, pnpm theo `package.json`, Docker đang chạy (test tích hợp dùng Testcontainers với PostgreSQL 17 thật).
- `pnpm install --frozen-lockfile` cho `apps/web`, `apps/admin`, `packages/design-tokens`, `packages/api-client`, `tests/e2e`.
- Không cần biến môi trường mới cho build. Hai biến mới `LIGHTHOUSE_THEMES` và `LIGHTHOUSE_MODES` của `deploy/docker-compose.yml` chỉ dùng khi đo Lighthouse và đã được phân loại là biến thường trong `scripts/lib/compose-rules.ps1`.
- Không thêm gói NuGet hay npm mới; không thêm bí mật.

## Lệnh build

```powershell
pwsh -File scripts/verify.ps1
```

`verify.ps1` gồm: kiểm tra Compose, quét secret, build `-warnaserror`, kiểm tra hợp đồng API (sinh lại client từ OpenAPI rồi `git diff` và `tsc`), test backend, test script PowerShell, lint, format (`dotnet format`, Prettier), typecheck, test UI có coverage, sàn coverage, giới hạn bundle.

Khi hợp đồng API đổi (đã đổi ở U11: C11, C12):

```powershell
pwsh -File scripts/update-contract.ps1
```

## Kiểm tra sau build

- `verify passed` ở dòng cuối và mã thoát 0.
- Sàn coverage: backend 80%, backend đăng nhập 90%, web 80%, admin 80% (`scripts/checks/coverage.ps1`).
- Bundle: mỗi trang web ≤ 150 KB, admin ≤ 250 KB.
- `git status` không có thay đổi ngoài ý muốn sau khi sinh lại client OpenAPI.

## Lỗi thường gặp

- Test tích hợp đỏ ngay khi khởi động: Docker chưa chạy.
- `deployment-pipeline.tests.ps1` báo `WSL ... execvpe(/bin/bash)`: `bash` đang trỏ tới WSL. Đặt Git Bash lên đầu PATH: `$env:PATH = 'C:\Program Files\Git\bin;' + $env:PATH`.
- `Code style issues` ở bước format: chạy `pnpm exec prettier --write <file>` cho file được nêu.
- `CvApiTests.A_receiver_that_fails...` thỉnh thoảng đỏ khi máy tải nặng (không thuộc U11, đã pass khi chạy lại); chạy lại bước đó trước khi điều tra.
