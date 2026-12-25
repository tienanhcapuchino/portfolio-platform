# Public site v7 – dựng giống hệt prototype, phiên chạy đêm (cỡ L, 24/12/2026)

Nhánh: `feat/u15-public-site-v2` · Unit: U15 · Trạng thái: build (phiên đêm, Claude tự kiểm chứng)

Việc này tiếp `docs/work/261222-u15-public-site-v2.md` (mục "v7"). Chủ dự án giao một phiên đêm: Claude làm một mình, không hỏi, không chờ duyệt, tự chạy kiểm chứng và tự ghi kết quả. Nhật ký từng màn nằm ở `docs/work/overnight-progress.md`.

## Mục tiêu
Mọi màn công khai giống hệt `docs/public-site-redesign/v2/prototype.html`, đo bằng `scripts/design-parity.ps1` (ngưỡng ở CHANGES-v7 §1.1), cộng bảng lệnh Ctrl K / ⌘K khớp `#pal` và `#b-cmd`. Ngoài phạm vi: admin (chỉ sửa soạn kịch bản mô phỏng), deploy, VPS.

## Quyết định tự chọn
Thứ tự tin cậy theo CHANGES-v7 §0: prototype tính bằng Chrome > `tests/e2e/parity/__spec__/*.md` + `__prototype__/*.png` > design-tokens/mock > CHANGES-v7 > lịch sử.

- **Một tờ CSS sinh từ prototype cho mọi trang** (`apps/web/src/app/site-v7.css`, sinh bằng `scripts/build-proto-css.mjs site`). Lý do: prototype là một tờ CSS dùng chung, các trang chia sẻ cascade; chép từng trang làm lệch thứ tự cascade. Khung (header, crumbs, tab bar, palette, footer) vẫn do `frame.css` và `palette.css` viết cho markup của app. Sinh lại phải chạy `prettier --write` để diff chỉ gồm phần đổi thật.
- **Ngoại lệ đã duyệt từ trước**: không có ô "Theme colour" ở footer (footer ngắn hơn 1–60px, spec parity xử lý ở mọi khổ).
- **Ảnh**: kho ảnh (RustFS) không có ở máy dev nên bản local vẽ hình theo loại (`data-kind`) khi dự án chưa có ảnh bìa. Cả hai phía đo ở trạng thái "ảnh không tải được" (spec chặn `/api/public/media/` ở phía prototype; prototype tự vẽ hình theo loại khi ảnh lỗi). Hệ quả: bố cục khi có ảnh thật chỉ được bảo đảm qua CSS dùng chung, chưa đo trực tiếp. Đêm nay không gọi site thật `tienanh2709.id.vn` (luật phiên đêm), nên không tải ba ảnh.
- **Thứ tự dự án**: API trả danh sách theo ngày xuất bản giảm dần, nên seeder đặt ngày theo thứ tự mảng `P` của prototype (`factory`, `nvr`, `pc-quality`, `portfolio`, `smart-cabinet`, `nhg`, `curricula`). Nút Trước/Tiếp của trang dự án dùng thứ tự này như prototype.
- **Phiên bản kịch bản mô phỏng**: giữ `FlowScenario.version = 1` (miền chưa phát hành, hình dạng mới); `contracts/flow/renderers.json` là bản 2 của danh sách renderer.
- **Mô phỏng**: chuyển mã vẽ và nhịp của prototype gần như nguyên văn vào `packages/flow-sim/src/proto-stage.ts` (JS có `eslint-disable` và `@ts-nocheck`, ghi rõ lý do ở đầu file), vì trang được đo từng điểm ảnh theo từng bước. Kịch bản đến từ API (`scenario.ts` đọc và kiểm giới hạn). Chữ của kịch bản chỉ được ghi bằng `textContent`; markup chỉ do file này dựng, không nhận chuỗi từ API.
- **Phần "Cách tôi làm việc" của portfolio-platform** không có trong hợp đồng; giữ hợp đồng, viết vào phần thân Markdown của dự án (`## How I work` / `## Cách tôi làm việc`, mỗi `###` là một khối, dòng đầu `~~trước~~ **giờ**`). Trang dự án đọc thân Markdown thành các phần theo tiêu đề `##` (Bài toán, Cách tôi làm việc, Quyết định chính, Phần tôi làm, Kết quả; tiêu đề khác thành phần riêng).
- **Dấu thời gian của log mô phỏng** so sánh bỏ phần mili giây trong spec parity (phụ thuộc thời gian khởi động trang, không phụ thuộc code).
- **Test cũ** import các file đã xóa (ProjectCard, TagFilter, FlowPlayer…) sẽ xóa hoặc viết lại khi chạy vitest.

