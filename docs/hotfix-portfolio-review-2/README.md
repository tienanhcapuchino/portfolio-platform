# Hotfix 2: sửa theo re-review sau PR #44 (19/12/2026)

Đợt sửa thứ hai, làm trên nhánh `hotfix/portfolio-review-2` (từ `main` @ e8a524b, sau khi PR #44 đã merge và deploy). Cách làm giống đợt 1: **một nhánh, một PR, một lần merge, một lần deploy**; **không đi theo quy trình AI-DLC** (AI sửa trực tiếp từng bước, chủ dự án review và test, rồi cập nhật tài liệu). Tài liệu này là bản ghi của đợt sửa; đợt 1 nằm ở [../hotfix-portfolio-review/README.md](../hotfix-portfolio-review/README.md).

Nguồn: `portfolio-review-consolidated (1).md`, mục 9 (re-review) và mục 10 (danh sách triển khai). Nhật ký thay đổi theo dòng: [CHANGELOG.md](../../CHANGELOG.md).

## Đối chiếu review với `main` hiện tại

Mình đã đọc lại code cho từng mục. Kết quả:

| Mục review | Kiểm chứng | Kết luận |
| --- | --- | --- |
| 10.1 Waiver nginx | `stable-alpine` vẫn trỏ tới digest `f5116ed4…` đang pin (nginx 1.30.6); tag `1.30.7-alpine` chưa có. `mainline-alpine` (digest `b5047b9b…`, nginx 1.31.7) đã quét Trivy (CRITICAL, bỏ lỗi chưa có bản sửa): không còn 4 lỗi nginx, chỉ còn brotli mà `apk upgrade brotli-libs` trong Dockerfile đã sửa; `nginx -t` với `deploy/admin/nginx.conf` thành công | **Chuyển sang `mainline-alpine`, xóa 4 dòng waiver** (chủ dự án chốt 20/12/2026) |
| 10.2 Strip lấy hết figure của dự án đầu | `stripMetrics` trong `apps/web/src/lib/content/localized.ts` lặp hết figure từng dự án rồi `slice(0, 4)` | Đúng, cần sửa |
| 10.3 Giá trị dài gãy dòng | `.metrics-strip` cột `minmax(9rem, 1fr)`, `dd` cỡ chữ lớn, `overflow-wrap: anywhere` | Đúng, cần sửa |
| 10.4 Không có Open Graph/Twitter | `buildMetadata` (`apps/web/src/lib/seo.ts`) không đặt `openGraph`/`twitter`; không chỗ nào khác đặt | Đúng, cần sửa |
| 10.5 `@keyframes@keyframes` | `globals.css` dòng 53 đúng như review; trình duyệt bỏ at-rule sai nên `.reveal` chưa từng có animation trên production. Test `atRule(…)` khớp theo chuỗi con nên không bắt được | **Không sửa cú pháp để bật hiệu ứng** (khối dưới màn hình sẽ mờ 40%: rủi ro axe `color-contrast` và ảnh chuẩn). **Xóa CSS chết** và cập nhật test (chủ dự án chốt 20/12/2026) |
| 10.6 Mục lục trang dự án | Mảng `SECTIONS` cố định `context → scale → architecture → tradeoffs → results`; mục lục không đọc heading của Body | Đúng, cần sửa |
| 10.7 `CreateDraft` không chuẩn hóa link | `RepositoryUrl = edit.RepositoryUrl` trong khi `Edit` qua `CheckFacts` rồi `ApplyFacts` | Đúng, cần sửa |
| 10.8 Báo lỗi lưu dự án | `UpdateAsync`: `factIssues.Count > 0 ? factIssues : project.Edit(edit)` | Đúng, cần sửa. `Edit` không đổi gì khi có lỗi, nên gộp lỗi là an toàn |
| 10.9 Tiêu đề trong danh sách admin | `AdminContentMapper.Title` = `title.Vi ?? title.En ?? slug` (luôn ưu tiên tiếng Việt) | Đúng, sửa nhỏ |
| 10.10 Avatar alt rỗng | `Image(profile.AvatarMediaId, null, null)` | Đúng, sửa nhỏ |
| 10.11 Dock che nút Send | Dock cố định; trang đã có padding dưới 7rem, nên người dùng vẫn cuộn được | **Không sửa lần này** (xem Quyết định 3) |
| 10.12 `deploy/README.md` | Cần đọc kỹ khi làm (bước 6) | Sửa tài liệu |
| 10.13, 10.14 | Backup/uptime/OpenTelemetry; tag và release | Ngoài đợt này (không phải code ứng dụng) |
| 10.15 Menu "⋮" của Media bị cắt | `MediaCard.tsx`: `<li class="… overflow-hidden …">` chứa menu `absolute top-1/2` cao 5 mục × 44 px, dài hơn thẻ | Đúng, cần sửa |
| 10.16 Ẩn thời gian cho Experience | `StartMonth` bắt buộc, `HomeSections.tsx:276`, `cv/page.tsx:46`, `QuestPdfCvRenderer.cs:209` luôn in ngày | Việc mới, cần migration |

## Quyết định cần chủ dự án chốt trước khi làm

1. **Nginx (10.1): đã chốt chuyển sang `mainline-alpine`.** Đổi digest trong `deploy/admin.Dockerfile` sang `b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e`, xóa 4 dòng `.trivyignore`, sửa chú thích đầu file. Chấp nhận: mainline đổi nhanh hơn `stable`, nên mỗi lần Dependabot đề xuất bản mới (kể cả minor) phải để CI chạy; khi `stable` lên 1.30.7 có thể quay lại. Rollback: deploy lại SHA trước.
2. **Ảnh Open Graph (10.4).** Chưa có ảnh 1200×630 mặc định. Đề xuất: trang dự án dùng cover (`summary_large_image`); các trang còn lại dùng ảnh đại diện từ Profile (`summary`, vì ảnh vuông). Không tạo ảnh mới trong repo.
3. **Dock (10.11).** Đề xuất để lại: dock là phần tử cố định, trang đã có chỗ cuộn. Làm top bar desktop sẽ đổi mọi ảnh chuẩn và nên là một đợt riêng cùng việc "bố cục desktop".
4. **Ảnh đại diện (10.10).** Đề xuất: dùng tên trong Profile làm `alt` mặc định (không thêm ô nhập alt riêng).

## Kế hoạch (thứ tự làm)

| Bước | Nội dung | Phạm vi |
| --- | --- | --- |
| 1 | Nginx: base image admin sang `mainline-alpine` (pin digest), xóa 4 dòng waiver và sửa chú thích trong `.trivyignore`; chạy lại `nginx -t` với config admin | `deploy/admin.Dockerfile`, `.trivyignore`, `CHANGELOG.md` |
| 2 | Web (nhỏ, một chỗ): xóa CSS reveal chết (`@keyframes@keyframes reveal-blur-fade` và khối `@supports (animation-timeline: view())`), giữ class `.reveal` làm móc cho `@media print` và `prefers-reduced-motion`, cập nhật `u1/css.test.ts` và `u2/css.test.ts`; strip mỗi dự án nổi bật 1 figure đầu (vòng 1), rồi figure thứ hai (vòng 2) tối đa 4 ô; giá trị dài không gãy dòng và khoảng ngày dùng "–"; mục lục trang dự án sinh từ heading h2 của Body rồi tới phần Running system; Open Graph và Twitter trong `buildMetadata` | `globals.css`, `localized.ts`, `HomeSections.tsx`, `projects/[slug]/page.tsx`, `seo.ts`, các `generateMetadata`, test Vitest |
| 3 | Backend nhỏ: `CreateDraft` chuẩn hóa link; `UpdateAsync` trả cả lỗi facts và lỗi slug/tiêu đề; avatar có `alt` mặc định | `Project.cs`, `ProjectAdminService.cs`, `PublicContentMapper.cs`, test xUnit |
| 4 | Experience `HideDates`: domain + cột `hide_dates` (mặc định `false`, migration tương thích ngược) + API + admin (ô tích trong `ExperienceDialog`, nhãn "ẩn trên site" trong danh sách) + web (trang chủ và `/cv`, ẩn hẳn dòng ngày) + CV PDF + `CvContentFingerprint` + sinh lại OpenAPI/client | Domain, Application, Infrastructure, Api, admin, web, test |
| 5 | Admin: menu Media không bị cắt (bỏ `overflow-hidden` khỏi thẻ, bo góc ở ảnh; menu tự lật khi gần cuối màn hình), nút Xóa thấy ngay trên ảnh "Not used", ảnh đang dùng mở hộp liệt kê nơi dùng; ẩn "Set as project cover" khi không có ngữ cảnh dự án; danh sách Projects theo ngôn ngữ admin | `apps/admin/src/features/media/*`, `ProjectListPage.tsx`, test Vitest và Playwright |
| 6 | Tài liệu: `deploy/README.md` rút phần "trên VPS" (lưu ngoài repo), giữ phần chạy cục bộ; sửa câu trong README về "AI không commit" cho khớp với trailer `Co-Authored-By`; `CHANGELOG.md`; tài liệu này | `deploy/README.md`, `README.md`, `README.vi.md`, `CHANGELOG.md` |

Mỗi bước kết thúc bằng test nhắm đúng phạm vi (Vitest, xUnit, `dotnet build -warnaserror`, `dotnet format`, ESLint, Prettier, typecheck). Mình không chạy `verify.ps1`: bạn chạy.

## Kết quả (20/12/2026)

| Bước | Kết quả |
| --- | --- |
| 1 | Admin dùng `nginx-unprivileged:mainline-alpine` (digest `b5047b9b…`, nginx 1.31.7); `.trivyignore` không còn mục nào |
| 2 | Xóa CSS reveal chết kèm test chặn at-rule viết sai; strip lấy figure đầu của từng dự án nổi bật trước; khoảng ngày viết bằng gạch dài và giá trị dài nằm một dòng; mục lục trang dự án sinh từ heading của Body; Open Graph và Twitter card (cover cho trang dự án, avatar cho các trang khác) |
| 3 | `CreateDraft` chuẩn hóa link rỗng; lưu dự án báo đủ lỗi (`Project.Validate`); avatar có alt là tên |
| 4 | Experience `HideDates`: cột `hide_dates` (migration tương thích ngược), API, admin, trang chủ, `/cv`, CV PDF, fingerprint (chỉ đổi cho mục bị ẩn) |
| 5 | Media: menu không bị cắt và tự lật lên trên, nút Xóa trên thẻ, ảnh đang dùng liệt kê nơi dùng, "Remove from project cover" chỉ khi có dự án dùng; danh sách Projects theo ngôn ngữ admin (`titleVi`, `titleEn`) |
| 6 | `deploy/README.md` chỉ còn phần chạy cục bộ và cấu hình repo (bản đầy đủ lưu ngoài repo, trong thư mục runbook riêng của chủ dự án); README nói rõ AI chỉ commit khi chủ dự án yêu cầu và commit có `Co-Authored-By` |

Khác với kế hoạch: bỏ ý định sửa cú pháp `@keyframes` (xóa hẳn), nginx chuyển sang mainline thay vì gia hạn waiver, và chưa thêm spec Playwright cho Media (chỉ có test Vitest).

Chưa làm (ngoài đợt này): dock che nút Send (10.11), backup, uptime và OpenTelemetry (10.13), tag và release đầu tiên (10.14), rule 172.16.0.0/12 trên server, đưa runbook riêng vào nơi lưu riêng chính thức.

## Trước khi merge

1. `pwsh -File scripts/verify.ps1` phải xanh (chủ dự án chạy).
2. Mở PR vào `main`: `ci-gate` xanh.
3. **Ảnh chuẩn Playwright sẽ lệch** (strip trang chủ, mục lục trang dự án): chạy workflow `test` với `update_snapshots` bật, tải artifact `e2e-baselines`, chép vào `tests/e2e/specs/`, commit, rồi chạy `test` thường.
4. Image admin đổi base nên Trivy trong `test.yml` là lần quét đầu của nó: phải xanh mà không cần waiver.

## Rủi ro đã thấy trước

- **`@keyframes` (đã chọn xóa, không bật):** hiệu ứng reveal chưa từng chạy trên production nên xóa CSS chết không đổi hành vi, không đổi ảnh chuẩn và không đụng axe. Nếu sau này muốn fade thật: làm đợt riêng với `from` ≥ 0.85 và kiểm axe trên CI.
- **Nginx mainline:** image mới chưa từng chạy trên VPS, nhưng admin chỉ phục vụ file tĩnh sau Cloudflare Access; mỗi bản mainline sau này có thể đổi hành vi, nên xem kết quả CI trước khi merge PR của Dependabot.
- **Ảnh chuẩn Playwright sẽ đổi lần nữa** (strip trang chủ, mục lục trang dự án, có thể cả khối bị mờ ở trên). Quy trình như đợt 1: workflow `test` với `update_snapshots`, tải artifact, chép vào `tests/e2e/specs/`, commit, chạy `test` thường.
- **Migration `hide_dates`** phải thêm cột có giá trị mặc định (`false`, `NOT NULL DEFAULT false`) để image SHA trước, vốn không biết cột này, vẫn chạy khi rollback.
- **CV PDF** lưu theo dấu vân tay nội dung: `HideDates` phải nằm trong `CvContentFingerprint`, nếu không PDF cũ vẫn hiện ngày sau khi bật.
- **Hợp đồng API đổi** (`hideDates` trong Experience): phải chạy `scripts/update-contract.ps1` và commit client sinh lại.

## Sau khi deploy (việc của chủ dự án)

1. Trong admin: bật "Hide dates" cho mục Freelance; kiểm trang chủ, `/cv` (EN+VI) và tải CV PDF.
2. Dán link trang chủ và một trang dự án vào LinkedIn Post Inspector để kiểm tiêu đề, mô tả, ảnh.
3. Việc không phải code: mô tả và thành tích của NTQ, Results `[fill in]` ở ba dự án freelance, Trade-offs và Measured results, thông tin recruiter trong Profile, GitHub profile, tag và release, runbook sang nơi lưu riêng, rule 172.16.0.0/12 trên server, backup và uptime.
