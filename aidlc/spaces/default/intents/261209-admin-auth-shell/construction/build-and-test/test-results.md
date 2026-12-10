# Kết quả build và test – admin-auth-shell (U1–U4)

Nguồn: `code-generation-plan.md`, `unit-test-instructions.md` và `code-summary.md` của U1–U4. Bằng chứng chính thức là lượt chạy workflow `test.yml` trên GitHub Actions, run 48602174085, commit `760dd4e` (nhánh `unit/u4-admin-shell`), kết luận `success`. Lượt chạy cục bộ của `verify.ps1` trong phiên này bị dừng giữa chừng nên không dùng làm bằng chứng (xem Ghi chú).

## Trạng thái build

| Bước | Lệnh | Kết quả |
|---|---|---|
| Toàn bộ cổng chất lượng | `pwsh -File scripts/verify.ps1` (job `verify` của run 48602174085) | exit 0, dòng cuối `verify passed` |
| Build backend `-warnaserror` | trong `verify.ps1`, bước `build` | thành công |
| Ảnh Docker (api, web, admin, tools, migrator) | job `images (*)` | 5/5 thành công |
| Trivy | job `scan (*)` | 5/5 thành công |

## Kết quả test

| Bộ test | Lệnh / nơi chạy | Tổng | Qua | Lỗi | Bỏ qua |
|---|---|---|---|---|---|
| xUnit đơn vị | `dotnet test tests/Portfolio.UnitTests` (trong `verify.ps1`) | 417 | 417 | 0 | 0 |
| xUnit tích hợp (Testcontainers) | `dotnet test tests/Portfolio.IntegrationTests` (trong `verify.ps1`) | 321 | 321 | 0 | 0 |
| Vitest admin | `pnpm -r run test:coverage` | 201 (19 tệp) | 201 | 0 | 0 |
| Vitest web | như trên | 433 (24 tệp) | 433 | 0 | 0 |
| Vitest design-tokens | như trên | 58 (1 tệp) | 58 | 0 | 0 |
| Test script PowerShell | các tệp `scripts/tests/*.tests.ps1` | 48 + 43 + 12 + 44 (bốn nhóm đầu của `verify.ps1` trong log CI; 0 lỗi mỗi nhóm; có thể còn nhóm sau không được đếm ở đây) | tất cả | 0 | không đếm |
| Node test | `scripts/tests/u1/*.test.mjs` | tất cả | tất cả | 0 | 0 |
| E2E Playwright + axe | `pwsh -File scripts/e2e.ps1` (job `stack`, bước "End to end tests and axe") | 115 | 115 | 0 | 0 |
| Lighthouse | `pwsh -File scripts/lighthouse.ps1` (bước "Lighthouse") | 5 trang | 5 | 0 | 0 |
| Smoke | bước "Smoke test and p95 of the health endpoint" | — | `Smoke test passed` | 0 | — |

E2E chạy trên Chromium do Playwright điều khiển, là trình duyệt thật (không phải Node hay DOM giả), trên ảnh Docker sẽ deploy. Các số `48/43/12/44` của test script lấy đúng từ các dòng `Script tests: N run, 0 failed.` trong log, theo thứ tự chúng xuất hiện (mình không gán tên từng nhóm).

## Độ phủ

| Phạm vi | Sàn | Thực tế |
|---|---|---|
| Backend (toàn bộ) | 80% | 94,36% (5150/5458) |
| Backend, module đăng nhập admin | 90% | 94,91% (1957/2062) |
| Web (UI) | 80% | 98,21% (770/784) |
| Admin (UI) | 80% | 96,91% (753/777) |

Nguồn: bước `coverage floor` của `verify.ps1`, chạy trên toàn bộ test suite của dự án (không phải lệnh theo Unit).

## Giới hạn dung lượng bundle

| Phạm vi | Trần | Thực tế |
|---|---|---|
| Admin (mọi chunk, gzip) | 250 KB | 111,4 KB |
| Trang web (8 trang) | 150 KB | trang lớn nhất 139,3 KB (`/[locale]/cv`) |