## Review (bắt buộc: migration, đổi hợp đồng)
Xem mục review của file `261222-u15-public-site-v2.md`; lượt review của phiên đêm ghi ở `overnight-progress.md` và trong PR.

## Cần bạn chạy
Phiên đêm tự chạy mọi kiểm chứng; kết quả ghi ở PR. Sáng dậy chỉ cần đọc PR (mục "Chưa xong / cần anh xem").

## Kết quả
Điền ở cuối phiên (xem PR).

## Kết quả (phiên đêm, 24/12/2026)
- Parity chạy lại trong phiên (`design-parity.ps1 -SkipPrototype`): 7 trang dự án 177 passed / 0 failed (18 skipped: không có ảnh prototype tương ứng), home + projects + privacy + contact + cv + notfound 154 passed / 0 failed, bảng lệnh 8 passed / 0 failed.
- e2e `web-u15-command-palette.spec.ts`: 36 passed (12 ca × 3 lượt) trên dev server cục bộ.
- Reviewer (lượt 1) "Phải sửa": (1) XSS ở `note`, `hold.label`, tiêu đề bước cabinet-stepper trong `proto-stage.ts`: đã bọc `esc()`, test `simulation.test.tsx`; (2) admin vỡ build vì flow-sim đổi export: đã viết lại `flowDraft.ts`, `ProjectFlowEditor.tsx` (chỉ sửa chữ + JSON nâng cao), tsc admin sạch, 7 test mới; (3) không còn xem trước trong admin (CSS của site không nạp ở admin) — xem mô phỏng ở trang dự án sau khi lưu; (4) nút Demo của dự án không còn trong prototype nên không vẽ.
- Nên sửa còn lại: cleanup timer của `Simulation`, `aria-current` của mục lục, key trùng trong `CaseSection` (ghi vào "Chưa xong").

### Review hạ tầng (CLAUDE.md: Dockerfile)
- `deploy/api.Dockerfile` và `deploy/migrator.Dockerfile` thêm một dòng `COPY contracts/flow/renderers.json …`: `Portfolio.Domain` nhúng file này (EmbeddedResource) nên thiếu nó thì `dotnet publish` trong image lỗi CS1566 (thấy ở `scripts/e2e.ps1` lượt 1). Chỉ thêm COPY một file hợp đồng không bí mật, không đổi cổng, quyền hay mạng. Tự rà bởi Claude trong phiên đêm; chưa chạy `/review` của reviewer riêng cho riêng dòng này (reviewer đã rà diff chính lượt 1).
### Review migration và 2 Dockerfile (24/12, agent reviewer, chỉ đọc code, không chạy test)

Phạm vi: `20261222142258_AddPublicSiteV2.cs` (kèm snapshot, cấu hình EF), `deploy/api.Dockerfile`, `deploy/migrator.Dockerfile`, so với `origin/main`.

**Quyết định của chủ dự án (24/12):** giữ migration **một bước**, không tách expand/contract. Deploy lần này dừng site; quay lại bằng khôi phục backup. Các bước ở [runbook](../runbooks/deploy-public-site-v2.md).

**Phải sửa trong migration và Dockerfile: trống.** `Up` đúng thứ tự (bỏ CHECK, thêm cột, đổi mã, thêm CHECK), tên ràng buộc trùng migration cũ, chạy trong giao dịch; snapshot khớp cấu hình; `Down` đúng thứ tự nhưng xóa mọi nội dung mới. Hai Dockerfile cần đúng một file `contracts/flow/renderers.json` (nhúng vào `Portfolio.Domain`), không bí mật, không port.

**Phải ghi trong runbook (đã ghi):**
1. `seed-design-mock` từ chối production và file seed không có trong image: chỉ mở cho một lệnh `docker exec`, chép file qua stdin.
2. Thiếu `--images` thì seeder ghi dòng ảnh không có file: bắt buộc truyền, kiểm log `3 images stored`.
3. Ba ảnh của mock nằm trên chính site đang chạy: tải trước khi dừng site.
4. Xóa `site_pages` là mất trang Privacy, seeder không tạo lại: giữ bảng này.
5. `deploy.yml` không dừng site; `migrate` đỏ thì không có gì tự bật lại.
6. Bước tự `restore` bật image cũ trên schema mới: trang đọc được nhưng **lưu Branding trả 500**; phải khôi phục database ngay.

