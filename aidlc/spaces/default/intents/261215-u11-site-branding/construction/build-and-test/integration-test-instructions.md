# Hướng dẫn test tích hợp – U11 site-branding

Chiến lược Standard: test tích hợp cho các ranh giới chính và tương tác giữa các Unit.

## Ranh giới được kiểm

| Ranh giới | Nơi kiểm | Lệnh |
|---|---|---|
| API và PostgreSQL thật: `GET /api/public/branding`, `GET/PUT /api/admin/branding`, khóa phiên bản, 401/403/409/413/422/429 | `tests/Portfolio.IntegrationTests/Branding/Api` | `dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Branding"` |
| Schema và migration: bảng một dòng, bảy khóa ngoại `RESTRICT`, CHECK của `media_usages`, down-migration | `.../Branding/Persistence` | cùng lệnh trên |
| U11 với Media (U5): đăng ký chỗ dùng ảnh, chặn xóa ảnh đang dùng, danh sách ảnh 6 câu lệnh | `.../Media/MediaRepositoryTests`, `.../Content/ContentSchemaTests` | `dotnet test tests/Portfolio.IntegrationTests/Portfolio.IntegrationTests.csproj --filter "FullyQualifiedName~Portfolio.IntegrationTests.Media"` |
| U11 với Public site (U3): thẻ làm mới `branding` hai phía | `tests/Portfolio.UnitTests/Branding/Application/RevalidationTagContractTests.cs`, `apps/web/src/__tests__/u11-site-branding/tag-contract.test.ts` | chạy trong `verify.ps1` |
| Web, admin và API thật trong Docker: lưu rồi xem ở public ≤ 10 giây, hai tab, trang đăng nhập, mọi theme | `tests/e2e/specs/{admin-u11-branding,admin-u11-login-brand,web-u11-branding}.spec.ts` | `pwsh -File scripts/e2e.ps1` |

## Thiết lập

- Docker đang chạy. E2E dùng `docker-compose.e2e.yml`, dữ liệu seed cố định, tài khoản admin seed, Turnstile test key; không có Cloudflare Access và nginx e2e chuyển mọi `/api/`, nên route Tunnel không kiểm được ở đây (kiểm tay ở Operation, `deploy/README.md` mục 3.8).
- `scripts/e2e.ps1` chạy toàn bộ bộ E2E (khoảng 162 test).

## Mục tiêu độ phủ

Sàn 80% dòng cho backend và UI, 90% cho module đăng nhập, do `scripts/checks/coverage.ps1` đo trong `verify.ps1`. Không hạ ngưỡng.

## Ngoài phạm vi của các lệnh trên

Lighthouse (ma trận 5 theme × 2 chế độ): `pwsh -File scripts/lighthouse.ps1` (cần Docker; mỗi lần đo cả ma trận mất lâu), hoặc trong `test.yml`.
