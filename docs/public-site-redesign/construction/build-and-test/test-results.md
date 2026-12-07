# Test Results – public-site-redesign

Môi trường chạy: container Linux, Node 22, không có `pwsh`, `dotnet`, Docker, Lighthouse. Trình duyệt thật: Chromium 1243 do Playwright điều khiển, chạy trên bản `next start` (production build) với API giả (mock) lập trình sẵn dữ liệu EN/VI. Vitest chạy trong jsdom (bằng chứng tích hợp, không phải bằng chứng trình duyệt).

## Build

| Lệnh | Kết quả |
|---|---|
| `pnpm --filter web build` (có mock API) | Thành công, thoát 0 |

## Unit và coverage (jsdom)

| Lệnh | Kết quả |
|---|---|
| Vitest theo Unit U1 | 9 file, 230 ca, pass |
| Vitest theo Unit U2 | 6 file, 109 ca, pass |
| Vitest theo Unit U3 | 7 file, 112 ca, pass |
| `pnpm --filter web test:coverage` (toàn bộ web) | 24 file, 433 ca, pass, 0 fail, 0 skip; lines 98.21%, statements 97.17%, branches 95.03%, functions 91.58%; ngưỡng `lines: 80` giữ nguyên |
| `pnpm --filter web lint` | sạch |
| `pnpm --filter web exec tsc -p tsconfig.json --noEmit` | sạch |
| `tsc --noEmit` và eslint của `tests/e2e` | sạch |
| `git diff --exit-code -- packages/design-tokens apps/admin` | thoát 0 |

## E2E (Chromium thật, Playwright, `--update-snapshots=none`)

Chạy các spec `skeleton`, `u3-public-site`, `u3-pages-and-states`, `u2-home-and-cards`, `u1-theme-dock-hero`: **68 pass, 28 fail, 2 không chạy**.

| Nhóm lỗi | Số | Nguyên nhân | Hồi quy? |
|---|---|---|---|
| Ảnh chụp so sánh U1/U2/U3 | 24 | Chưa có ảnh tham chiếu; phải tạo bằng `--update-snapshots` trên image e2e | Không |
| Placeholder admin | 2 | Không có app admin chạy ở máy này | Không |
| `works the other way round` (`u3-public-site.spec.ts:71`) | 1 | Chưa điều tra; nghi dữ liệu giả không khớp seed thật | Chưa xác định |
| `downloads the PDF` (CV) | 1 | Cần API thật sinh PDF | Không |

Đã qua trong Chromium thật: axe (sáng/tối), không tràn ngang ở các độ rộng quét, chip lọc, liên kết quay lại EN/VI, chuỗi dài 80 ký tự ở 360 px, chế độ `reducedMotion`, trang khi tắt JavaScript, theo dõi vi phạm CSP (`watchPolicyViolations`).

## Thay đổi test hiện có

`tests/e2e/specs/skeleton.spec.ts`: bỏ so sánh màu nền body với token dùng chung (`#faf9f5` sáng, `#181715` tối) và so với màu của theme web (`--pf-background`: `#fafafa` sáng, `#0a0a0a` tối). Lý do: U1 chủ đích đổi sang bảng màu trung tính riêng của site công khai, còn token dùng chung vẫn giữ màu admin. Trước thay đổi, test này lỗi ở cả hai chế độ màu. Đã nêu để chủ dự án duyệt.

## Chưa chạy được ở đây

`pwsh -File scripts/verify.ps1`, `dotnet test`, `docker compose` / `docker-compose.e2e.yml`, Lighthouse EN/VI, ảnh chụp so sánh với ảnh tham chiếu, tải PDF CV, test admin, `ci.yml`, `test.yml`.

Không có loop-back nào xảy ra.