## Lighthouse (5 trang web công khai, trung vị 5 lần, sàn 95 mỗi hạng mục)

| Trang | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| `/` | 99 | 96 | 100 | 100 |
| `/vi` | 99 | 96 | 100 | 100 |
| `/projects` | 99 | 95 | 100 | 100 |
| `/projects/sample-full` | 99 | 98 | 100 | 100 |
| `/cv` | 99 | 96 | 100 | 100 |

Trang đăng nhập admin **không được đo** theo quyết định của chủ dự án trong chat (phép đo admin để sau khi hoàn thành admin page), nên `U4:NFR3.25` ở trạng thái `Unverified`.

## Smoke và sức khỏe

`/health` p95 1,7 ms (trần 100 ms); `/health/ready` p95 16,1 ms (trần 300 ms); `Smoke test passed`.

## Sự cố trong stage và cách xử lý (in-stage fix)

| # | Hiện tượng | Nguyên nhân | Cách sửa | Kết quả |
|---|---|---|---|---|
| 1 | E2E: 3 test lỗi axe `aria-prohibited-attr: div[aria-label="Verify you are not a robot"]` (`skeleton.spec.ts` sáng/tối, `admin-u1-password-login.spec.ts`), 15 test không chạy | `div` không có vai trò mà mang `aria-label` | `role="group"` ở khung chứa widget (`TurnstileWidget.tsx`), thêm test Vitest giữ thuộc tính | E2E 115/115 |
| 2 | Lighthouse: `best-practices` 78 trên cả 5 trang web | Đo qua `http://web:3000` (HTTP thường) thay vì `localhost`; U4 đổi cách đo để thêm trang admin | Khôi phục `network_mode: service:web` và URL `localhost`; bỏ phần đo admin (quyết định của chủ dự án); sửa lại luật Compose và test tương ứng | `best-practices` 100 trên cả 5 trang |
| 3 | `verify FAILED at step 'format'` | Tệp `TurnstileWidget.tsx` chưa đúng Prettier sau khi sửa | `prettier --write` | `verify passed` trên CI |

Không ngưỡng nào bị hạ. Không có loop-back về Code Generation.

## Ghi chú và hạn chế

- Lượt `verify.ps1` cục bộ lần đầu dừng ở bước `format` (nguyên nhân #3), lượt thứ hai bị dừng giữa chừng theo yêu cầu của chủ dự án. Bằng chứng cuối cùng là lượt `verify` trên CI sau khi sửa.
- Bằng chứng ở mức bộ test: bộ test xanh và bảng mục tiêu dẫn tới bộ test được nêu trong cột "Check" của từng nguồn; từng mục tiêu không được dò xuống tên test riêng lẻ trong stage này (xem `build-and-test-summary.md`, mục Known limitations).
- Các test cần file mode 600 (preflight `release.sh`) chỉ chạy được trên Linux; chúng chạy trong job CI.

## Thất bại được chấp nhận

Chủ dự án chọn "Accept failure" khi được hỏi (không loop-back):

- `U4:NFR3.25` (Lighthouse Accessibility ≥ 95 cho trang đăng nhập admin): `Unverified`, hoãn theo quyết định của chủ dự án đến sau khi hoàn thành admin page; chưa có stage sau nào trong kế hoạch sở hữu mục tiêu này.
- `cross-unit-traceability.md`: 9 ID chưa phủ (`AC5.1.2`, `AC5.1.3`, `AC5.1.4`, `AC5.2.1`, `AC5.2.2`, `FR5.2`, `FR8.1`, `FR8.3`, `FR6.5`). Tám ID đầu là AC/FR mà U1 giao cho U4: mã có (xem bảng trong tệp truy vết) nhưng `traceability.json` của U4 không liệt kê; `FR6.5` không Unit nào nhận.

## Loop-Back Log

Không có loop-back nào.
