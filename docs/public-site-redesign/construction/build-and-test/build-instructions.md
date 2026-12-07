# Build Instructions – public-site-redesign

Phạm vi: chỉ `apps/web` (Next.js 16, React 19, CSS) cùng test của nó. `packages/design-tokens` và `apps/admin` không đổi.

## Đầu vào từ Code Generation

Các lệnh bên dưới lấy từ ba tài liệu của mỗi Unit (`u1-theme-dock-hero`, `u2-home-and-cards`, `u3-pages-and-states`) trong `construction/<unit>/code-generation/`:

- `code-generation-plan.md` (plan): Testing Contract, sàn coverage 80%, bước kiểm runner.
- `unit-test-instructions.md` (unit-test-instructions): lệnh Vitest theo Unit.
- `code-summary.md` (code-summary): tệp tạo/sửa, kết quả kiểm và các lưu ý cần nêu ở gate.

## Yêu cầu trước

- Node `>=24.15.0` (máy kiểm trong phiên này chạy Node 22 và pnpm chỉ cảnh báo engine) và pnpm.
- Cài phụ thuộc từ thư mục gốc repo:

```bash
pnpm install --frozen-lockfile
```

## Môi trường

| Biến | Dùng cho | Ghi chú |
|---|---|---|
| `API_INTERNAL_URL` | `next start` / `next build` gọi `/api/public/*` | Ví dụ `http://localhost:5000` (API thật hoặc mock) |
| `SITE_URL` | sitemap, thẻ meta | Ví dụ `http://localhost:3000` |
| `REVALIDATE_SECRET` | production build, ≥ 32 ký tự | Không commit giá trị thật; dùng giá trị thử khi chạy cục bộ |

Không publish port trong Docker Compose; chạy qua `docker-compose.e2e.yml` cho E2E đầy đủ.

## Build

```bash
pnpm --filter web build
```

Kiểm: lệnh thoát 0 và liệt kê các route `/[locale]`, `/[locale]/projects`, `/[locale]/projects/[slug]`, `/[locale]/cv`, `/[locale]/privacy`.

Sau `next build` hoặc `next dev`, kiểm `apps/web/next-env.d.ts` vẫn import `./.next/dev/types/routes.d.ts` và `root-params.d.ts` (khôi phục nếu bị ghi đè) và xóa `apps/web/AGENTS.md` nếu dev server sinh ra.

## Kiểm tĩnh (lệnh xác minh đã duyệt)

```bash
pnpm --filter web test:coverage && pnpm --filter web lint && pnpm --filter web exec tsc -p tsconfig.json --noEmit
```

Không dùng `pnpm --filter web typecheck` vì nó ghi lại `next-env.d.ts`.

Kiểm bất biến: `git diff --exit-code -- packages/design-tokens apps/admin` phải thoát 0.

## Kiểm toàn repo (chủ dự án chạy trên máy Windows có đủ công cụ)

```powershell
pwsh -File scripts/verify.ps1
```

Gồm build backend `-warnaserror`, `dotnet test`, `pnpm -r lint`, `typecheck`, `pnpm test`. Phiên này không có `pwsh`, `dotnet` hay Docker nên chưa chạy được.

## Xử lý sự cố thường gặp

- `next start` trả 500: thiếu `REVALIDATE_SECRET` (cần ≥ 32 ký tự) hoặc `API_INTERNAL_URL` không tới được API.
- Playwright báo thiếu `chromium_headless_shell-<số>`: phiên bản trình duyệt không khớp phiên bản Playwright của dự án. Chạy E2E trên image e2e của dự án thay vì máy cục bộ.
- `typecheck` làm `next-env.d.ts` đổi: khôi phục như trên.
