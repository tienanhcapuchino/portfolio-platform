# Code Summary – u3-contact-page

Trang liên hệ `/contact` (vi, en) với form, Turnstile, thông báo, lối vào từ trang chủ, dock và trang CV, sitemap và CSP theo cờ bật. Không đổi dữ liệu, không đổi API, không thêm phụ thuộc. Danh sách tệp đầy đủ ở `source-manifest.json`.

## Tệp

Tạo mới (đường dẫn tính từ `apps/web/src`):

- `app/[locale]/contact/page.tsx`: trang (404 khi tắt, metadata, `noscript`, ghi chú quyền riêng tư).
- `components/contact/`: `ContactForm`, `TurnstileField`, `turnstile-loader`, `HoneypotField`, `CharacterCounter`, `ContactToast`.
- `lib/contact/validate.ts` (cùng quy tắc `ContactRequestValidator`), `lib/contact/send.ts` (mọi phản hồi thành một kết quả, bỏ cuộc sau 20 giây).
- `__tests__/contact/`: 6 tệp test và `support.tsx`.
- `tests/e2e/specs/u8-contact.spec.ts`.

Sửa:

- `lib/config.ts`, `lib/startup.ts`, `instrumentation.ts`, `lib/security-headers.ts`, `proxy.ts`, `lib/sitemap.ts`, `lib/i18n/{vi,en}.ts`, `app/[locale]/cv/page.tsx`, `app/globals.css`.
- Test cũ đặt thêm site key: `u1/dock`, `u1/hero`, `u3/components`, `u3/pages`.
- `deploy/docker-compose.yml`, `docker-compose.e2e.yml`, `.env.example`, `README.md`.
- `scripts/tests/u3-public-site.tests.ps1` (Lighthouse đo 7 trang), chú thích `scripts/lighthouse.ps1`.
- `tests/e2e/specs/admin-u5-inbox.spec.ts` (không còn phụ thuộc tin mẫu ở trang 1), chú thích trong `u1-theme-dock-hero.spec.ts`.
- Ảnh chuẩn E2E: 10 ảnh trang chủ, 6 ảnh trang CV (thêm nút và mục "Liên hệ").

## Quyết định

- Tính năng chỉ bật khi `FEATURE_CONTACT` bật và `TURNSTILE_SITE_KEY` hợp lệ; khi tắt, chuỗi CSP giữ y như trước.
- Đồng hồ 10 giây của Turnstile chỉ tính đến lúc widget được dựng; liên kết quyền riêng tư chỉ hiện khi trang `privacy` tồn tại (theo mục "Chỉnh so với thiết kế đã duyệt" của plan).
- Khi đang gửi, nút dùng `aria-disabled` (giữ focus, vẫn đọc được "Đang gửi…"); trước khi trang tương tác được, nút `disabled` và ba ô chỉ đọc.
- `.contact-turnstile` có `line-height: 0` để widget không đẩy nút Gửi; liên kết trong ghi chú có gạch chân (axe `link-in-text-block`).

## Kết quả kiểm tra

| Kiểm tra | Kết quả |
|---|---|
| `vitest run src/__tests__/contact` | 6 tệp, 107/107 qua |
| 5 tệp test cũ trong `unit-test-instructions.md` | 122/122 qua |
| `pwsh -File scripts/verify.ps1` (lượt 3) | xanh |
| Backend (trong lượt 3) | unit 561/561, integration 404/404 |
| UI (trong lượt 3) | web 540/540, admin 234/234, design-tokens 58/58 |
| Độ phủ dòng (sàn 80%) | web 98,14% (1056/1076), admin 96,61%, backend 94,80%, đăng nhập admin 94,62% (sàn 90%) |
| Bundle | `/[locale]/contact` 142,7 KB, mọi trang trong 150 KB |
| `scripts/e2e.ps1` | 125 qua, 1 trượt (xem dưới); lượt đối chiếu sau khi tạo ảnh chuẩn cho cùng kết quả |
| `scripts/lighthouse.ps1` | qua cả 7 trang; trung vị `/contact` 96/100/100/100, `/vi/contact` 99/100/100/100 (Performance/Accessibility/Best Practices/SEO) |

Các lượt `verify.ps1` trước: lượt 1 đỏ ở test backend (403/404, `SeedSampleTests.Existing_records_are_never_overwritten...`; chạy riêng lớp này 19/19 qua và lượt 2, 3 đều qua, nên nghi chập chờn, chưa rõ nguyên nhân). Lượt 2 đỏ ở test script vì còn đòi 5 trang Lighthouse; đã sửa.

## Cập nhật sau khi duyệt (11/12/2026)

Các mục dưới đây ghi lúc sinh code. Sau đó: lỗi tràn ngang đã sửa trong `AdminShell.tsx` và E2E qua 126/126; máy dev thật ra có `deploy/.env` (E2E vẫn chạy trên database tạm); workflow `test.yml` đã qua trên CI; trang liên hệ đã deploy production với khóa Turnstile thật và chủ site đã kiểm.

## Còn mở

- **E2E trượt**: `admin-u5-inbox.spec.ts` "narrow screen" tràn ngang 28px ở 360px. Đây là mã admin của u2, spec chưa từng chạy trước unit này; chưa sửa vì ngoài plan. Giả thuyết: huy hiệu chưa đọc trong nút menu của header `AdminShell.tsx`. `test.yml` sẽ đỏ ở E2E cho đến khi sửa.
- Ảnh chuẩn E2E được tạo trên máy dev (trong container), không phải trên runner CI.
- Các spec `admin-u4-*.spec.ts` không thuộc project Playwright nào (u2 đã ghi nhận).
- Chưa chạy: workflow `test.yml` trên CI (Trivy, smoke); chưa thử trang với khóa Turnstile thật.

## Lệch so với plan

- Sửa thêm hai tệp trong `scripts/` mà plan không nêu, để `verify.ps1` khớp với 7 trang Lighthouse.
- E2E và Lighthouse chạy trên PostgreSQL dùng một lần (container riêng, chỉ loopback) vì máy không có `deploy/.env`; container, stack và env file tạm đã được gỡ (volume của Compose không bị xóa).
