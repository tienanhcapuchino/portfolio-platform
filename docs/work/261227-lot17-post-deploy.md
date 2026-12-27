# Lô 17 sau deploy (cỡ M, U15)

Nhánh `fix/u15-lot17-post-deploy`. Trạng thái: code xong ở working tree; verify và e2e đạt (chưa commit). Chủ dự án giao triển khai toàn bộ A–C theo kế hoạch chi tiết dưới đây trong cùng phiên.

## Hiện trạng checkout

HEAD 455f354 chỉ khác deploy 0bf1545 ở tài liệu. main local ở 4783532, origin/main ở 1195330. Có thay đổi riêng từ trước ở .claude/settings.json.

## Thứ tự và kiểm chứng

BR-01 → SC-01 → đối chiếu CMS → W2 → W1 → B6/B5 → B1–B4 → C2/C1. Mỗi ID dùng tiêu chí và fixture trong bản giao dưới đây. Kiểm chứng tầng 3 do chủ dự án chạy theo AGENTS.md.
# Lô 17 · Prompt giao Codex Desktop · 27/12/2026

Bạn đang làm việc trên Windows trong checkout local của tienanhcapuchino/portfolio-platform. Hãy triển khai, kiểm thử và tự review các mục A, B, C dưới đây. Bắt đầu bằng kế hoạch ngắn rồi làm tiếp trong cùng phiên. Dùng tiếng Việt để báo cáo. Các mục D và E chỉ ghi nhận. File này đã gộp review của Claude, backlog 27/12, retest sau deploy #32 và kiểm tra sau khi chủ dự án cập nhật Admin.

## Phạm vi và cách làm

- Đọc AGENTS.md áp dụng cho từng thư mục, README, quy ước test, docs/work/261227-lot16-post-deploy.md và runbook có liên quan. Kiểm tra branch, HEAD, git status và diff trước khi làm, giữ nguyên việc người dùng đang làm. Chỉ sửa trên nhánh đã tạo `fix/u15-lot17-post-deploy`. Kiểm tra bằng `git branch --show-current` và `git status --short --branch`. Nếu chưa đúng nhánh và working tree sạch, dùng `git switch fix/u15-lot17-post-deploy` rồi xác nhận lại. Nếu đang ở nhánh khác có thay đổi chưa lưu, hoặc không tìm thấy nhánh, chỉ kiểm tra đọc và báo vướng mắc trước khi ghi. Không tạo nhánh mới. Không reset, stash, checkout đè, commit, push, PR, deploy hoặc thay cấu hình quyền. Báo nếu thay đổi local xung đột, tiếp tục phần độc lập.
- Mốc đối chiếu là deploy #32, SHA 0bf15456f9b71d21d7db7b49add74a872369789d. Tại lúc tổng hợp, main chỉ khác mốc này ở tài liệu. Kiểm tra lại checkout hiện tại. Dòng mã chỉ là gợi ý. Nếu đã sửa, chứng minh bằng test và bỏ qua patch thừa.
- Chỉ dùng API local, fixture và môi trường test cho mọi thao tác ghi. Không chỉnh Admin thật, seed lại dữ liệu, gửi contact, chạy migration trên dữ liệu thật, scan hay load test. Production chỉ đọc. Không lưu secret, cookie, PII riêng tư vào log hoặc ảnh.
- Giữ font, màu, type scale, design system, URL, nội dung Admin, số liệu, theme, cá tính và thiết kế NVR phương án C. Không đổi copy để né bug, không hardcode theo slug, số liệu, email hay câu đang lưu. Không thay đổi hợp đồng API ngoài phần cần thiết. Không nâng dependency ngoài phạm vi.
- Mỗi lỗi có test tái hiện trước khi sửa, sau đó sửa tối thiểu và chạy lại. Với dàn chữ, chụp trước/sau cùng viewport sau khi font tải xong. Chỉ đổi nếu tái hiện và cải thiện rõ. Nếu không tái hiện, báo điều kiện đã thử. Không tắt test, giảm ngưỡng hay tự cập nhật baseline web-visual. Để ảnh diff cho chủ dự án duyệt trước khi dùng -UpdateSnapshots. Nếu có diff, tiếp tục các kiểm tra độc lập.
- ID A1–C2 theo lô Claude. ID trong ngoặc là mã audit cũ. A1 của lô này là BR-01. A1 cũ về đổi nhãn nút nằm ở mục E.

