# Performance Design – u4-admin-shell

Đầu vào: `performance-requirements.md` (U4 NFR Requirements), `security-design.md` và `reliability-design.md` (cùng Unit), `apps/admin/index.html`, `deploy/admin/nginx.conf`, `deploy/lighthouse/run.mjs`, `scripts/check-bundle-size.ps1`.

## 1. Bundle (NFR3.20, NFR3.21)

Mã mới tự viết, không gói mới: `ThemeProvider`, `ToastProvider`, `Sidebar`, `Drawer`, `RecoveryAlerts`, `TurnstileWidget`, các hàm `browserStorage`. Giới hạn hiện có của `check-bundle-size.ps1` (admin ≤ 250 KB gzip) giữ nguyên; `verify.ps1` đo sau khi build. Nếu vượt, tách `Drawer` và `TurnstileWidget` bằng `React.lazy` trước khi bàn đổi ngưỡng. `api.js` của Cloudflare không nằm trong bundle: chèn lúc chạy chỉ khi `LoginPage` gắn widget (không nạp ở khung sau đăng nhập), và gỡ tham chiếu khi rời L1.

## 2. Chi phí `login` (NFR3.22)

`siteverify` thêm tối đa 5 giây ở trường hợp xấu nhất (hết hạn gọi) và thường dưới một giây (một chuyến tới Cloudflare). Bước này đứng trước băm mật khẩu nên request bị bot từ chối không tốn chi phí băm. Ngân sách thời gian băm và cổng khóa của U1 và U3 giữ nguyên.

## 3. Kiểm nền khi tab hiện lại (NFR3.23)

Một lời gọi `session` (một lần đọc phiên, có thể làm mới `LastSeenAt` khi quá 1 phút, như mọi lời gọi), tối đa một lần mỗi 30 giây, không bộ hẹn giờ khi tab đứng yên. Test Vitest khẳng định không có `setInterval` ở khung.

## 4. Chống nháy theme (NFR3.24)

`apps/admin/public/theme-init.js` (dưới 1 KB, cùng nguồn) nạp đồng bộ bằng `<script src="/theme-init.js"></script>` ở `<head>` của `index.html`, trước bundle module: đọc `localStorage['admin-theme']` (giá trị hợp lệ `light` hoặc `dark`), nếu không có thì `matchMedia('(prefers-color-scheme: dark)')`, rồi đặt lớp lên `document.documentElement`. Mọi thứ bọc `try/catch` để storage lỗi không chặn trang. nginx đã phục vụ nó với `no-cache` qua nhánh mặc định của `map` (không đổi nginx; `config.js` là `no-store`). E2E kiểm lớp có mặt trước khi React gắn.

## 5. Lighthouse cho L1 admin (NFR3.25)

`deploy/lighthouse/run.mjs`: `urlsFromEnv` đọc thêm danh sách (ví dụ `LIGHTHOUSE_ADMIN_URL`) và `runLighthouse` nhận cấu hình theo URL: danh sách nhóm chấm (mỗi URL có hai danh sách: nhóm đo và nhóm chặn; L1 admin đo cả bốn nhóm nhưng chỉ `accessibility` ≥ 95 chặn, trong khi `findShortfalls` hiện chặn mọi nhóm nên được đổi dùng danh sách chặn của URL, và test thêm ca L1 admin performance 0.80 qua nhưng accessibility 0.90 hỏng; hằng `categories` đang dùng trong `findShortfalls`, `medianReport` và `summary` nên cả ba hàm được tham số hóa theo URL) và `--blocked-url-patterns=*challenges.cloudflare.com*`. 5 trang web giữ cả bốn nhóm. Dịch vụ `lighthouse` trong Compose test cần tới được dịch vụ `admin` (hiện `network_mode: service:web`): dịch vụ `lighthouse` nằm trong `deploy/docker-compose.yml` (profile `lighthouse`, chạy `--no-deps`); theo [Q3] nó bỏ `network_mode: service:web` và vào cùng mạng Compose với `web` và `admin`, URL theo tên dịch vụ (`http://web:3000`, `http://admin:...`). Vì địa chỉ gốc đổi từ `localhost` sang `web`, phép đo đặt `SITE_URL=http://web:3000` để canonical và SEO của 5 trang web không tụt vì lệch host. `scripts/lib/compose-rules.ps1` (hiện chỉ cho `lighthouse` dùng `network_mode: service:web`) và test của nó cập nhật theo luật mới (luật mới: dịch vụ `lighthouse` không có `network_mode` và không có `ports`, vào mạng Compose chung; các test cũ khẳng định `network_mode: service:web` của `lighthouse` phải đổi theo); nếu 5 trang web đo tụt thì quay lại phương án dịch vụ đo thứ hai ([Q3-B]) và ghi lại. `scripts/tests/u1/lighthouse.test.mjs` thêm test cho cấu hình theo URL và cờ chặn.

## Assumptions & Open Questions

### Assumptions

- Mốc 250 KB gzip còn đủ chỗ cho mã mới; nếu `verify.ps1` báo vượt thì tách bằng `React.lazy`. [assumption]
- Chi tiết tên dịch vụ và địa chỉ của `lighthouse` trong Compose test chốt ở Code Generation sau khi đọc `deploy/docker-compose.yml` (dịch vụ `lighthouse` ở khoảng dòng 254, hiện `network_mode: service:web` và URL `http://localhost:3000`; ghi lại cổng của dịch vụ `admin`); hướng đã chọn là cùng mạng Compose ([Q3]). [assumption]

### Open questions

None.

## Sources

- `construction/u4-admin-shell/nfr-requirements/performance-requirements.md`
- `apps/admin/index.html`, `deploy/lighthouse/run.mjs`, `scripts/check-bundle-size.ps1`, `scripts/lib/bundle-size.mjs`
