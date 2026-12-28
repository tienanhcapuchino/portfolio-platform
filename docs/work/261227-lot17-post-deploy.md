# Lô 17 sau deploy (cỡ M, U15)

Nhánh `fix/u15-lot17-post-deploy`. Trạng thái: đã merge vào `main` (PR #58, `50ccef8`) và deploy ngày 28/12/2026 (`deploy.yml` run `52204003056` xanh). Phạm vi: toàn bộ A–C.

## Hiện trạng checkout

HEAD 455f354 chỉ khác deploy 0bf1545 ở tài liệu. main local ở 4783532, origin/main ở 1195330. Có thay đổi riêng từ trước ở .claude/settings.json.

## Thứ tự và kiểm chứng

BR-01 → SC-01 → đối chiếu CMS → W2 → W1 → B6/B5 → B1–B4 → C2/C1. Kiểm chứng tầng 3 do chủ dự án chạy theo AGENTS.md.

# Kết quả lô 17 (đã merge PR #58 và deploy 28/12)

Mọi phép đo trong bảng là local với fixture; phần kiểm trên production ở mục "Kiểm sau deploy".

| ID | Trạng thái | Nguyên nhân và cách làm | Kiểm chứng |
| --- | --- | --- | --- |
| A1 BR-01 | đã sửa | `parsePublicBranding` bỏ hai trường closing; `lib/branding/model.ts` đọc lại, sai kiểu thì cả câu trả lời bị từ chối như cũ | vitest từ API giả qua parser thật tới Home; trình duyệt: reload, EN → VI → EN, câu dài ở 320/390/768/1440, sáng/tối |
| A4 SC-01 | đã sửa | nhánh `loan ? null` bỏ qua title; `projects/[slug]/page.tsx` | vitest (title riêng, trống, NBSP, hai renderer, h2 và mục lục); đổi bước và quay lại trên trình duyệt |
| A2 W2 | đã đạt | logic đúng, chỉ thêm mốc giờ | vitest `footer-year`, `route-map-today` |
| A3 W1 | đã sửa | badge hiện cả khi khoảng ngày đã nói "nay"; `hideDates` bị coi là part-time. CV và Home; bỏ khóa i18n `home.exp.partTime` | vitest EN/VI cho cả bốn kiểu; PDF không ghi trạng thái khi ẩn ngày nên không đổi |
| B6 M02 | đã đạt, không sửa | vùng đang sáng không bị che khi bấm từng bước hay tự chạy (12 tổ hợp); khi dừng cuộn được tới hai đầu, dư 13 tới 17px | `demo.cjs`, `play.cjs` |
| B5a | đã sửa | điểm ngắt 25,99 lên 27,99rem trong `globals.css`; 416 tới 430px: 5,41–5,67 lên 10,2–10,7px; 448px còn 6,03 | đo; thêm độ rộng vào `web-u15-nvr-case.spec.ts` (đạt ở lượt e2e 27/12) |
| B5b T03 | ghi nhận | không nhãn nào chồng hay tràn, 6 demo; NHG VI giãn chữ có "Xuất" cách "Ánh xạ, làm sạch" 2,6px | `labels.cjs` ở 320 |
| B1 | đã sửa | "owner." đứng lẻ ở 320, 360 (không thấy ở 414–430 với tên fixture). `text-wrap: pretty`, không đổi câu | đo EN/VI, có và không giãn chữ |
| B2 | đã sửa | `text-wrap: balance` cho `.irow h3`; hết dòng một chữ, không thêm dòng | đo 15 độ rộng |
| B3 | giữ nguyên | ngắt giống nhau ở mọi cỡ màn hình, kể cả 1440 | đo |
| B4 T05 | không sửa code | câu do Admin nhập, h1 đã `balance`. NBSP giữa "back" và "ends" trong Admin giữ liền cụm từ, hero không cao thêm | thử trên DOM |
| C2 W7 | đã sửa | `privacyLocales` dùng chung cho trang, metadata, sitemap. Riêng API Privacy lỗi thì sitemap vẫn trả các URL khác | vitest 0/EN/VI/cả hai, API lỗi |
| C1 E2 | đã sửa | `srcset` 64 và 128px qua `/_next/image`. Production không có `/api/public/` trong web, nên thêm route `app/api/public/media/[file]` cho bộ thu nhỏ; ảnh ngoài thư viện giữ như cũ | container Alpine, read-only, 448 MB: 125.481 byte còn 738 (1x) và 2.258 (2x); một lần tải mỗi lượt mở |
| F1 | đã đạt | | `typing-during-save` 5/5 |

## Luồng Admin → API → web

| Nhóm | Field | Đọc ở web | Khi trống | Kết quả |
| --- | --- | --- | --- | --- |
| Branding | siteName, copyrightText, logo, favicon, theme | `branding/model.ts` → layout, header, footer | mặc định của web | đạt |
| Branding | closingTitle, closingText | `branding/model.ts` → `ClosingSection` | i18n từng trường | đã sửa (A1) |
| Profile | fullName, headline, summary, statement, links, avatar, hobbies, heroRoleLine, routeMap | `HomeSections.tsx` | tên site, headline, ẩn phần | đạt |
| Profile | showcase.cvNameLines | không nơi nào | – | CMS-02 |
| Experience | organization, role, tháng, mô tả, thành tích, hideDates | `experiencesOf` → Home, CV | thiếu tên hay vai trò ở một ngôn ngữ thì ẩn mục | đã sửa (A3) |
| Project | title, summary, caseTitle, caseLead, place, period, metrics, cover, link | `content/home.ts`, trang dự án | caseTitle → title, caseLead → summary | đạt |
| Showcase | shortName, status, picture, homeCaseOrder, oneLiner, caseFigure, proof, board | `HomeSections.tsx`, `wall.ts` | oneLiner → summary | đạt |
| Showcase | featuredOrder | không nơi nào | – | CMS-02 |
| Project | productionSystem (4 ô) | không nơi nào | – | CMS-01 |
| Flow | title, steps, note, hold, staticCaption | `parseFlow` → `Simulation` | title → i18n | đã sửa title (A4) |
| Flow | beforeAfter | không nơi nào | – | CMS-01 |
| Privacy | title, body, availableLanguages | trang Privacy, sitemap | thông báo ngôn ngữ, noindex | đã sửa (C2) |
| Media | publicPath, alt | Home, dự án, thẻ chia sẻ | chữ viết tắt | đã sửa (C1) |

Phát hiện ngoài phạm vi, chưa làm:

- CMS-01 (P3): Admin cho nhập khối "hệ thống đang chạy" và "trước/sau" của mô phỏng nhưng trang public không hiển thị. Chọn hiển thị, hoặc bỏ ô nhập.
- CMS-02 (P3): `featuredOrder` và `cvNameLines` có trong hợp đồng nhưng không ảnh hưởng tới trang.

## Lệnh đã chạy

- `quick.ps1` xanh; toàn bộ vitest `apps/web` 739/739; build production ở bản sao ngoài repo.
- `verify.ps1` (chủ dự án, 27/12): lượt đầu 11 bước đạt, `backend tests` đỏ 1/650 integration test (Npgsql timeout khi mở kết nối, `ContactStartupAndIsolationTests`), `coverage floor` bị bỏ qua. Chạy riêng lớp test đó đạt 10/10; `-Only 'backend tests,coverage floor'` đạt. Nghi lỗi chập chờn, chưa chứng minh; không sửa code.
- `e2e.ps1` (chủ dự án, 27/12): lượt đầu dùng database dev nên 72 ảnh `web-visual` đỏ, không kết luận được. Lượt với PostgreSQL tạm: 265 đạt, 22 đỏ, 30 không chạy (admin và branding, do phụ thuộc project `chromium`).
- 22 ảnh đỏ khớp hai thay đổi: chân trang EN ở 390px ngắt "the owner." (B1), và CV bỏ nhãn "Current" (A3, mọi cỡ, EN và VI). Chủ dự án duyệt và chạy `-UpdateSnapshots` 27/12: đúng 22 file `.png` đổi. Lượt đó 289 đạt, 1 đỏ (`admin-u6-projects.spec.ts:35`, nút đăng nhập chờ token Turnstile quá 60 giây), 27 không chạy.
- Lượt cuối trên database tạm làm trống, không `-UpdateSnapshots`: 317 đạt, 0 đỏ. Lỗi Turnstile không lặp lại; nghi mạng chập chờn, chưa chứng minh.
- Chưa chạy: Lighthouse.
- Đối chiếu với hai bản yêu cầu (27/12): code khớp các mục A, B, C. Chưa có bằng chứng: "từng bước" không bị tách ở 320/390 (A4); đổi ảnh chân dung fixture rồi kiểm lại (C1); smoke tay toàn trang; chân trang ở 414–430 với tên thật (B1).
- Chủ dự án chốt 27/12: bỏ dòng "Bán thời gian…" (A3), dòng thời gian đã tách Full-time và Freelance. Còn để ngỏ: `text-wrap: pretty` của B1 áp cho cả copyright nhập từ Admin.
- Script đo và ảnh trước/sau: `.verify-tmp/lot17/` (không vào git).

## Kiểm sau deploy (chỉ đọc)

Kiểm trên production sáng 28/12/2026.

- [x] Phần kết ở `/` và `/vi` hiện closingText của Branding.
- [x] Smart Cabinet: tiêu đề mô phỏng và mục lục đúng.
- [x] CV và Home: mỗi việc một trạng thái.
- [x] Ảnh chân dung trên Home đi qua `/_next/image`, mã 200, khoảng 1,2 KB.
- [x] `/sitemap.xml` có Privacy ở đúng ngôn ngữ đã xuất bản.
- [ ] Demo NVR chạy từ bước 1 tới 10 trên điện thoại: chưa kiểm trên điện thoại thật.

## Rủi ro còn lại

- Màn hình DPR 3 dùng bản 128px cho ô 52–60px, có thể hơi mềm hơn ảnh gốc.
- Bỏ dòng "Bán thời gian…" ở mục ẩn ngày. Muốn hiện lại cần một trường loại việc trong hợp đồng.
- Các test cũ về nhãn "Current" ở `cv-privacy.test.tsx` được đổi kỳ vọng theo A3.