## A · Làm trước 01/01/2027

### A1 · BR-01 · P1 · Closing trên Home bỏ qua Branding

Đây là việc đầu tiên. Admin đã lưu đúng. GET /api/public/branding?lang=en và ?lang=vi trả closingText mới. Trong lần retest, / và /vi vẫn hiện “Tell me what the system does…” và “Kể tôi nghe hệ thống…” ở đoạn dưới #h-end. Hai closingTitle đang trống hợp lệ. Nút và tiêu đề mặc định hiện tại phải giữ nguyên khi chưa cấu hình title.

1. Trace từ DTO, schema C11, apps/web/src/lib/api/branding.ts, apps/web/src/lib/branding/model.ts (PublicBranding, parsePublicBranding), apps/web/src/app/[locale]/page.tsx đến ClosingSection trong apps/web/src/components/pages/HomeSections.tsx. Parser hiện trả object mới bỏ cả hai trường. Sửa đúng chỗ bị mất dữ liệu, giữ whitelist và cách xử lý schema sai. Không spread nguyên response.
2. Map closingTitle và closingText độc lập theo contract từng locale. Chuỗi có nội dung được ưu tiên, null, thiếu, rỗng hoặc chỉ whitespace dùng i18n của đúng trường. Kiểu sai tuân thủ quy ước parser. Không làm mất favicon, branding, theme hoặc copyright. Render plain text an toàn. Giữ nhãn home.closing.contact, link contact, CV và focus.
3. Test parser và đường đi API fixture → parser thật → Home. Không mock bỏ qua parser. Bao phủ cả hai giá trị, chỉ title, chỉ text, không có, null, rỗng, whitespace, sai kiểu, field lạ, lỗi API. Kiểm EN và VI với giá trị khác nhau. Kiểm SSR, sau hydration, reload và đổi EN → VI → EN. Kiểm cache key theo locale và revalidation hiện có, chỉ sửa cache nếu chứng minh sai.
4. AC với dữ liệu hiện tại, tiêu đề vẫn “Borrow an engineer.” / “Mượn một kỹ sư.”, đoạn ngay dưới khớp giá trị API cho locale tương ứng. Dùng các câu sau làm mốc kiểm tra thủ công, không đưa vào source làm mặc định.
   - EN — Hiring a .NET engineer or connecting hardware to an existing system? Send me a short description of the role or project. I’ll reply by email.
   - VI — Bạn đang tuyển kỹ sư .NET hay cần tích hợp thiết bị với hệ thống hiện có? Gửi tôi mô tả ngắn về vị trí hoặc dự án. Tôi sẽ trả lời qua email.
5. Kiểm câu dài ở 320, 390, 768, 1440, cả hai theme. Không che CTA hoặc footer. Không sửa font để giữ chiều cao cũ.

### A4 · SC-01 · P2 · Smart Cabinet bỏ qua title trong scenario

