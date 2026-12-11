# Unit Test Instructions – u3-contact-page

Web: Vitest, Testing Library, MSW. E2E: Playwright và axe. Cấu hình sẵn có, không thêm bộ chạy.

## Lệnh chạy theo Unit (chạy từ thư mục gốc dự án)

Test mới đặt trong `apps/web/src/__tests__/contact/`.

```powershell
pnpm --filter web exec vitest run src/__tests__/contact
```

Test của Unit trước bị sửa (thêm site key):

```powershell
pnpm --filter web exec vitest run src/__tests__/u1/dock.test.tsx src/__tests__/u1/hero.test.tsx src/__tests__/u3/components.test.tsx src/__tests__/u3/pages.test.tsx src/__tests__/u3/helpers.test.ts
```

## Mục tiêu độ phủ

Sàn 80% dòng cho web được Build and Test đo trên toàn bộ bộ test; không đổi ngưỡng. 5 đến 8 test cho mỗi thành phần.

## Mock và dữ liệu

- API: MSW cho `POST /api/public/contact`; quá hạn 20 giây dùng đồng hồ giả.
- Turnstile: giả đối tượng `window.turnstile` và sự kiện tải script; không gọi Cloudflare trong Vitest.
- E2E: khóa thử Turnstile công khai của Cloudflare; cần Docker và mạng tới `challenges.cloudflare.com`.
- Dữ liệu giả, không dùng email thật.

## Kiểm tra cuối Unit

`pwsh -File scripts/verify.ps1` xanh. Spec E2E chạy qua `scripts/e2e.ps1`.
