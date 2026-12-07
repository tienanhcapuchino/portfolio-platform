# Integration Test Instructions – public-site-redesign

Chiến lược Standard: kiểm các ranh giới chính giữa trang web, API công khai và trình duyệt. Backend và `apps/admin` không đổi nên không có test tích hợp backend mới.

## Thiết lập

- Chạy trên chính image sẽ deploy bằng `docker-compose.e2e.yml` (dữ liệu seed cố định, khóa Turnstile thử, không có Cloudflare Access). Không publish port.
- Máy dev Windows dùng PowerShell 7. Cài phụ thuộc: `pnpm install --frozen-lockfile`.

## Chạy

```bash
pnpm --filter @portfolio/e2e exec playwright test --trace off
```

Lần đầu để tạo ảnh tham chiếu cho ảnh chụp so sánh (360/768/1280, EN/VI, sáng/tối):

```bash
pnpm --filter @portfolio/e2e exec playwright test --update-snapshots --trace off
```

Rồi chạy lại không có cờ đó và xem ảnh bằng mắt trước khi commit.

Lọc theo Unit: `u1-theme-dock-hero`, `u2-home-and-cards`, `u3-pages-and-states`, `u3-public-site`, `skeleton`.

## Ranh giới được kiểm

| Ranh giới | Spec |
|---|---|
| Web ↔ `/api/public/*` (profile, projects, pages, cv availability) | `u3-public-site`, `u3-pages-and-states` |
| Dock, chủ đề sáng/tối, ngôn ngữ EN/VI giữa các trang | `u1-theme-dock-hero`, `u3-public-site` |
| Thẻ dự án, lọc theo chip, trang chi tiết, liên kết quay lại | `u2-home-and-cards`, `u3-pages-and-states` |
| Trang CV và tải PDF | `u3-public-site` (cần API thật sinh PDF) |
| Trang lỗi 404 | `skeleton`, `u3-pages-and-states` |
| Tắt JavaScript, CSP, tràn ngang, axe | `u1`/`u2`/`u3` specs |

## Kỳ vọng

- Tất cả spec xanh trên image e2e; sàn coverage 80% cho web giữ nguyên (xem `build-instructions.md`).
- Lighthouse CI ≥ 95 cho `/` và `/vi` (mobile, desktop, chế độ sáng) qua `test.yml`.
- Bằng chứng chạy trong phiên này (Chromium thật, mock API): xem `test-results.md`.