- Kiểm apps/web/src/app/[locale]/projects/[slug]/page.tsx. Ở main, nhánh loan ? null : pick(project.flow?.title, locale) bỏ qua title khi renderer là cabinet-stepper. Vì vậy lỗi có thể xảy ra trước renderer. Trên /vi/projects/smart-cabinet, flow có khoảng trắng không ngắt trong “từng bước”, nhưng h2 tại #sec-loan dùng khoảng trắng thường.
- Dùng title đã cấu hình theo locale cho cả cabinet-stepper và flow thông thường. Tái sử dụng helper sẵn có, giữ khoảng trắng không ngắt bên trong chuỗi. Khi thiếu hoặc trắng, dùng project.loan hoặc project.flow tương ứng. Giữ id, anchor, logic demo và parity. Mục lục và h2 phải cùng tiêu đề.
- Test title tùy chỉnh khác hẳn mặc định, title trống, thiếu locale, dữ liệu có NBSP, renderer khác. Kiểm EN/VI tại 320 và 390, không tách “từng bước” hoặc “step by step” khi cụm vừa dòng. Kiểm click mục lục, đổi bước và reset. Chỉ thay NBSP ở fallback sẽ chưa giải quyết được lỗi dữ liệu.

### Kiểm tra chéo luồng Admin → API → web, cùng A1/A4

Lập bảng ngắn theo nhóm trường cấu hình public, ghi tên field, DTO, parser/mapper, component, fallback, kết quả. Rà Branding, Profile/Experience, Project Summary, Showcase (oneLiner, caseLead, caseTitle), Flow title/steps theo renderer, trạng thái publish/locale, Privacy và media. Dùng fixture phân biệt giá trị cấu hình với mặc định. Tìm field bị bỏ, tên lệch, locale sai, mặc định ghi đè dữ liệu hợp lệ. Ưu tiên caseLead trên Home khi có dữ liệu là hành vi hợp lệ. Phân biệt text i18n cố định với field CMS. Bổ sung test cho lỗi cùng nguyên nhân trong hai luồng trên. Lỗi mới ngoài phạm vi ghi ID, bằng chứng, mức độ và hướng sửa riêng, không tự mở rộng schema hoặc làm lại CMS.

### A2 · W2 · P2 · Kiểm giao năm theo giờ Việt Nam

- Kiểm apps/web/src/lib/current-month.ts, HomeSections.tsx, footer năm public và cơ chế cache trang. Code trục thời gian đã sửa. Viết hoặc chạy Vitest dùng fake clock, cố định thời điểm dù máy chạy ở timezone khác, reset clock sau từng test.
- Mốc UTC 2026-12-31T16:59:59Z → tháng 12/2026 ở Việt Nam, 2026-12-31T17:00:00Z → tháng 01/2027, 2027-01-31T17:00:00Z → tháng 02/2027. Kiểm trục năm, vị trí hôm nay, thanh chưa có endMonth, thanh đã kết thúc, năm copyright mặc định và template có {year}. Kiểm EN/VI sau render mới hoặc revalidation theo thiết kế. Không bắt trang mở sẵn tự cập nhật từng giây.
- Chỉ sửa logic nếu test đỏ. Preview copyright trong Admin là việc riêng ở D.

### A3 · W1 · P2 · CV hiển thị hai lần trạng thái hiện tại

- Xem apps/web/src/app/[locale]/cv/page.tsx, periodOf, rowsOf, RoleRows, HomeSections.tsx và nguồn dữ liệu Experience. Trên /cv và /vi/cv hiện có “Present” kèm “Current”, “nay” kèm “Hiện tại”.
- Dựa trên dữ liệu có cấu trúc, không regex bản dịch. Đang làm và có khoảng ngày thể hiện hiện tại → bỏ badge thừa. Đang làm và ẩn ngày → giữ đúng một badge. Đã kết thúc → không badge current dù ẩn ngày. Không tự đặt endMonth.
- hideDates chỉ quyết định hiển thị ngày, không phải bằng chứng part-time. Dùng trường loại việc có thật nếu contract đã hỗ trợ. Nếu thiếu, dùng cách trình bày trung tính, không tự gán part-time hoặc full-time, ghi đề xuất mở rộng riêng nếu cần. Không bỏ thông tin loại việc đã xác minh ở nguồn khác. Không sửa DB hoặc tạo migration suy đoán.
- Test ma trận hiện tại/đã nghỉ × hiện/ẩn ngày × có/thiếu loại việc, EN/VI. So lại Home, CV và PDF nếu dùng chung logic. Không tạo khoảng trống hay dấu phân cách lẻ.