**Nên sửa, chưa làm, chờ chủ dự án:**
- `.github/workflows/ci.yml`: bộ lọc đường dẫn thiếu `contracts/`, PR chỉ sửa `contracts/flow/renderers.json` sẽ bỏ qua mọi job (có từ trước).
- `PublicSiteV2MigrationTests.cs`: ca đếm cột nullable thiếu `projects.showcase` và `profile.showcase` (15, đúng ra 17). Sửa test nên cần đồng ý.
- Log của `seed-design-mock` nói "images are left out" trong khi vẫn ghi dòng `media`.

### Kết quả theo review PR #48 (đêm 24 sang 25/12)

- **Parity đo lại từ đầu, ngưỡng như kit gốc, không còn ngoại lệ footer.** Ô "Theme colour" (nút thử của prototype) được ẩn ở phía prototype trước khi đo, nên ảnh cả trang và ảnh footer được so ở mọi trang. Thêm 20 ca thanh tab điện thoại; ảnh nào không so được thì liệt kê ở cuối summary.
- Lượt đủ bộ 386 ca: 353 đạt, 23 đỏ, 10 bỏ qua (dự án không có công tắc lỗi); 23 ca đỏ đạt hết sau khi sửa. Rồi đo lại các trang có ảnh với **3 ảnh thật**: 168 đạt, 0 đỏ.
- Số ca của trang dự án: 7 × 24 + 8 bộ màu + 28 mô phỏng = 204, đủ. Con số 195 của phiên đêm trước không dựng lại được.
- **Lỗi thật tìm thấy:** nút "Chạy hết" của mọi mô phỏng không chạy trên site, và trên điện thoại dải chữ che phần trên của hình (code tìm header theo tên trong prototype). Đã sửa, có test.
- `quick.ps1` xanh; e2e đủ bộ 150 đạt, 0 đỏ; `verify.ps1` 13/13 bước xanh (chủ dự án cho Claude chạy trong đêm này).
- **Lighthouse: tắt tạm trong `test.yml` (chủ dự án, 25/12)** để deploy bản demo trước. Lý do điểm dao động: container đo có `cpus: 2` nên bị Docker tạm dừng 8 đến 14 lần mỗi lượt; `/vi/contact` được 83 đến 96, với 4 CPU được 98 đến 99. Việc còn lại: quyết giới hạn CPU, đo đủ 16 trang, bật lại bước này. `/review` 25/12: không có lỗi phải sửa; cổng verify, e2e, axe, Trivy, smoke còn nguyên.

### Lượt rà thứ hai so với prototype (25/12, chủ dự án duyệt đủ 8 mục)
- **Nền tối:** `build-proto-css.mjs` đổi `:root.night` thành `html.dark` nên luật tối yếu hơn prototype. Giờ giữ nguyên `:root`; test so từng luật tối với prototype.
- **Khác prototype có chủ ý:** viền focus dùng `--acc` thay cho `--signal`, vì `--signal` không đủ 3:1 trên nền sáng. Parity không đo màu focus.
- **Chuyển trang không tải lại:** `SiteLink` là thẻ `a` có dấu, `SiteNavigation` (trong `template.tsx`) nghe click và gọi router. Không dùng `next/link` vì nó thêm khoảng 6 KB mỗi trang, vượt trần 150 KB. Bảng lệnh Ctrl K vẫn tải lại trang như cũ.
- **Trang 404:** tab đúng tên và không nháy sáng ở nền tối. Next vẽ trang này bằng trình duyệt nên script đầu trang không chạy.
- **`robots.txt`** trước đây đóng cứng `localhost` lúc build image; giờ tạo theo từng yêu cầu.
- **Cache:** khi đồng hồ trong máy ảo lệch, người xem đầu tiên sau khi admin lưu còn thấy bản cũ. Giờ mỗi thay đổi có khóa cache mới (`content-version.ts`).
- **Từ điển hai ngôn ngữ** không còn nằm trong script của mọi trang (trang chủ 149,5 KB xuống 143,9 KB).

### Chưa xong / cần anh xem
- Chưa chạy được `verify.ps1` trọn: bước `build` và `api contract` bị khóa file bởi API của anh (PID 29640, không tắt). Đã chạy riêng: compose-rules ok, secret-scan ok, lint, format:check, typecheck, `next build`, vitest web 577/577, admin 476/476, dotnet UnitTests 935/935.
- Nên sửa còn lại từ reviewer: cleanup timer của `Simulation` khi unmount, `aria-current` cho mục lục, key trùng trong `CaseSection`, `privacy.updated` không còn hiển thị (theo prototype).