## B · Giao diện và khả năng đọc · P3

Ưu tiên B6 và B5. B1–B4 là cải tiến có điều kiện từ review Claude. Xác minh bằng trình duyệt local trước khi chỉnh. Giữ text có thể chọn, không chèn br theo thiết bị, không thay dữ liệu CMS, không dùng nowrap toàn tiêu đề, không thu nhỏ font hay che overflow để qua test.

| ID | Kiểm tra | Kết quả cần đạt |
|---|---|---|
| B6 · M02 | /vi/projects/nvr-camera-alert-platform và bản EN. Chạy demo, dừng ở bước 1 rồi đến bước 10. 320×720, 375×667, so lại 390×844. Controls có thể che đáy và caption che nguồn trên cùng. | Khi chạy luôn đọc được vùng active. Khi dừng có thể cuộn xem đủ hai đầu, controls và caption không che nội dung cần đọc. Ưu tiên sửa layout hiện có. Nếu cần chế độ toàn sơ đồ, giữ focus, Esc, touch, keyboard và reduced motion. Không ép sơ đồ nhỏ để nhét vừa màn hình. |
| B5a | Home NVR, kiểm .nv-sources tại 415/416/420/430. Claude đo khoảng 5,4 px sau breakpoint. | Nếu xác nhận, duy trì đủ 30 vạch, mục tiêu mỗi vạch ≥6 CSS px ở 416–430 như nhóm nhỏ hơn. Không làm mất phần dữ liệu mới, không tràn. So lại 320/360/390/415, đủ 500 ô, contrast ô với nền ≥3:1 ở hai theme. |
| B5b · T03 | NHG ở 320 khi tăng text spacing. Kiểm nhãn SVG gần nhau ở từng bước, đo bounding box sau tải font. | Không chồng, cắt, vượt khung hoặc đụng đường nối làm khó đọc. Nếu chỉ sát mà đọc tốt, ghi nhận, tránh đổi global. Nếu sửa renderer chung, thử lại tất cả demo, nhất là Factory và PC QC. |
| B1 | Footer EN 414–430, “owner.” có thể đứng lẻ. | Nếu tái hiện, ưu tiên wrap tự nhiên hoặc NBSP cục bộ trong fallback “the owner.”. Không can thiệp copyright do Admin cung cấp. |
| B2 | đã sửa | `text-wrap: balance` cho `.irow h3` và `.pj-in h2` (ba thẻ nổi bật, sót ở commit đầu, thấy qua review 27/12); hết dòng một chữ | đo 15 độ rộng cho danh sách; thẻ: trước sửa lỗi ở 320, 414, 430, 480 (EN) và 360, 375, 430, 1024 (VI), sau sửa 0 trên 10 độ rộng EN/VI với dữ liệu production |
| B3 | Sau BR-01 kiểm Home EN 375–430 “Borrow an / engineer.” | Xác định đây có phải ngắt có chủ đích. Giữ bố cục nếu hợp lý hoặc cụm cuối không vừa. Không ép title do Admin thay đổi theo mẫu tiếng Anh. |
| B4 · T05 | Home EN 768 tách “back / ends”. | Chỉ giữ cụm “back ends” nếu không gây tràn hoặc làm hero tệ hơn. So 320, 390, 768, 820, 1024, 1440. |

Text spacing thử với line-height 1.5, letter-spacing 0.12em, word-spacing 0.16em, paragraph spacing 2em. Xác nhận không mất nội dung, không có thanh cuộn ngang toàn trang. Kiểm light/dark và EN/VI ở breakpoint liên quan. Giữ nguyên baseline lô 16.

## C · Kỹ thuật và SEO · P3

### C2 · W7 · Privacy trong sitemap

Rủi ro khi một bản dịch chưa publish. Kiểm apps/web/src/lib/sitemap.ts và apps/web/src/app/[locale]/privacy/page.tsx. Dùng chung quy tắc xác định locale có thể index giữa route, canonical, alternate và sitemap. Không dùng fallback ngôn ngữ khác làm bằng chứng đã xuất bản. Test 0, chỉ EN, chỉ VI và cả hai bằng fixture. Khi không bản nào đủ điều kiện, không có loc Privacy. Khi chỉ một bản, không trỏ hreflang hoặc x-default tới bản nháp/noindex. Khi cả hai, alternate đối ứng đúng URL. Giữ chính sách x-default của repo khi hợp lệ. Kiểm lỗi API theo quy ước và không làm mất URL khác. Không unpublish dữ liệu thật.

### C1 · E2 · Ảnh chân dung Home

Baseline cũ tải 787 px, 115.076 byte cho ô 60 CSS px. Đo lại network với cache lạnh trước. Tận dụng image pipeline hiện có, cung cấp biến thể 60/120 px hoặc tương đương theo DPR 1/2. Đồng bộ src, srcset, sizes và preload nếu có. Không tạo preload trùng. Giữ URL ảnh từ Admin, alt, kích thước để tránh CLS, fallback cho media cũ, bản gốc và OG. Kiểm currentSrc, transfer size, đúng một lần tải portrait cho mỗi lần mở trang và không vỡ sau đổi ảnh fixture. Nếu cần batch chuyển đổi media production, tách thành phương án riêng, không chạy.

## Kiểm thử hồi quy bắt buộc trong phạm vi ảnh hưởng

- F1 đã có xử lý. Chạy apps/admin/src/__tests__/content/typing-during-save.test.tsx cho Project và Profile. Test pending save rồi gõ tiếp, thành công hoặc lỗi, dirty state, tránh double submit, version lần sau. Chỉ vá nếu tái hiện lỗi. Test dùng mock.
- Chạy test đúng package bằng scripts và lockfile thực tế. Tìm quick.ps1 và đọc phạm vi trước khi chạy. Chạy lint, typecheck, unit, build, Playwright, axe và visual phù hợp. Nếu sửa .NET thì chạy build/test liên quan. Không gọi script có side effect lên môi trường thật. Báo rõ lệnh nào thiếu prerequisite.
- Smoke local Home → Projects → Smart Cabinet/NVR/NHG → CV → Contact → Privacy, EN/VI, light/dark, mobile/tablet/desktop. Kiểm switch locale, focus, filter giữ URL qua Back/Forward, Ctrl+K và Esc, tên dài, 404 VI, link CV/PDF, contact validation không gửi. Giữ PDF 3 trang với dữ liệu baseline, tránh heading mồ côi. Không đổi các mục cũ đã đạt vì sở thích.
- Sau khi chủ dự án deploy riêng, checklist chỉ đọc gồm kiểm /api/public/branding?lang=en và ?lang=vi so với #h-end và đoạn kế tiếp trên / và /vi, đổi locale rồi reload, title và TOC Smart Cabinet, CV không trùng trạng thái, demo, /sitemap.xml và network portrait. Không đánh dấu production pass từ kết quả local.

## D · Đã hoãn sau Tết, không triển khai trong lô này

- F2 P2 — scripts/deploy/invoke-release.ps1, scripts/deploy/lib/remote.ps1. Bổ sung smoke kiểm HTTP và nội dung H1, lang, Home EN/VI, link thật tới NVR VI và ảnh thật. Thiếu cấu hình phải hiện skipped. Test staging/fixture tình huống 200 rỗng, sai locale, ảnh 404. /review trước thay đổi workflow.
- F3 P2 — .github/workflows/test.yml. Lighthouse CI non-blocking, lưu báo cáo, median từ nhiều lần chạy và cấu hình theo SHA. Tách lab khỏi field và health p95. Không bật trong lô 17.
- F4 P2 — vận hành. Xác minh backup ngoài VPS, phục hồi DB và media ở môi trường cô lập, ghi bằng chứng RPO/RTO so với mục tiêu. Không suy diễn thiếu backup từ thiếu biên bản.
- D4 — rà quyền .claude/settings.json với chủ dự án, không tự thay quyền. D5 — xác minh preview copyright Admin có dùng UTC, so mốc UTC+7 như A2. Chưa kết luận nếu chưa đo.

## E · Ngoài phạm vi hoặc đã xong

- NVR-003 tùy chọn. Tablet 768/820 có lưới 464 trên vùng 688/739 px. Giữ 500 ô vuông và thiết kế hiện tại. Không kéo giãn chỉ để lấp chỗ trống.
- T06 giữ cỡ H1 NHG. A1 cũ giữ nhãn “Fill in a slip” / “Điền phiếu mượn”. E1 chưa cần seoDescription riêng. Không đưa thẻ Before/Now vào CMS.
- NHG Summary API dài 173 ký tự VI và 197 EN. HTML hiện kết thúc meta ở câu đầy đủ trong cả hai ngôn ngữ, bỏ câu AvePoint và thời gian. Chỉ là lựa chọn biên tập nếu cần giữ ý này. Không tự sửa Admin hoặc tăng giới hạn meta.
- Đợi chủ dự án xác nhận ownership và số liệu CV AvePoint “3,000 concurrent users”, “about 60%”. Không đổi hoặc khẳng định thêm. Curricula Body, NVR oneLiner và các cập nhật content đã duyệt giữ nguyên.
- Không mở lại C1/C2 cũ về nội dung, B1 cũ về bộ lọc, C4 PDF, W3–W6, R1/R2, T01/T02/T04/T07 và NVR-001/002/004 nếu không có bằng chứng hồi quy.

## Đầu ra trước khi bàn giao

1. Báo ngắn theo nhóm A → B → C. Cuối phiên trả bảng ID, trạng thái (đã sửa / đã đạt / không tái hiện / bị chặn / hoãn), nguyên nhân, file và dòng, test hoặc ảnh, việc còn lại. Phân biệt kiểm tra local, fixture và production.
2. Kèm bảng luồng dữ liệu Admin, lệnh đã chạy và kết quả, git diff --stat, git diff --check, danh sách thay đổi của riêng bạn, ảnh trước/sau và visual diff chờ duyệt. Không ghi đè lịch sử audit. Nếu repo có quy ước work log, ghi lô mới theo quy ước.
3. Đưa checklist retest sau deploy và rủi ro còn lại. Không tự commit kể cả khi test xanh. Dừng ở working tree cho tôi duyệt.



---

# Kết quả lô 17 (27/12, ở working tree, chưa commit)

Mọi phép đo dưới đây là local với fixture; không có gì được kiểm trên production.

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

- [ ] `/api/public/branding?lang=en` và `?lang=vi` khớp `#h-end` và đoạn kế tiếp ở `/`, `/vi`, kể cả sau khi đổi ngôn ngữ và tải lại.
- [ ] Smart Cabinet: h2 và mục lục đúng title trong Admin, EN và VI.
- [ ] CV và Home: mỗi việc một trạng thái.
- [ ] Network của Home: ảnh chân dung là `/_next/image`, `image/webp`, vài KB, mã 200. Nếu vẫn lớn thì `sharp` không chạy; nếu 404 thì web không tới được api.
- [ ] `/sitemap.xml` có Privacy ở đúng ngôn ngữ đã xuất bản.
- [ ] Demo NVR chạy từ bước 1 tới 10 trên điện thoại.

## Rủi ro còn lại

- Màn hình DPR 3 dùng bản 128px cho ô 52–60px, có thể hơi mềm hơn ảnh gốc.
- Bỏ dòng "Bán thời gian…" ở mục ẩn ngày. Muốn hiện lại cần một trường loại việc trong hợp đồng.
- Các test cũ về nhãn "Current" ở `cv-privacy.test.tsx` được đổi kỳ vọng theo A3.
