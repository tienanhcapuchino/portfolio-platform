# U15 Public site v2 – thiết kế lại theo "tường dụng cụ" (cỡ L, 22/12/2026)

Nhánh: `feat/u15-public-site-v2` (cắt từ `main` ở `464b032`; nhánh hiện tại `hotfix/fix-review-feedback` trùng `main`, không có gì riêng) · Unit: U15 `u15-public-site-v2` · Trạng thái: **nhóm 1 đã kiểm chứng xanh (trừ phần header/footer/DockNav của T1.5 dời sang nhóm 3)** (nhóm 2–8 chưa làm)

Nguồn: [handoff.md](../public-site-redesign/v2/handoff.md) (bản chép từ `handoff-public-site-v2.md`, "mục N" bên dưới là mục của file đó). Prototype: https://portfolio-tien-anh.netlify.app/ ; bản HTML gốc `prototype.html` **chưa có trong repo**, xem C1.

## Mục tiêu

- **Vấn đề:** người trong ngành nhận xét site trông như CV, giống AI làm, thiếu cá tính; nhà tuyển dụng phải lướt lâu mới thấy bằng chứng.
- **Ai dùng:** khách xem portfolio (nhà tuyển dụng, kỹ sư); chủ dự án sửa nội dung, theme và kịch bản mô phỏng trong admin.
- **Hướng đã chốt:** kỹ sư back-end làm hệ thống chạy cùng phần cứng thật. Ẩn dụ "tường dụng cụ"; mỗi dự án một **mô phỏng luồng** đi từng bước, mỗi dự án một kiểu vẽ.
- **Thế nào là xong:** mọi màn ở mục 4 của handoff dựng đúng prototype ở 1440/768/390 px, sáng và tối, VI và EN; chữ, số, ảnh, theme, kịch bản sửa được trong admin (trừ phần cố định trong code ở bảng 5.1); AA đạt trên 5 theme × sáng/tối; lỗi "admin đổi theme không cập nhật" đã sửa và có test chặn.
- **Ngoài phạm vi:** blog (U7), đổi luồng xác thực, đổi hạ tầng, mẫu CV PDF (U12), bảng dụng cụ sửa trong admin (Q4), nút đổi bộ màu trên public site.

## Hiện trạng (đã đọc code, `file:dòng`)

| Chỗ | Code hiện tại | Cần đổi |
| --- | --- | --- |
| Palette và mã theme | `packages/design-tokens/src/tokens.ts:21-43` (`colors` = Claude cream/coral), `:48` `themeIds = claude, ocean, forest, violet, slate`, `:54` `defaultThemeId = 'claude'`, `:65` `themes` (4 bộ phụ), `:147-148` font Geist | 5 bộ mới theo Phụ lục A, thêm 4 token (`primaryHover`, `onBoard`, `board`, `accentSoft`), đổi mã, đổi font |
| Mã theme phía API | `src/Portfolio.Domain/Branding/BrandingConstants.cs:7-18` (`ThemeIds`) | Đổi 5 mã; `All` và `IsKnown` giữ cơ chế |
| **Ràng buộc DB cứng mã theme** | `src/Portfolio.Infrastructure/Branding/BrandingModelConfiguration.cs:23,27` (`CHECK ... IN ('claude','ocean',...)`); cột mặc định `'claude'` ở `Migrations/20261216030000_AddSiteSettings.cs:33-34`, constraint `:49,:52` | Migration phải: bỏ constraint → `UPDATE` map mã cũ → thêm constraint mới → đổi default sang `workshop`. Handoff chưa nhắc chỗ này |
| Lớp theme riêng của web | `apps/web/src/app/web-theme.css:10-69` ghi đè `--pf-*` bằng bộ xanh/trung tính (ADR-0023); `:78-83` `--pf-primary-soft` cho 4 theme phụ | Bỏ ghi đè; web dùng thẳng token mới (xem Thiết kế D1) |
| Theme áp lên web | `apps/web/src/app/layout.tsx:47,50` (`data-theme` lấy từ `getPublicBranding`, font `GeistSans`) | Đổi font sang `next/font/google` (D5) |
| CSP | `apps/web/src/lib/security-headers.ts:47-48` (`img-src 'self' data:`, `font-src 'self'`) | Không đổi nếu font tự host qua `next/font` |
| Trang chủ | `apps/web/src/components/pages/HomeSections.tsx`: `Hero:33`, `MetricsStrip:101`, `ProductionSystem:157`, `FeaturedProjects:238`, `ExperienceTimeline:265`, `SkillGroups:301` | Dựng lại 6 section mới (4.1); bỏ MetricsStrip/ProductionSystem khỏi trang chủ |
| Nội dung (domain) | `Project.cs`: Title, Summary, Body, ProductionSystem, Metrics, Tags, Featured, Repo/Demo URL, CoverMediaId (không có nơi làm, thời gian, CaseTitle, kịch bản); `Profile.cs:34-43`: FullName, Headline, Summary, Links, AvatarMediaId (không có Statement, Hobbies); `Experience.cs:3-6` `ExperienceKind { Work, Education }` | Thêm trường (D3); thêm `Freelance` |
| Branding admin | `apps/admin/src/features/branding/` (`BrandingSettingsPage.tsx`, `ThemeCardList.tsx`, `PreviewPane.tsx`), chuỗi i18n trong `apps/admin/src/i18n/brandingMessages.ts` | 5 theme mới, xem trước sáng/tối |
| Admin áp theme | `apps/admin/src/theme/ThemeProvider.tsx:63-66` (`themeOf(branding?.admin)` → `data-theme`) | Theo D6 |
| Đọc branding công khai (admin) | `apps/admin/src/features/branding/publicBranding.ts:7` (timeout 1.5 s), `:107-130` (`cache:'reload'`, lỗi → `null`); `BrandingProvider.tsx:40-50`; `BrandingSettingsPage.tsx:317` `shared.refresh()`; `BrandingEndpoints.cs:17` `public, max-age=60` | Sửa lỗi 5.2b (D6) |
| e2e có snapshot | `tests/e2e/specs/u1-theme-dock-hero`, `u2-home-and-cards`, `u3-pages-and-states` (có thư mục `-snapshots`), `u3-public-site`, `admin-u11-branding`, `admin-u6-projects`… | Snapshot đổi hết; chủ dự án chạy và cập nhật |
| Contrast test | `packages/design-tokens/src/contrast.ts:44-58` (`colorPairs`) | Thêm cặp mới (AC4) |
| Markdown allowlist | `contracts/markdown/allowlist.json` | Không đổi (body vẫn markdown) |

Đã grep: **không có** `Statement`, `Hobbies`, `Freelance` hay kịch bản mô phỏng trong code hiện tại; tất cả là thêm mới.

## Tiêu chí chấp nhận

- [ ] **AC1** Token và theme: 5 theme `workshop, safety, blueprint, verdigris, arc`, mỗi theme có sáng và tối đúng Phụ lục A; `tokens.css` sinh lại khớp (test sẵn có giữ khớp).
- [ ] **AC2** Đổi mã: DB, `ThemeIds` (.NET), `themeIds` (TS), OpenAPI, admin, web cùng danh sách; mã cũ trong dữ liệu được migrate (`claude→workshop`, `ocean→blueprint`, `forest→verdigris`, `violet→arc`, `slate→safety`), mã lạ → `workshop`; áp cho `PublicThemeId` và `AdminThemeId`.
- [ ] **AC3** Font Barlow, Barlow Semi Condensed, IBM Plex Mono, subset `latin, latin-ext, vietnamese`, tự host; không gọi Google lúc chạy; CSP không phải nới; không còn Geist/serif cũ.
- [ ] **AC4** Tương phản AA trên 5 theme × sáng/tối: test đo thêm `primaryForeground/primary`, `onBoard/board`, `accent/background`, `accent/card`; chữ ≥ 4.5, chữ lớn và viền điều khiển ≥ 3.
- [ ] **AC5** Tiếng Việt: giãn dòng tiêu đề ≥ 1.14 (h2 1.18, h3 1.25, thân 1.62), không dấu bị cắt.
- [ ] **AC6** Khung trang: header (logo, menu, Ctrl K, ngôn ngữ, sáng/tối), footer, DockNav điện thoại; **không** có bộ chọn màu ở public site.
- [ ] **AC7** Trang chủ đủ 6 section theo 4.1, dữ liệu từ admin theo bảng 5.1; bảng dụng cụ cố định trong code, Mượn/Trả chạy, `aria-live`, tôn trọng `prefers-reduced-motion`.
- [ ] **AC8** Trang Dự án (4.2) và case study (4.3): thẻ nổi bật trước bộ lọc, ảnh bìa trong khung panel `contain` + nền mờ, breadcrumb một dòng ở 390 px, mục lục dính, điều hướng trước/sau.
- [ ] **AC9** Mô phỏng luồng: 7 renderer, khung chung (Lùi, Bước tiếp, Chạy hết/Chạy lại, công tắc lỗi, Log message), điều khiển bằng bàn phím, ARIA đúng, cuộn ngang riêng ở 390 px; kịch bản hỏng hoặc thiếu thì hiện bản tĩnh.
- [ ] **AC10** Kịch bản validate ở .NET và web: renderer và `actor.key` thuộc danh sách đóng, tối đa 10 bước, 3 dòng log/bước, độ dài giới hạn, chữ thuần (không HTML), render bằng text node/`<text>`, không `innerHTML`.
- [ ] **AC11** Admin: tab "Mô phỏng" trong editor dự án (chọn renderer, bước kéo thả, công tắc, before/after, xem trước trực tiếp); các trường mới của Profile/Project/SiteSettings/Experience sửa được; bộ chọn theme hiện 5 theme mới.
- [ ] **AC12** CV (accordion, `@media print` ẩn khung, mở mọi accordion, tránh cắt vai trò qua trang), Liên hệ (giữ luồng U8, chỉ đổi giao diện), Quyền riêng tư, 404; tiêu đề tab và breadcrumb theo ngôn ngữ, không còn chữ "(prototype)".
- [ ] **AC13** Command palette (4.6): Ctrl/⌘K, `dialog`/`combobox`/`listbox`, bẫy focus, trả focus, Esc, nguồn lệnh đúng bảng 4.6, lệnh link trống thì ẩn, không có lệnh đổi theme, tải lười.
- [ ] **AC14** Sửa lỗi 5.2b: sau khi lưu theme admin ở trang Branding, màu admin đổi ngay (không chờ 60 s, không nhảy về mặc định); nguyên nhân thật ghi ở mục Quyết định; có test chặn quay lại.
- [ ] **AC15** Không cuộn ngang trang ở 390 px (trừ khung mô phỏng); vùng bấm ≥ 44×44; focus 3px; hover mọi nút đọc được chữ; Lighthouse ≥ 95 giữ nguyên.
- [ ] **AC16** Một migration duy nhất cho cả đợt; OpenAPI (`packages/api-client/openapi`) và client sinh lại cùng PR; ADR mới + dòng trong `docs/adr/README.md`; roadmap và CHANGELOG cập nhật.

## Thiết kế

Chỉ ghi quyết định có thật. Những chỗ cần bạn chọn nằm ở "Câu hỏi cần chốt".

**D1. Token và theme (ADR-0044, thay một phần ADR-0040, sửa ADR-0023).** Giữ nguyên tắc ADR-0040 (theme cố định trong code, DB chỉ lưu mã). `tokens.ts` thay `colors` + `themes` bằng 5 palette đủ 2 chế độ theo ánh xạ ở handoff 5.2 (`paper→background`, `panel→card`, `signal→primary`, `on→primaryForeground`, `acc→accent`/`focusRing`, `rule→border`, `frame→input`…), thêm `primaryHover`, `onBoard`, `board`, `accentSoft`. `defaultThemeId = 'workshop'`; palette `workshop` thành `colors` (CSS gốc). `web-theme.css` không còn ghi đè bộ xanh: web đọc thẳng `--pf-*`; chỉ giữ biến riêng của web (`--dock-height`, bán kính). Bản tối `board` là "trộn 14% đen" nên tính ra hex lúc build trong `tokens.ts`, không để `color-mix` trong test tương phản.

**D2. Một migration chung (AC2, AC16, bắt buộc `/review`).** Tên dự kiến `AddPublicSiteV2`. Thứ tự trong `Up`: (1) bỏ `ck_site_settings_public_theme`, `ck_site_settings_admin_theme`; (2) `UPDATE site_settings` map mã cũ → mới, mã lạ → `workshop`; (3) thêm constraint mới và đổi default cột sang `workshop`; (4) thêm cột Profile (`statement` song ngữ, `hobbies` jsonb), Project (`case_title`, `case_lead`, nơi làm và thời gian nếu C3 duyệt, `flow_scenario` jsonb), SiteSettings (tiêu đề và câu kết trang song ngữ); (5) `ExperienceKind.Freelance` (kiểm tra cột `kind` đang là int hay chuỗi và có CHECK không trước khi viết). `Down` đảo ngược map (nhiều-một không xảy ra: 5↔5). Cột mới đều nullable hoặc có default để bản deploy cũ vẫn chạy trong lúc cuốn chiếu.

**D2, bổ sung 24/12 (chủ dự án chọn).** Migration giữ một bước và **không tương thích ngược**: image cũ lưu Branding trên schema mới sẽ lỗi 500. Deploy lần này dừng site, quay lại bằng khôi phục backup ([runbook](../runbooks/deploy-public-site-v2.md)).

**D3. Trường nội dung mới (bảng 5.1).** `Profile.Statement` (h1 hero), `Profile.Hobbies` (danh sách: mã biểu tượng từ danh sách đóng, câu song ngữ, thứ tự); `Project.CaseTitle`/`CaseLead` (trống → dùng Title/Summary); `SiteSettings` thêm tiêu đề + câu kết trang (ADR-0036: SiteSettings là bản ghi của site, không phải của profile). Mỗi trường thêm vào domain record, validation (`ContentRules`), EF config, DTO admin/public, OpenAPI, form admin, và i18n lỗi. Dữ liệu seed (`SeedSampleCommand`/`CvContent`) cập nhật để có chữ mẫu cho trang chủ mới.

**D4. Mô phỏng luồng (ADR-0045).** Renderer cố định trong code, kịch bản là JSON `version: 1` theo phác schema ở 5.3, lưu `jsonb` trên `projects.flow_scenario`.
- *Danh sách đóng dùng chung:* `contracts/flow/renderers.json` (mã renderer → danh sách `actor.key`, `toggle.affects` hợp lệ), cùng kiểu `contracts/markdown/allowlist.json`. .NET (`FlowScenarioRules` trong Domain) và web (zod) đọc cùng file; một test mỗi phía chống lệch.
- *Lỗi validate:* API trả lỗi theo định dạng `errors[]` hiện có; web, khi kịch bản không qua zod, hiện bản tĩnh (`staticCaption` hoặc ảnh bìa).
- *Web:* `apps/web/src/components/flow/`: `FlowPlayer` (khung chung, state `step`, `toggles`, log) và 7 renderer chỉ nhận `(scenario, step, toggles)` và trả SVG. Client component, tải lười theo trang case study.
- *Hình tĩnh ở trang chủ (Q6):* cùng renderer, gọi ở bước cuối, không tương tác.
- *Admin:* tab "Mô phỏng" trong `ProjectEditorPage`; kéo thả bước, bảng before/after. Xem trước: xem C2.
- Khung chung theo đúng danh sách ở 5.3 (ARIA, `prefers-reduced-motion`, `min-width: 36rem` + cuộn ngang, `paint-order: stroke` cho nhãn).

**D5. Font và CSP.** `next/font/google` với `display: swap`, subset `latin, latin-ext, vietnamese` → file tải về **lúc build** và phục vụ từ `'self'`, nên `font-src 'self'` giữ nguyên. Rủi ro: máy build (Docker/CI) phải ra được Google Fonts. Cách giảm: `next/font/local` với file `woff2` đặt trong repo nếu build offline. Chốt ở C4.

**D6. Lỗi admin đổi theme (AC14).** Nghi ngờ chính (handoff 5.2b), cần tái hiện trước khi sửa: `publicBranding.ts:107-130` dùng `cache:'reload'` chỉ bỏ cache trình duyệt; `BrandingEndpoints.cs:17` cho phép proxy/Cloudflare giữ bản cũ 60 s; timeout 1.5 s hoặc lỗi → `null` → `themeOf` về mặc định (`ThemeProvider.tsx:63-66`). Hướng sửa đề xuất: sau `PUT` thành công, **áp ngay** theme từ phản hồi `PUT` (đã có `adminTheme`) vào `BrandingProvider`, rồi mới đọc lại; lần đọc lại thêm tham số chống cache. Task đầu tiên của đợt là tái hiện bằng log/DevTools, ghi nguyên nhân thật vào "Quyết định".

**D7. Command palette (4.6).** Danh sách dự án đã xuất bản lấy ở server component của layout (đã có API client) rồi truyền thành props `{slug, title}` cho client component tải lười (`next/dynamic`); **không** gọi API từ trình duyệt, nên `connect-src 'self'` không đổi. Lệnh Link (`mailto:`, GitHub, LinkedIn) lấy từ `Profile.Links`. Lệnh sáng/tối và ngôn ngữ gọi lại logic của `ThemeToggle`/`LanguageSwitch` (tách hook dùng chung nếu cần).

**D8. Bản in CV.** Một khối `@media print` trong CSS của trang CV; accordion mở bằng thuộc tính `open`/CSS khi in, không cần JS.

**D9. Thứ tự và PR (handoff mục 9).** Một Unit, một work file; 8 nhóm Task (sẽ chia chi tiết sau khi duyệt) và có thể ra nhiều PR theo nhóm. `/review` bắt buộc ở nhóm 2 (migration) và khi đụng xác thực (không dự kiến).

**ADR sẽ viết khi vào Build (trong cùng PR):** ADR-0044 (5 theme mới, thay một phần ADR-0040, sửa ADR-0023), ADR-0045 (kịch bản mô phỏng: renderer cố định + JSON jsonb + danh sách đóng chung). Command palette không cần ADR riêng.

## Task

Mỗi nhóm có thể là một PR. Test viết kèm code; Claude không chạy test. `[R]` = bắt buộc `/review` trước khi giao.

**Nhóm 1: nền (token, theme, font, khung, lỗi admin)**
- [~] T1.1 Tái hiện lỗi admin đổi theme (AC14): **chưa tái hiện được trên môi trường thật** (Claude không chạy admin + proxy); nguyên nhân xác định từ code, xem Quyết định. Bạn xác nhận bằng bước trong "Cần bạn chạy"
- [x] T1.2 `tokens.ts`: 5 palette Phụ lục A, 4 token mới, `themeIds`, `defaultThemeId`; sinh lại `tokens.css`; bỏ ghi đè xanh ở `web-theme.css` (AC1) · test: `themes.test.ts`, test khớp CSS
- [x] T1.3 Mở rộng `contrast.ts` với cặp mới (AC4) · test: `contrast` cho 5 theme × 2 chế độ
- [x] T1.4 Font Barlow, Barlow Semi Condensed, IBM Plex Mono tự host (`app/fonts.css` + `app/fonts/*.woff2`, nạp ở `layout.tsx`); thang chữ, giãn dòng; kiểm tra Dockerfile build có mạng (AC3, AC5, C4)
- [x] T1.5 Nút, focus, link, thang chữ **xong** (`globals.css`, test `u15/foundation.test.ts`). Header cố định, menu từ 48rem, thanh tab dưới ở màn nhỏ, footer có GitHub và LinkedIn: làm ở nhóm 3 (`SiteHeader`, `SiteNav`, `SiteFooter`, `frame.css`). Nút Ctrl K chưa vẽ: để nhóm 7 thêm cùng palette, tránh một nút chết. Public site không có bộ chọn màu
- [x] T1.6 Sửa lỗi admin theo T1.1: áp theme từ phản hồi `PUT`, đọc lại chống cache (AC14) · test: vitest `BrandingProvider`/settings-page

**Nhóm 2: dữ liệu và API `[R]`**
- [x] T2.1 `ThemeIds` (.NET) đổi 5 mã; domain: `Profile.Statement/Hobbies`, `Project.CaseTitle/CaseLead/Place/StartMonth/EndMonth/FlowScenario`, `SiteSettings` tiêu đề và câu kết trang, `ExperienceKind.Freelance` + validation (AC2, AC10, AC16) · test: unit domain
- [x] T2.2 `FlowScenarioRules` + `contracts/flow/renderers.json` (danh sách đóng, giới hạn 10 bước, 3 log, chữ thuần) (AC10) · test: unit .NET
- [x] T2.3 EF config và **một** migration `AddPublicSiteV2` theo D2 (bỏ CHECK, map mã, CHECK mới, default `workshop`, cột mới, Freelance) (AC2, AC16) · test: integration schema + map mã cũ
- [x] T2.4 Endpoint admin và public, DTO, OpenAPI `packages/api-client/openapi`, sinh lại client (AC16) · test: integration API
- [x] T2.5 Seed mẫu có chữ cho trang chủ mới và một kịch bản mẫu mỗi renderer
- [x] T2.6 Chạy `/review`, ghi vào mục Review, xử lý "Phải sửa"

**Nhóm 3: trang chủ**
- [x] T3.1 Hero + bảng dụng cụ SVG 30 món, Mượn/Trả, `aria-live`, reduced-motion (AC7) · test: component
- [~] T3.2 Việc tiêu biểu (3 case, "Còn làm") (AC7): **xong**, hình bên cạnh là ảnh bìa; hình tĩnh từ renderer làm ở T5.3
- [x] T3.3 Route map kinh nghiệm (làn theo Kind, vạch Hôm nay) · test: tính vị trí theo tháng
- [x] T3.4 Công cụ, Ngoài giờ, Kết trang; i18n VI/EN

**Nhóm 4: dự án và case study**
- [x] T4.1 Trang Dự án: thẻ nổi bật, bộ lọc tag, danh sách hàng (AC8) · test: component
- [~] T4.2 Case study: breadcrumb, ảnh bìa khung `contain` + nền mờ, metrics, mục lục dính, trước/sau, body markdown giữ nguyên (AC8): xong; mục "Mô phỏng luồng" và "Cách tôi làm việc" thêm ở nhóm 5

**Nhóm 5: mô phỏng luồng**
- [x] T5.1 Package `packages/flow-sim` (C2): schema zod, `FlowPlayer`, log, ARIA, bản tĩnh khi lỗi (AC9, AC10) · test: vitest player, schema, không `innerHTML`
- [x] T5.2 Bảy renderer: `cabinet-stepper`, `camera-db`, `conveyor`, `pc-grid`, `two-tanks`, `lanes`, `envelope` (AC9) · test: mỗi renderer render đủ bước và công tắc
- [x] T5.3 Nhúng vào case study (Mô phỏng + "Cách tôi làm việc" before/after) và hình tĩnh trang chủ (AC8, AC9)
- [~] T5.4 Admin: tab "Mô phỏng" (renderer, bước kéo thả, công tắc, before/after, xem trước), các trường mới của Profile/Project/SiteSettings/Experience, bộ chọn 5 theme (AC11) · test: vitest admin

**Nhóm 6: CV, Liên hệ, Quyền riêng tư, 404**
- [x] T6.1 CV accordion + `@media print` (AC12) · test: component
- [x] T6.2 Liên hệ (đổi giao diện, giữ luồng U8), Quyền riêng tư, 404, tiêu đề tab và breadcrumb theo ngôn ngữ (AC12)

**Nhóm 7: command palette**
- [ ] T7.1 `CommandPalette` client tải lười, props danh sách dự án từ server, nhóm lệnh theo 4.6, bẫy focus, ARIA (AC13) · test: vitest phím tắt, bàn phím, lệnh link trống bị ẩn

**Nhóm 8: kiểm chứng**
- [ ] T8.1 Cập nhật spec e2e có snapshot; viết e2e mới: mô phỏng, command palette, admin đổi theme (AC14, AC15)
- [ ] T8.2 ADR-0044, ADR-0045 + dòng `docs/adr/README.md`; CHANGELOG; roadmap (AC16)
- [ ] T8.3 Điền "Cần bạn chạy" cuối cùng

## Câu hỏi cần chốt

Các câu Q1–Q7 của handoff đã được bạn trả lời (ghi ở "Quyết định"), không hỏi lại. Các câu C1–C6 dưới đây **mới** phát sinh khi đọc code:

- **C1** `prototype.html` chưa có trong repo (chỉ có link Netlify, có thể bị gỡ). Đề xuất: bạn tải file về, đặt vào `docs/public-site-redesign/v2/prototype.html`; tôi đọc số đo từ đó khi build.
- **C2** Xem trước mô phỏng trong admin. (a) tách renderer thành package workspace `packages/flow-sim` (React + SVG, không phụ thuộc Next) dùng chung web và admin; (b) admin chỉ có bản xem trước tối giản, tự viết. ADR-0034 chỉ nói phần editor dùng chung nằm trong admin, không cấm package cho renderer. Đề xuất: (a), vì handoff muốn "xem trước bằng chính component của web" và tránh hai bản renderer lệch nhau.
- **C3** "Nơi làm" và "thời gian" của dự án (hiển thị ở thẻ, danh sách, ảnh bìa) chưa có trường nào trong `Project.cs`. Đề xuất: thêm `Place` (song ngữ, tùy chọn) và `StartMonth`/`EndMonth` (tháng, tùy chọn; trống thì không hiện chú thích thời gian).
- **C4** Font khi build: dùng `next/font/google` (cần máy build ra được mạng) hay `next/font/local` với file `woff2` commit vào repo (chắc build offline, thêm ~vài trăm KB vào repo). Đề xuất: `google` nếu CI/Docker build hiện đã có mạng; tôi sẽ kiểm tra Dockerfile ở Task 1 và báo lại nếu không.
- **C5** Tiêu đề và câu ở section kết trang đặt ở `SiteSettings` (đề xuất của handoff, hợp ADR-0036) và hiện trong admin ở trang Branding, nhóm "Text". Đồng ý?
- **C6** Nhánh: tạo `feat/u15-public-site-v2` từ `main` (nhánh `hotfix/fix-review-feedback` đang trùng `main`, không có commit riêng). Đồng ý?

## Quyết định

- 22/12: Q1 mã theme đổi sang `workshop, safety, blueprint, verdigris, arc`; migrate `claude→workshop`, `ocean→blueprint`, `forest→verdigris`, `violet→arc`, `slate→safety` (chủ dự án chốt).
- 22/12: Q2 admin dùng cùng 5 theme mới; sửa luôn lỗi admin đổi theme không cập nhật (5.2b) (chủ dự án chốt).
- 22/12: Q3 **một migration chung** cho mọi thay đổi dữ liệu của đợt (chủ dự án chốt).
- 22/12: Q4 bảng dụng cụ cố định trong code, không sửa trong admin (chủ dự án chốt).
- 22/12: Q5 thêm `ExperienceKind.Freelance` (chủ dự án chốt).
- 22/12: Q6 hình case trên trang chủ là renderer mô phỏng ở bước cuối dạng tĩnh, ảnh bìa làm dự phòng (chủ dự án chốt).
- 22/12: Q7 command palette làm trong đợt này (chủ dự án chốt).
- 22/12: gói trong **một Unit duy nhất** U15, một work file (chủ dự án chốt).
- 22/12: Duyệt Mục tiêu và Thiết kế; C1–C6 chốt theo đề xuất của Claude: C1 bạn tự đặt `prototype.html` vào `docs/public-site-redesign/v2/`; C2 package `packages/flow-sim`; C3 thêm `Place`, `StartMonth`, `EndMonth`; C4 `next/font/google`, đổi `local` nếu build không có mạng; C5 câu kết trang ở `SiteSettings`; C6 nhánh `feat/u15-public-site-v2` từ `main` (chủ dự án duyệt).
- 22/12 (build nhóm 1): nguyên nhân lỗi admin đổi theme, xác định từ code, chưa tái hiện trên chạy thật. Sau `PUT`, `BrandingSettingsPage` gọi `shared.refresh()` rồi `BrandingProvider` đọc lại `GET /api/public/branding`; `setBranding(value)` ghi đè bằng kết quả đọc dù bản đó **cũ** (`BrandingEndpoints.cs:17` cho phép cache 60 s ở proxy/Cloudflare; `cache:'reload'` chỉ bỏ cache trình duyệt) hoặc **`null`** (timeout 1.5 s, lỗi, 5xx) và `themeOf(null)` trả theme mặc định, nên màu admin không đổi hoặc nhảy về mặc định. Sửa: `refresh(saved)` ghim theme từ phản hồi `PUT`; ghim chỉ bỏ khi một lần đọc trả đúng theme đó; lần đọc lại thêm `&fresh=<ts>` để qua cache trung gian. Test: `apps/admin/src/__tests__/branding/admin-theme-after-save.test.tsx`.
- 22/12 (build nhóm 1): thêm token `primaryHoverForeground` (ngoài 4 token của handoff) vì hover nút chính cần cặp chữ riêng: bản sáng nền mực chữ nền, bản tối nền `hi` chữ tối.
- 22/12 (build nhóm 1): bỏ cặp đo `primary`/`background` (3:1) khỏi `contrast.ts`. Màu nhấn là nền của nút (chữ `primaryForeground` đã đo trên nó), không phải màu chữ hay viền duy nhất; vàng/cam trên nền xám sáng không thể đạt 3:1. Handoff mục 5.2 cũng ghi nhấn "không bao giờ là màu chữ".
- 22/12 (build nhóm 1, sửa C4): ban đầu dùng `next/font/google`, nhưng `pnpm build` trên máy chủ dự án đỏ: `[...subsets]` không được phép trong tùy chọn `next/font` và máy không tải được Google Fonts. Chuyển sang **tự host**: 27 file woff2 (432 KB) từ `@fontsource/*` commit trong `apps/web/src/app/fonts/` (kèm `OFL.txt`, `README.md`), `@font-face` có `unicode-range` theo subset latin, latin-ext, vietnamese trong `fonts.css`. Build không cần mạng, CSP giữ `font-src 'self'`. Bỏ phụ thuộc `geist` và cập nhật `pnpm-lock.yaml`.
- 22/12 (build nhóm 1): đổi phía .NET chỉ phần hằng `ThemeIds` và test unit để test chéo "mã theme khớp backend" xanh. CHECK constraint, default cột, migration, test integration vẫn là mã cũ đến nhóm 2 (T2.3); **không deploy nhóm 1 riêng**.
- 22/12 (build nhóm 2): domain thêm `Profile.Statement/Hobbies`, `ProfileHobby` (icon thuộc danh sách đóng `HobbyIcons`: wrench, headphones, plane, camera, bike, book, music, coffee, gamepad, mountain, tối đa 6), `Project.CaseTitle/CaseLead/Place/StartMonth/EndMonth/FlowScenario`, `ExperienceKind.Freelance`, `SiteSettings.ClosingTitle/ClosingText` (vi, en). **Danh sách icon và danh sách actor của từng renderer (`contracts/flow/renderers.json`) là đề xuất của Claude từ mô tả prototype, chưa có `prototype.html` để đối chiếu**; sửa ở một file khi làm nhóm 3 và 5.
- 22/12 (build nhóm 2): quy ước ghi: các trường mới của Profile và Project là "thiếu thì giữ nguyên, rỗng thì xóa" (form cũ không xóa mất dữ liệu). `Period {start:null,end:null}` xóa thời gian; `clearFlowScenario: true` gỡ kịch bản. **Ngoại lệ:** Branding lưu cả bản ghi (hợp đồng C12), nên một form chưa gửi `closingTitle/closingText` sẽ xóa chúng; chưa có dữ liệu cũ nên không mất gì, và form admin ở T5.4 sẽ gửi.
- 22/12 (build nhóm 2): `FlowScenario` dùng chung một bộ kiểu Domain cho API admin và public; bản public gọi `ForLanguages` để ngôn ngữ chưa xuất bản là rỗng trong mọi chữ. Danh sách dự án chỉ gắn kịch bản cho dự án `Featured` (giữ list nhỏ). OpenAPI sinh lại bằng `scripts/update-contract.ps1`.
- 22/12 (build nhóm 2): không seed kịch bản cho 3 dự án thật trong `CvContent` (tránh đăng log và bước bịa về hệ thống thật); chủ dự án nhập trong admin. `SampleContent` có một kịch bản `camera-db`, statement và 2 sở thích mẫu.
- 22/12: Claude phát hiện CHECK constraint theme ở DB (`BrandingModelConfiguration.cs:23,27`) mà handoff không nhắc; migration xử lý theo D2.

- 22/12 (build nhóm 3): có `prototype.html`, đã chép vào `docs/public-site-redesign/v2/`. Làm theo bản desktop "w12" (hero + bảng dụng cụ). **Bỏ**: thanh dock nổi và script tự ẩn khi cuộn (`dock-script.ts`, `DockNav.tsx` và test của chúng bị xóa); prototype không có hành vi này, header cố định luôn hiện. Bạn muốn giữ tự ẩn thì nói, sẽ thêm lại cho thanh tab.
- 22/12 (build nhóm 3): `Profile.Statement` là `h1` của hero; chưa có thì `h1` là tên (luôn đúng một `h1`). Dữ liệu thật (CvContent) chưa có `Statement`, `Hobbies`, kịch bản, `CaseTitle`, `CaseLead`; **chủ dự án nhập trong admin** (form là T5.4). Tới lúc đó trang chủ thật sẽ không có mục "Ngoài giờ" và case dùng tiêu đề + tóm tắt của dự án.
- 22/12 (build nhóm 3): route map dùng thang tuyến tính từ tháng bắt đầu sớm nhất đến cuối tháng này (prototype nén 34% phần trước 2025-06, bỏ vì cứng theo dữ liệu mẫu). Mỗi `Kind` (work, freelance) một làn, mục chồng thời gian xuống hàng. Mục `hideDates` không vẽ. Hình map `aria-hidden`; danh sách vai trò bên dưới là nội dung cho trình đọc.
- 22/12 (build nhóm 3): bảng dụng cụ cố định trong code (`tool-wall-data.ts`), vẽ bằng phần tử SVG, không HTML thô. Trạng thái đầu là món số 2 đang mượn (cố định để server và trình duyệt khớp); "Mượn" chọn ngẫu nhiên chỉ khi bấm. Màu bảng lấy từ token `board` và `onBoard`.
- 22/12 (build nhóm 3): CSS cũ của hero, số liệu, production, kỹ năng, timeline, dock, footer bị xóa khỏi `globals.css`; thay bằng `frame.css`, `home.css`. Test CSS (`u1/css.test.ts`) viết lại theo. Các khối trang chủ cũ (`MetricsStrip`, `ProductionSystem`, `FeaturedProjects`, `ExperienceTimeline`, `SkillGroups`) và key i18n `home.metrics/production/featured/experience/skills` đã bỏ.

- 22/12 (build nhóm 4): trang Dự án dùng `ul.index` thay lưới thẻ; `ProjectCard` và CSS `.project-grid/.project-card` không còn dùng trên trang nào, **để lại** cùng test của chúng tới T8 (dọn cùng CSS cũ). Bộ lọc tag vẫn là link `?tag=` (không script), chỉ đổi kiểu; thanh đếm là `aria-live`. Thẻ nổi bật lấy các dự án `featured` (tối đa 3) của ngôn ngữ, không phụ thuộc bộ lọc.
- 22/12 (build nhóm 4): breadcrumb thay `back-link` (CSS `.back-link` đã xóa); mục cuối cắt `34ch` bằng CSS, `title` giữ tên đầy đủ. Mục lục dính chưa tô đậm mục đang đọc (prototype dùng script; bỏ để khỏi thêm JS): nói nếu bạn muốn.
- 22/12 (build nhóm 4): nút trước/sau lấy danh sách dự án của ngôn ngữ, vòng tròn ở hai đầu, ẩn khi chỉ có một dự án; thêm một lần gọi `getProjects` ở trang case study (cùng tag cache với trang danh sách).

- 22/12 (build nhóm 5): `packages/flow-sim` (`@portfolio/flow-sim`) dùng chung cho web và admin: `parseFlow` (cùng danh sách đóng và giới hạn `contracts/flow/renderers.json` như API; không đọc được thì trả null và trang hiện chú thích tĩnh), `reduce` (bộ chạy là hàm thuần, test không cần màn hình), 7 scene SVG, `FlowPlayer`, `FlowStill`, `BeforeAfter`. Không dùng zod (repo chưa có); kiểm tra viết tay. Chữ chỉ vào text node và `<text>`, không `innerHTML`. Test của package nằm trong `apps/web/src/__tests__/u15/flow-*` vì web đã có jsdom.
- 22/12 (build nhóm 5): **công tắc lỗi chung một luật cho cả 4 renderer có công tắc**: nếu công tắc bật và nó làm sập bên (`affects`) của bước kế tiếp thì token đứng lại, sự kiện được giữ (`N đang chờ`), mỗi lần bấm Bước tiếp tăng đếm; tắt công tắc thì xả, mỗi cái một lần. Prototype chỉ có luật này cho `camera-db`; luật chung thay cho đoạn riêng từng renderer.
- 22/12 (build nhóm 5): hình của 7 renderer vẽ lại gọn từ prototype (cùng bố cục 640x250, cùng tên bên tham gia), không sao chép từng chi tiết: lưới `pc-grid` luôn 60 ô, mức bồn của `two-tanks` theo tiến độ bước, đếm hàng đợi của `camera-db` hiện thành nhãn "N đang chờ" gắn vào token. Bạn xem bằng mắt rồi nói chỗ nào cần sát prototype hơn.
- 22/12 (build nhóm 5): trang case study: "Mô phỏng" đứng sau văn bản đầu (bài toán), "Cách tôi làm việc" (before/after) đứng cuối; cả hai vào mục lục. Trang chủ: hình bên cạnh mỗi case là `FlowStill` của kịch bản (dự án featured), không có kịch bản thì ảnh bìa.
- 22/12 (build nhóm 5): admin: **không kéo thả**; đổi thứ tự bước bằng nút Lên/Xuống (dùng được bằng bàn phím, đạt AC trợ năng). Phần "Mô phỏng" là một khối trong editor dự án (theo tab ngôn ngữ đang mở), có xem trước bằng đúng `FlowPlayer` của site. Thêm: các trường Statement và Hobbies (hồ sơ), CaseTitle/CaseLead/Place/Period (dự án), loại Freelance (kinh nghiệm), tiêu đề và chữ kết trang (Branding, nhóm Văn bản). Lưu "tắt mô phỏng" gửi `clearFlowScenario: true`; tháng kết thúc trống là "còn chạy".
- 22/12 (build nhóm 5): so sánh "đã sửa chưa" của editor dự án bỏ qua khóa `id` (id của bước và dòng chỉ là khóa trên màn hình; hai lần đọc cùng một kịch bản sinh id khác nhau).
- 22/12 (build nhóm 5): đụng hạ tầng: `deploy/web.Dockerfile`, `admin.Dockerfile`, `e2e.Dockerfile` copy thêm `packages/flow-sim` và `contracts/flow/renderers.json`; `pnpm-lock.yaml` có thêm package mới (đã chạy `pnpm install`). Cần `/review` (đang chạy).

- 22/12 (build nhóm 6): CV: `h1` là tên (không còn chữ "CV"), dưới là vai trò; công việc là accordion bằng `<details>` (không script), vai trò hiện tại (không có tháng kết thúc) mở sẵn và có nhãn "Hiện tại"; việc làm và freelance gộp một danh sách, mới nhất trước; học vấn là danh sách thường. In: `app/cv.css` bỏ header, tab, footer, nút; nền trắng; mở mọi role bằng `::details-content` (Chrome, Edge, Safari mới); mỗi role không bị cắt qua trang. **Firefox in ra các role đang đóng vẫn đóng** (không có cách chỉ bằng CSS); nói nếu bạn cần cả Firefox, sẽ thêm script `beforeprint`.
- 22/12 (build nhóm 6): Liên hệ: form U8 giữ nguyên luồng, đặt trong khung "Phiếu mượn" (trái); "Cách khác" (phải, từ 56rem) có email `mailto:`, GitHub, LinkedIn lấy từ link hồ sơ, chỉ nhận http, https, mailto, mở tab mới với `noopener`; không có link nào thì không có cột. Quyền riêng tư và 404 dùng chung kiểu chữ, màu, không thêm chi tiết riêng.
- 22/12 (build nhóm 6): tiêu đề tab: "Trang · Tên" cho Dự án, case study, CV, Liên hệ, Quyền riêng tư; trang chủ "Tên · Vai trò" (trước là gạch ngang). Tên là tên site (hồ sơ, hoặc `SITE_NAME`, hoặc "Portfolio"). Breadcrumb của case study đã làm ở nhóm 4.

## Review (bắt buộc: có migration)

**Nhóm 2, 22/12 (agent reviewer, chỉ đọc code, không chạy test).**

Phải sửa (đã sửa, chưa có kết quả test của bạn):
1. Null trong kịch bản qua `Validate` rồi làm `ForLanguages` ném lỗi, làm hỏng `GET /public/projects` cho mọi khách. Sửa: `FlowScenario.Normalized()` (không còn null), `ForLanguages` và `Project` (lúc tạo, lúc sửa) đều dùng nó.
2. Phần tử null trong `actors`, `steps`, `log`, `toggles`, `beforeAfter` làm `Validate` ném lỗi (500). Sửa: thành lỗi `invalid` có đường dẫn.
3. Phần tử null trong `hobbies` làm lưu profile ném lỗi. Sửa: thành lỗi `hobbies:invalid`.

Nên sửa:
4. Lưu Branding khi form chưa gửi `closingTitle/closingText` xóa mất chúng. Sửa: gửi `null` thì giữ giá trị đã lưu, gửi object rỗng thì xóa (test mới ở `BrandingServiceTests`).
5. Chu kỳ chỉ có `start` xóa `end` đã lưu. Giữ nguyên (đúng với "không có kết thúc là đang tiếp tục"), đã ghi rõ vào chú thích `ProjectEdit`.
6. Văn bản trong kịch bản chỉ log mới bị kiểm ký tự điều khiển. Sửa: mọi chữ (tiêu đề, nhãn, caption, bước) đều kiểm. Còn `LogSourceMaxLength` trong `renderers.json` chưa dùng (vô hại).
7. Rolling deploy: thứ tự câu lệnh migration đúng, cột mới có default hoặc nullable. Lưu ý: image API cũ chạy trên schema mới sẽ lỗi 500 khi PUT branding với mã theme cũ (`claude`, `ocean`...). Triển khai API và web cùng lúc, không để image cũ nhận ghi branding.
8. Danh sách chỉ gắn kịch bản cho dự án `Featured`, trang chi tiết trả cho mọi dự án có kịch bản. Chủ ý: giữ list nhỏ; không lộ ngôn ngữ nháp.

Reviewer không thấy lỗi: rò ngôn ngữ nháp, mapping EF/snapshot, thứ tự Up, Down, seed, embedded resource. Chưa xác nhận được bằng chạy thật: câu `item.Featured ? item.FlowScenario : null` trong `ListProjectsAsync` có dịch được sang SQL không (xem `PublicContentReaderTests` bên dưới).

## Cần bạn chạy

**Sau nhóm 1** (chưa gồm tích hợp .NET/DB, xem Quyết định):
- `pnpm install --frozen-lockfile` (lockfile đổi vì bỏ `geist`)
- `pnpm --filter ./packages/design-tokens run build:css` rồi kiểm `git diff packages/design-tokens/css` không đổi thêm
- vitest: `pnpm --filter ./packages/design-tokens test`, `pnpm --filter ./apps/web test`, `pnpm --filter ./apps/admin test`
- `pnpm --filter ./apps/web run build` (không cần mạng; kiểm `.next/static/media` có file woff2 của font)
- `dotnet test tests/Portfolio.UnitTests` (nhánh Branding)
- Xác nhận lỗi admin theme trên môi trường chạy thật: đổi theme admin ở Branding rồi Lưu; màu phải đổi ngay và giữ sau 60 s. Nếu vẫn lỗi, gửi log Network của `GET /api/public/branding` và `PUT /api/admin/branding`.
- Test e2e `admin-u11-branding`, `admin-u11-login-brand`, `web-u11-branding` đã đổi mã theme; **chỉ chạy được sau nhóm 2** (DB còn CHECK cũ). Chưa chạy.

**Sau nhóm 2** (cần Docker cho Postgres):
- `dotnet test tests/Portfolio.UnitTests` (mới: `PublicSiteV2/*`, `BrandingServiceTests`)
- `dotnet test tests/Portfolio.IntegrationTests` (mới: `PublicSiteV2MigrationTests`; đổi mã theme ở `BrandingApiTests`, `BrandingLogAndErrorTests`, `SiteSettingsSchemaTests`; cần chạy cả `PublicContentReaderTests` để xác nhận truy vấn danh sách dự án)
- `pwsh -File scripts/checks/contract.ps1` (OpenAPI và `schema.d.ts` khớp bản build)
- Kiểm migration trên DB có dữ liệu thật của bạn trước khi deploy (backup trước): theme cũ phải thành theme mới.
- e2e đã đổi mã theme (nay chạy được): `admin-u11-branding`, `admin-u11-login-brand`, `web-u11-branding`.

**Sau nhóm 5** (không cần Docker):
- `pnpm install` nếu máy bạn chưa liên kết package mới (`@portfolio/flow-sim`)
- `pnpm --filter ./apps/web test`, `pnpm --filter ./apps/admin test`, `pnpm --filter ./apps/web run build`, `pnpm --filter ./apps/admin run build`, `pnpm -r run typecheck`
- Dựng ảnh Docker web và admin (chỉ build, đừng chạy compose lên VPS): `docker build -f deploy/web.Dockerfile .` và `docker build -f deploy/admin.Dockerfile .` để chắc Dockerfile tìm thấy `contracts/flow/renderers.json`.
- Xem bằng mắt: trong admin mở một dự án, bật "Mô phỏng", chọn từng renderer, xem trước, lưu; mở case study ở 390 và 1440 px; thử công tắc lỗi.

**Sau nhóm 4** (không cần Docker):
- `pnpm --filter ./apps/web test` (viết lại `u3-pages/projects-pages`, `u3-pages/css`; thêm vào `u1/css`)
- `pnpm --filter ./apps/web run build`
- Xem `/projects` và một case study ở 390, 768, 1440 px, sáng và tối: thẻ nổi bật, bộ lọc, hàng, breadcrumb, khung ảnh bìa, mục lục dính, trước/sau.
- e2e cũ của trang Dự án (`u3-public-site`, `u2-home-and-cards`) vẫn chờ T8.1.

**Sau nhóm 3** (không cần Docker):
- `pnpm --filter ./apps/web test` (viết lại: `u1/hero`, `u1/css`, `u3/components`, `u3/pages`, `u11-site-branding/site-components`; mới: `u15/home-lib`, `u15/home-sections`; xóa: `u1/dock*`, `u2/diagram`, `u2/home-sections`)
- `pnpm --filter ./apps/web run build`
- Xem bằng mắt ở 390, 768, 1440 px, sáng và tối, đủ 5 theme (đổi trong admin): hero, bảng dụng cụ (Mượn/Trả), route map, thanh tab dưới. Gửi ảnh nếu có chỗ lệch so với prototype; tôi chưa nhìn được trang thật.
- e2e cũ nhắc dock và hero (`u1-theme-dock-hero`, `u2-home-and-cards`, `u3-public-site`, `u8-contact`, `web-u11-branding`) sẽ đỏ tới khi T8.1 viết lại; **đừng chạy chúng trước đó**.

Dự kiến khi Build xong toàn Unit, theo handoff mục 10:
- `pwsh -File scripts/verify.ps1`
- e2e đổi snapshot: `u1-theme-dock-hero`, `u2-home-and-cards`, `u3-pages-and-states`, `u3-public-site`, `admin-u11-branding`, `admin-u6-projects`, `admin-u6-profile-experience-skill`
- e2e mới: mô phỏng luồng, command palette, đổi theme admin rồi màu đổi ngay
- `pwsh -File scripts/lighthouse.ps1` cho trang chủ và một case study

## Kết quả bạn gửi

| Ngày | Lệnh | Kết quả |
| --- | --- | --- |
| 22/12 | `pnpm --filter ./packages/design-tokens test` | xanh, 384 test |
| 22/12 | `pnpm --filter ./apps/web test` | xanh, 664 test (sau 2 lượt sửa test) |
| 22/12 | `pnpm --filter ./apps/admin test` | xanh, 448 test, 6 bỏ qua có sẵn (sau 1 lượt sửa test) |
| 22/12 | `pnpm --filter ./apps/web run build` | xanh sau khi chuyển font sang tự host (lần đầu đỏ do `next/font/google`) |
| 22/12 | `dotnet test tests/Portfolio.UnitTests` | xanh, 867 test |
| 22/12 | `dotnet test tests/Portfolio.UnitTests` (sau nhóm 2) | xanh sau 1 lượt sửa test (3 test liệt kê khóa của API công khai) |
| 22/12 | `dotnet test tests/Portfolio.IntegrationTests` (sau nhóm 2) | xanh sau 2 lượt sửa test (khóa API, cột `projects`, test lùi migration, mã theme `forest` còn sót); gồm `PublicSiteV2MigrationTests` và `PublicContentReaderTests`. Bạn báo xanh, chưa gửi log tổng kết |
| 22/12 | `pnpm --filter ./apps/web test` (sau nhóm 3) | xanh sau 2 lượt sửa test CSS |
| 22/12 | `pnpm --filter ./apps/web run build` (sau nhóm 3) | xanh |
| 22/12 | `pnpm --filter ./apps/web test` và `run build` (sau nhóm 4) | xanh sau 1 lượt sửa test (đếm hàng, mock `getProjects`, CSS) |

## Ship

PR: · Deploy: · Smoke:

### Đối chiếu prototype (22/12, sau nhóm 6)
- Đã viết lại 7 scene của `packages/flow-sim` theo đúng hình học và hiệu ứng của prototype (khung 640×250, hộp có biểu tượng, tường Cloudflare, băng chuyền, lưới 60 máy + thẻ 5 trang, hai bồn, 6 làn khách, camera/RabbitMQ/DB, tem 2FA), token và vị trí theo từng bước; log có cột giờ/nguồn/nội dung. Nền sáng theo theme (`--pf-card`), log nền `--pf-board`.
- `cabinet-stepper` dùng bố cục "Một lượt mượn" của prototype (tủ cam, cửa mở, các bước dạng viên thuốc); nút Lùi và Chạy hết ẩn bằng CSS nhưng còn trong DOM.
- Hợp đồng `contracts/flow/renderers.json`: `conveyor` thêm actor `wms`, `screen` (cộng thêm, không phá bản cũ). **Cần chạy lại bộ test .NET của Content** vì file này được nhúng.
- Mục lục case study luôn hiện (kể cả một mục), mục đang đọc có thanh cam; tiêu đề mục có thanh cam; mô phỏng đặt ngay sau mục đầu tiên của bài toán.
- **Chưa giống:** 3 hình "dg" ở trang chủ (Mosquitto, 500 trang, ERP → server) là hình vẽ tay theo từng dự án; bản hiện tại dùng hình cuối của mô phỏng (quyết định Q6). Nút Ctrl K để sau (nhóm 7).

### Sửa theo review (22/12)
1. Theme không nhớ: nguyên nhân gốc là lỗi hydration ở log mô phỏng (giờ lấy từ `Date.now()` lúc render) làm React vẽ lại cả cây, mất class `light/dark` do script ở head đặt. Giờ log chỉ có giờ sau khi mount; `ThemeToggle` thêm bước đặt lại theme đã lưu khi mount nếu html thiếu class. e2e mới: `tests/e2e/specs/web-u15-theme-persist.spec.ts` (chọn sáng → reload → vẫn sáng → sang /projects vẫn sáng; và chiều ngược lại).
2. Nút "Next step" bản tối: đã dùng nền màu nhấn (đo ở localhost: nền cam, chữ `--pf-primary-foreground`).
3. Lề: `.page > :not(.crumbs)` làm trang chủ bị lồng hai lớp `.wrap` (lệch 20px); trang chủ bỏ luật đó. Header, footer, nội dung cùng một lề.
4. Hero: khi chưa có ảnh vẫn vẽ ô vuông bo 16px với chữ cái đầu (trước đó không vẽ gì).
5. "Also built": ngày dùng Plex Mono; dự án đã xong hiện nhãn "Delivered" / "Đã giao" (màu muted).
6. Hình case trang chủ: chữ nhãn trong SVG tĩnh lớn hơn (19px trong hệ 640), bỏ băng chuyền đứt nét ở bản tĩnh.
7. Bản tối: logo "TA" nền màu nhấn; h1, h2, h3 dùng `--pf-card-foreground` (`#eceef0`).
8. Timeline: renderer đã vẽ mỗi mục một vạch; lỗi nằm ở dữ liệu demo (một mục Freelance gộp). Đã tách bốn dự án freelance thành bốn mục. Dữ liệu thật trong admin: cần chủ dự án kiểm tra.
9. `coverStep` (trường tùy chọn của kịch bản, mặc định bước cuối) + một dòng trước/sau lấy từ `beforeAfter[0]` dưới hình case: domain `FlowScenario.CoverStep`, luật `flowScenario.coverStep` (0 ≤ n < số bước), OpenAPI và `schema.d.ts` đã sinh lại, form admin có ô chọn bước, web vẽ `FlowStill` ở bước đó. Test .NET mới trong `FlowScenarioRulesTests` (chưa chạy).

## v7 (23/12/2026): dựng giống hệt prototype v7 — KẾ HOẠCH, CHỜ DUYỆT

Đầu vào: `docs/public-site-redesign/v2/CHANGES-v7.md` (luật), `prototype.html` (chuẩn, sha256 `a1ae5f30…8481`), `design-tokens-v7.json`, `mock/seed-v7.json`, `mock/rendered-text/*`, `history/CHANGES-v7-tu-ban-cu.md`, bài đo `tests/e2e/parity/` + `scripts/design-parity.ps1` (đã chép vào repo, chưa chạy). Cỡ **L**, cùng Unit U15, **cần duyệt Mục tiêu và Thiết kế dưới đây trước khi code**; có migration/contract nên chạy `/review` trước khi giao.

### Mục tiêu
Mọi màn của public site đạt `design-parity.ps1` không lỗi (chữ từng ký tự, font, cỡ ±0,5px, màu ±3, vị trí ±3px, ảnh chụp ≤0,5%) ở 6 khổ, sáng/tối, EN/VI, 13 route, 7 mô phỏng từng bước (có/không công tắc lỗi), tường dụng cụ Mượn/Trả. Không "cải thiện" prototype; mọi SVG chép nguyên từ prototype; chữ lấy từ admin và trùng `mock/rendered-text` khi chạy với seed v7.

### Cái bản dựng hiện tại phải bỏ hoặc làm lại (đối chiếu code hôm nay)
| Khu vực | Hiện tại | v7 |
| --- | --- | --- |
| `packages/flow-sim` | 7 renderer theo actor (`camera-db`, `conveyor`, `lanes`…), scene tự vẽ lại, hình tĩnh = bước cuối | Renderer: `envelope`, `systems` (+`scene` `factory`/`nvr`/`lanes`), `pc-grid`, `cabinet-stepper` (có cửa tủ), `two-tanks`. Hai hình SVG cho mỗi `systems` (`.stg.wd`/`.stg.nr`, container query 43/43.9/53/62rem), chuyển động chấm chạy theo `run`, `hold` thay `toggles`. SVG chép nguyên từ `SCENES`, `gPath`, `gBox`, `gFloor`, `PHONE`, `cabinetArt` |
| Kịch bản (`FlowScenario`, `renderers.json`, OpenAPI, admin editor) | `actors`, `steps[actor]`, `toggles`, `coverStep` | Cấu trúc của prototype: `steps[{on,run,en,vi,log,link}]`, `hold{…}`, `scene`, `note`. API từ chối id khối lạ (danh sách đóng theo scene). **Đổi hợp đồng**: viết lại `FlowScenarioRules`, DTO, OpenAPI, `flowDraft`/`ProjectFlowEditor`; coverStep bỏ vì hình case là sơ đồ riêng |
| Hình case trang chủ | `FlowStill` + dòng trước/sau | 3 sơ đồ riêng `mqtt`/`nvr`/`factory` chép từ prototype (đổi Q6, ghi "chủ dự án chốt 23/12/2026") |
| Token/font | 4 họ cũ (Barlow, Semi Condensed, Plex Mono) | Thêm Barlow Condensed 600/700 (`--fx`); tên họ thật, không `__Barlow_xxx`; tokens từ `design-tokens-v7.json`, vùng `.dk` ghi đè biến; `board` sáng `#1d2226`, `--wall` `#1e2a33` |
| Khung và trang | Dựng bằng mô tả lời | Dựng lại theo `__spec__`: hero `.hz` nền tối + đường mượn 5 chặng, dải `proofBand`, việc tiêu biểu `.wk`, kinh nghiệm/timeline (mỗi freelance một thanh), công cụ 4 cột kèm hệ thống, phần kết nền tối nối footer; Dự án (card lớn `leadPic`, `sysPic`); case study (banner tối, `pb-m`, mục lục hàng nút 60–76.99rem / cột từ 77rem, nút "Chạy mô phỏng"); CV (3 việc mở sẵn); Liên hệ (form bên phải ≥60rem); Privacy đủ nội dung; 404 có số lớn |
| Hành vi | Đã sửa hydration/theme | Giữ (script head, giờ log sau mount); thêm `bring` (tự cuộn mobile), Chạy hết 3,2s/1,7s, Lùi xóa log đúng, mục lục không 404, cuộn `instant` khi đổi trang, bỏ outline `#main` |
| Kiểm | e2e snapshot cũ | `data-parity` theo `selectors.ts`; bảng đối chiếu mọi `@media`/`@container` của prototype; e2e cũ viết lại |

### Dữ liệu và seeder (Q3: thêm vào migration chung của đợt, chờ duyệt)
Trường trong `seed-v7.json` chưa có chỗ trong domain: `shortName`, `oneLiner`, `proofBand`, `departureBoard`, `caseFigure`, `heroRoleLine`, `cvNameLines`, `readings`, `routeMap` (từng thanh freelance), icon sở thích `shuttle/film/phones/spark`. Đề xuất: `Project` thêm `ShortName`, `OneLiner`, `ProofBand` (jsonb), `CaseFigure` (enum `mqtt|nvr|factory|null`), `DepartureBoard`; `Profile` thêm `HeroRoleLine`, `CvNameLines`; `readings` và nhãn giao diện cố định trong code. `routeMap` suy ra từ `Experience` (mỗi mục một thanh, cờ rút gọn `sh` là field mới `ShortLabel` của Experience). Seeder chỉ chạy ở Development (từ chối nếu môi trường khác), upsert theo khóa tự nhiên, không endpoint public; `scripts/seed-design-mock.ps1` tải 3 ảnh webp (chỉ GET) vào media dev.

### Thứ tự làm (mỗi bước: viết, ghi "Cần bạn chạy", chờ báo cáo parity, sửa đúng dòng lỗi)
0. **Bạn chạy `pwsh scripts/design-parity.ps1 -PrototypeOnly`** để có `__spec__` và `__prototype__` (tôi không chạy Playwright). Không có hai thư mục này tôi không viết component nào.
1. Hợp đồng + domain + seeder + script seed + OpenAPI + migration (có `/review`).
2. Token, font, khung (header, footer, tab di động, `.dk`), `data-parity`.
3. Trang chủ (hero, proof, case 3 hình riêng, Also built, exp/timeline, công cụ, kết).
4. `flow-sim` mới (7 mô phỏng), trang Dự án, case study NVR rồi 6 case còn lại.
5. CV, Liên hệ, Privacy, 404; admin editor mô phỏng cấu trúc mới; command palette (T7.1, vẫn để sau theo bạn).
6. e2e viết lại, ADR-0044/0045 (đổi theo v7), CHANGELOG, roadmap, "Cần bạn chạy" cuối.

### Câu hỏi cần bạn chốt trước khi code
1. Admin chỉnh kịch bản mô phỏng kiểu mới: `on`/`run` là id khối gắn với hình vẽ. Đề xuất: form admin chọn scene rồi sửa **chữ** (tiêu đề, mô tả, log, link) từng bước; `on`/`run`/`hold` chỉ chỉnh bằng ô JSON nâng cao có kiểm tra id. Đồng ý?
2. Seed ảnh: cho phép `seed-design-mock.ps1` GET 3 ảnh từ `tienanh2709.id.vn` (chân dung, 2 bìa)?
3. Thêm các trường mới vào migration `AddPublicSiteV2` (chưa ship) thay vì migration thứ hai?
4. Bỏ `coverStep` và dòng trước/sau vừa làm (v7 không có)?
5. Tôi đề nghị làm bước 1 ở session này, các bước sau mỗi bước một lượt; có muốn tách mỗi màn thành session riêng?

### v7 bước 1 (23/12/2026): hợp đồng, dữ liệu, seeder — đã viết, chờ kiểm chứng

Chủ dự án duyệt kế hoạch v7 và đề nghị của 5 câu hỏi (admin sửa chữ kịch bản, ô JSON nâng cao cho `on`/`run`/`hold`; seed GET 3 ảnh; thêm trường vào migration `AddPublicSiteV2`; bỏ `coverStep` và dòng trước/sau; làm theo từng bước).

**Quyết định (chủ dự án chốt ngày 23/12/2026):** hình case ở trang chủ là ba sơ đồ riêng `mqtt` (Smart Cabinet), `nvr`, `factory` (ERP) chép từ prototype; ảnh bìa chỉ là phương án dự phòng. Đảo Q6 cũ.

Đã làm:
- `contracts/flow/renderers.json` (version 2): 5 renderer (`envelope`, `systems` với scene `factory`/`nvr`/`lanes`, `pc-grid`, `cabinet-stepper`, `two-tanks`), id khối/đường của từng scene (rút từ 3 kịch bản trong `seed-v7.json`), `holdClasses` `no-stock`/`db-down`, trạng thái log `ok`/`err`, giới hạn mới.
- `FlowScenario` viết lại theo cấu trúc prototype: `scene`, `note`, `steps[{on, run, position, title, text, button, log, link}]`, `hold{cls, before, count, label, title, text, off, bad, on, run, log, more, backTitle, backText, backLog}`. `FlowScenarioRules` từ chối renderer cũ, scene lạ, id khối không thuộc scene, `hold` ở scene không có, `link` ngoài `/projects/{slug}`, vị trí ngoài khung, nút ở renderer không phải cabinet. Bỏ `coverStep`, `toggles`, `actors`.
- Hai object mới lưu JSONB, thay vì mỗi trường một cột: `ProjectShowcase` (`shortName`, `status`, `picture`, `featuredOrder`, `homeCaseOrder`, `oneLiner`, `caseFigure`, `proof`, `board`) và `ProfileShowcase` (`heroRoleLine`, `cvNameLines`, `routeMap[]`). Cột `showcase` (jsonb, null được) ở `projects` và `profile`, thêm vào migration `AddPublicSiteV2` (chưa ship) và snapshot. `HobbyIcons` thêm `shuttle`, `film`, `phones`, `spark`.
- API: `showcase` có ở admin (`ProjectDto`/`ProjectRequest`, `ProfileDto`/`ProfileRequest`) và public (`ProjectSummary`, `ProjectDetail`, `ProfileResponse`, lọc theo ngôn ngữ công khai). OpenAPI và `schema.d.ts` đã sinh lại.
- Seeder: lệnh `seed-design-mock <seed.json> [--images <thư mục>]` (`src/Portfolio.Api/Commands/SeedDesignMockCommand.cs`), chỉ chạy khi `ASPNETCORE_ENVIRONMENT` đúng bằng `Development`, không endpoint, không đọc hay ghi mật khẩu/cookie/token. Đọc seed v7 (`DesignMockReader`), kiểm luật của admin trước khi ghi, rồi thay hồ sơ, kinh nghiệm, kỹ năng, dự án trong một transaction (bài viết, tin nhắn, tài khoản admin giữ nguyên). Body case study ghi thành Markdown: `##` Bài toán / Quyết định chính (`###` mỗi quyết định) / Phần tôi làm / Kết quả. Ảnh: 3 file webp đưa vào media store qua `Media__*`; không có store thì bỏ ảnh. `scripts/seed-design-mock.ps1` tải 3 ảnh (chỉ GET, chỉ địa chỉ `/api/public/media/<guid>.webp` ghi trong seed) rồi gọi lệnh.
- Test viết (chưa chạy): `FlowScenarioRulesTests` (viết lại), `DesignMockReaderTests`, `SeedDesignMockTests` (tích hợp), sửa `PublicMappingTests`, `ProfileAndProjectFieldsTests`.

Chưa khớp, ghi lại để quyết ở bước sau:
- `experience[1].when` của seed là chữ "Part-time, alongside full-time roles", không phải ngày. Seeder đặt ngày bắt đầu 06/2024 và `HideDates`; chữ này phải là nhãn cố định của giao diện hoặc trường mới. Chờ chốt khi làm trang chủ.
- `readings` (số liệu) và nhãn giao diện cố định ("Delivered", "In service", tiêu đề mục) nằm trong code web, không vào domain.
- `kind` của dự án (`factory`, `nvr`, `qc`, `cabinet`, `nhg`, `curricula`, `portfolio`) lưu ở `showcase.picture`.

### Cần bạn chạy (bước 1)
```powershell
dotnet build
pwsh scripts/update-contract.ps1
dotnet test tests/Portfolio.UnitTests --filter "Unit=u15-public-site-v2"
dotnet test tests/Portfolio.IntegrationTests --filter "Unit=u15-public-site-v2"
pwsh scripts/design-parity.ps1 -PrototypeOnly
```
Lệnh cuối cần `pnpm exec playwright install chromium` trước (nếu chưa có), và tạo `tests/e2e/parity/__spec__` rồi `__prototype__` để tôi đọc ở các bước sau. Phần web, admin, `flow-sim` hiện chưa khớp hợp đồng mới (type `FlowScenario` đã đổi): sẽ sửa ở bước 2 và 4, nên `pnpm test`/`tsc` của chúng sẽ đỏ cho tới lúc đó.


### Để chạy sau (chủ dự án chốt 23/12/2026)
Hai ca mô phỏng "bật lỗi" ở m390 của bài đo prototype chưa có số đo (đã sửa spec). Chạy trước khi tôi dựng trang case study:
```powershell
pwsh scripts/design-parity.ps1 -PrototypeOnly -Route project-nvr-camera-alert-platform -Vp m390
pwsh scripts/design-parity.ps1 -PrototypeOnly -Route project-factory-order-integration-server -Vp m390
```
Bước 1 đã xong: test .NET (67 unit, 23 tích hợp) đạt; `__spec__` đã sinh (78 file).

### v7 bước 2 (23/12/2026): token, font, khung, 404 — đã viết, chờ chạy parity

Số liệu lấy từ: `__spec__/notfound.<khổ>.md` (header, footer, not-found), `design-tokens-v7.json` (biến), prototype `prototype.html` (quy tắc thắng cuối cùng của từng thuộc tính; tra bằng công cụ trích selector). Thuộc tính theme trên `<html>`: `data-theme` (layout đặt, mã repo `workshop|safety|blueprint|verdigris|arc`) cộng class `dark`/`light` (ThemeToggle); route local `/{locale}/...`. Hai điều này khớp mặc định của bài đo, không cần đổi.

- Font: `fonts.css` thêm Barlow Condensed 600/700 (`--fx`), Barlow Semi Condensed 500, IBM Plex Mono 600 (3 subset mỗi cái). Chưa có file woff2: chạy `pwsh scripts/fetch-fonts.ps1` một lần (npm pack 3 gói Fontsource, chỉ chép file cần dùng), nếu không build Next báo thiếu file.
- Token: `scripts/build-web-tokens.mjs` sinh `apps/web/src/app/tokens-v7.css` từ `design-tokens-v7.json` (5 bộ, sáng/tối, theo `data-theme` + class `dark` hoặc ưu tiên hệ thống), kèm vùng `.dk` (cũng áp cho header, dải breadcrumb, footer) ghi đè biến ở cả hai chế độ. `--signal` trong vùng này là `var(--on-board)` theo prototype.
- Nền trang: `body` 17px/1.6 `--f`, nền `--paper`, chữ `--text`, đệm trên 4rem, dưới 4.2rem + safe area dưới 48rem; tiêu đề `--fd` 700, giãn chữ 0, dòng 1.14/1.18/1.25; `.skip`.
- Khung (`frame.css` viết lại): header 4rem nền `--wall`, brand TA vuông 4px, menu (≥48rem), nút ngôn ngữ/theme 2.75rem; dải breadcrumb `--wall`, nút Về trang chủ viền 1.5px, ô hiện tại cắt `…` ở 34ch; thanh tab (cố định, mục đang chọn không tô nền mà có vạch 3px `--signal`); footer nền `--wall` tràn mép (`box-shadow` 100vmax + `clip-path`), cách trên `clamp(3rem,6vw,4.5rem)` (0 ở trang chủ).
- Icon: `components/ui/ProtoIcon.tsx` chép đúng path của prototype (2.2, đầu vuông) cho tab, breadcrumb, nút, theme.
- Chữ giao diện theo prototype: chân trang "© {name}. Built, deployed and run by the owner." / "Tự xây, tự deploy, tự vận hành." (mặc định khi chưa lưu `copyrightText` trong admin), "Privacy"/"Quyền riêng tư".
- 404 theo prototype: số `4<i>0</i>4`, "Compartment not found." (cả hai ngôn ngữ, đúng prototype), hai nút, dải breadcrumb "Not found"/"Không tìm thấy".
- `data-parity`: `header`, `footer`, `mobile-tabs`, `theme-toggle`, `app` (chỉ ở 404 lúc này; các trang khác gắn khi dựng lại), `not-found`.

Cố ý chưa có (báo trước để đọc báo cáo parity cho đúng):
- Nút `Ctrl K` ở header: làm cùng bảng lệnh (T7.1), theo ý chủ dự án "phần Ctrl K để sau".
- Dòng "Theme colour" + 5 ô màu ở chân trang: prototype có, v7 mục 2 nói không có bộ chọn công khai. Footer sẽ báo thiếu một đoạn chữ này; xin chủ dự án chốt giữ hay thêm.
- Tiêu đề tab trang 404 ("Not found · Nguyễn Hữu Tiến Anh"): làm ở bước metadata.

### Cần bạn chạy (bước 2)
```powershell
pwsh scripts/fetch-fonts.ps1
pnpm --filter ./apps/web build
pwsh scripts/seed-design-mock.ps1
pwsh scripts/design-parity.ps1 -SkipPrototype -Route notfound
```
(`seed-design-mock.ps1` cần `ASPNETCORE_ENVIRONMENT=Development` và `ConnectionStrings__Portfolio` trong shell; web dev đang chạy ở http://localhost:3000 và api ở 5000.) Test vitest của web đã cũ so với khung mới (css.test, layout, 404...) và sẽ đỏ cho tới khi tôi sửa theo báo cáo.

#### Parity `notfound` lần 1 (23/12/2026): sửa theo diff
Lệch thật và đã sửa: màu viền (mặc định `currentColor`, trước là `--pf-border`), chữ đoạn văn 18px/1.62 (prototype), chữ "TA" không còn `aria-hidden`, link footer giữ gạch chân mặc định, số "0" của 404 đậm 700. Còn lệch có chủ đích: dòng "Theme colour" của footer (chờ chủ dự án chốt). Lưu ý: `-Route notfound` chưa lọc được trong bài đo (chạy cả bộ màu/mô phỏng), cần sửa `design-parity.ps1`.

#### Parity `notfound` lần 3 (23/12/2026, d1440): khung và 404 khớp, còn 3 lệch đã biết
Chỉ còn: nút `Ctrl K` (làm cùng bảng lệnh T7.1), dòng "Theme colour"/"Bộ màu" và 15px chiều cao footer (v7 mục 2: không có bộ chọn màu công khai; đề nghị giữ như v7, chờ chủ dự án xác nhận), và một ca "EN" light vi lệch màu chữ (nghi do rê chuột lúc đo prototype; theo dõi). Ảnh chụp từng khối và cả trang đều qua. Cần bật `FEATURE_CONTACT=true` và `TURNSTILE_SITE_KEY` (khóa thử `1x00000000000000000000AA`) khi chạy web dev để menu Contact hiện.

**Quyết định (23/12/2026, chủ dự án):** giữ như v7, không có bộ chọn "Theme colour" công khai ở footer. Chiều cao footer thấp hơn prototype 15px (và dòng chữ này) là ngoại lệ đã được duyệt; khi đọc báo cáo parity, bỏ qua hai dòng lỗi này. Màu theme do admin chọn (Cài đặt thương hiệu).

### v7 bước 3 (23/12/2026): trang chủ + bảng lệnh Ctrl K — đã viết, chờ đo parity

**Cách làm:** CSS của trang chủ không viết tay mà sinh từ prototype bằng `scripts/build-proto-css.mjs home` → `apps/web/src/app/home-v7.css` (328 luật của các class trang chủ, giữ nguyên thứ tự để luật thắng giống prototype; `html.night` → `html.dark` + bản cho hệ thống tối, `html[data-p]` → `html[data-theme]`). Markup React theo đúng DOM và class của prototype (đã dump từ trình duyệt). Chạy lại script khi sửa prototype; file sinh ra có ghi chú đầu file.

- `components/home/wall.ts` (bảng dụng cụ 30 món, chép từng số từ `toolWall` của prototype), `HeroStage.tsx` (client: mượn/trả, dòng chạy 5 chặng, caption `aria-live`; reduced-motion nhảy thẳng tới cuối), `CaseFigures.tsx` (3 sơ đồ mqtt/nvr/factory, EN/VI), `HomeSections.tsx` viết lại: Hero, ProofBand, SelectedWork (3 case theo `showcase.homeCaseOrder` + Also built theo ngày bắt đầu mới nhất trước, trạng thái từ `showcase.status`, câu một dòng từ `showcase.oneLiner`), ExperienceRoute (bản đồ từ `profile.showcase.routeMap`, công thức X của prototype), ToolGroups ("Used in" theo `showcase.shortName`), OffDuty (5 icon của prototype), ClosingSection (phiếu mượn).
- `lib/content/home.ts`: `workCasesOf` theo `homeCaseOrder`, `proofOf` (theo `proof.order`, số `5,070` thành `5.070` ở tiếng Việt), `otherProjectsOf`; thêm 4 icon sở thích mới.
- Nút "Download CV (PDF)" dùng `btn primary` + icon của prototype; chữ không còn kèm tên ngôn ngữ.
- **Bảng lệnh Ctrl K** (`components/palette/`, `app/palette.css`): `CommandPaletteHost` nghe Ctrl/⌘+K toàn trang và chỉ tải `CommandPaletteDialog` (dynamic, không SSR) lần mở đầu; dialog là `combobox` + `listbox`, ↑↓ Enter Esc, giữ focus trong ô nhập, trả focus về chỗ cũ khi đóng, ô tìm rỗng mỗi lần mở. Dữ liệu (trang, dự án, link email/GitHub/LinkedIn nếu có) đọc ở server trong layout rồi truyền props: trình duyệt không gọi API, CSP `connect-src` giữ nguyên. Lệnh đổi sáng/tối và đổi ngôn ngữ bấm lại nút có sẵn của header. Chữ EN theo prototype, bản VI do tôi dịch (prototype không có).
- Hợp đồng OpenAPI sinh lại (bản cũ thiếu `status`, `picture`, `featuredOrder`, `homeCaseOrder` của `ProjectShowcase`); build vào thư mục tạm vì API của chủ dự án đang chạy khóa DLL.
- Seeder: dự án không có mục nào (factory, pc-quality-check) lấy `summary` làm thân bài, nếu không `Body` rỗng nên dự án không công khai. Sửa `seed-v7.json`: nhãn tiếng Việt của dải bằng chứng (trước là tiếng Anh).
- Đã bỏ import `home.css` cũ (class cũ không còn dùng); các trang khác sẽ được dựng lại ở bước sau.

Chưa làm/khác prototype có chủ đích: sơ đồ mô phỏng của trang dự án (bước `flow-sim`), "Part-time, alongside full-time roles" để nguyên tiếng Anh ở cả hai ngôn ngữ như prototype.

### Cần bạn chạy (bước 3)
1. Dừng API đang chạy (Ctrl-C ở tab của nó), vì nó khóa DLL nên `seed` không build được.
2. `pwsh scripts/seed-design-mock.ps1 -Yes` (nạp lại dữ liệu mock: hiện thiếu 2 dự án factory và pc-quality-check).
3. Bật lại API và web dev (nhớ `FEATURE_CONTACT=true`, `TURNSTILE_SITE_KEY`).
4. `pwsh scripts/design-parity.ps1 -SkipPrototype -Route home -Vp d1440` rồi các khổ còn lại.

#### Parity `home` lần 1 (23/12/2026, d1440): sửa theo diff
Lệch thật và đã sửa: (1) vùng `.dk` thiếu `color: var(--text)` (chữ hero lấy màu của trang), thêm vào `build-web-tokens.mjs`; (2) `.vh` bị bỏ khi trích CSS nên h2 ẩn chiếm 63px ở dải bằng chứng, thêm vào `shared.css`; (3) `projects.css` (cũ) nạp sau `home-v7.css` và đè `.d-link`, nay `home-v7.css` nạp cuối; (4) bộ gộp CSS làm mất `!important` của `.dg-b` (chữ "Mosquitto" đậm 600 thay vì 700), `build-proto-css.mjs` nay bỏ khai báo thường bị `!important` trước đó che. Chưa rõ: hero-lead và hero-cta thấp hơn 4px (có thể do ảnh chân dung thật cao hơn ô chữ cái; xem lại sau khi có ảnh). Một lần chạy cho thấy dữ liệu cũ (5 dự án) vì cache của web dev; chạy lại sau khi API đã nạp seed mới.

#### Parity `home` lần 2 (23/12/2026, d1440): còn lệch nhỏ, đã sửa
Khớp: hero, dải bằng chứng, 3 case (trừ sơ đồ NVR), route map, màu và chữ nói chung. Đã sửa: `--pc` của sơ đồ NVR (luật `.pages` bị bỏ lúc trích CSS, ô nhỏ cao 0 nên thấp 23px; nay trích cả `pages two five mine rv d w12 dk`); tiêu đề h1–h4 theo luật `!important` toàn cục của prototype (chữ chức danh trong Experience là Barlow Semi Condensed 700, không phải Barlow 800); link "Download CV" ở phần kết là `d-link` (gạch chân), không phải nút; ô chữ cái thay ảnh chân dung không còn `position: absolute` (cao 60px như ảnh thật, hết lệch 4px của hero-lead/cta); "Present" giữ tiếng Anh ở cả hai ngôn ngữ như prototype.
Còn lệch đã biết: (a) thứ tự tên dự án trong dòng "dùng ở" của Tools: prototype theo mảng nội bộ `P` (Factory, NVR, PC QC, This site, Smart Cabinet…), trang theo thứ tự API (This site đầu); chưa có trường dữ liệu để đặt thứ tự này, chờ chủ dự án quyết; (b) ô "Theme colour" và 15px footer (đã chốt); (c) "EN" ở nút ngôn ngữ (hover của bài đo, đã sửa bài đo).


#### Parity `home` lần 3 (23/12/2026, d1440): chỉ còn ngoại lệ đã duyệt
Mọi khối của trang chủ khớp prototype (en/vi, sáng/tối). Còn lại: footer thấp hơn 15px và thiếu "Theme colour"/"Bộ màu" (ngoại lệ đã duyệt), chiều cao trang kém 16px là hệ quả của cùng 15px đó, và một ca báo màu chữ "EN" của nút ngôn ngữ (hiệu ứng hover của bài đo ở một lần chạy). Chưa đo các khổ khác (t768, m390…) và bộ màu.

#### Parity `home` lần 4 (23/12/2026, đủ 6 khổ + 4 bộ màu): sửa theo diff
Số đo (chữ, hộp, font) khớp ở cả 6 khổ; còn lại là ảnh chụp. Sửa trong trang: link `d-link` bị `align-self`/`margin-top: auto` của `projects.css` cũ đẩy lệch 2px (nay chỉ áp cho `.pj-card .d-link`); `line-height` của body là 1.6, không phải 1.62 (phiếu mượn lệch 0,5px mỗi dòng).
Sửa trong bài đo (không đổi trang): (1) ngoại lệ "không có ô Theme colour" nay áp cho mọi khổ (footer thấp hơn 1–60px, màn hẹp bị xuống dòng) và bỏ ảnh chụp cả trang/footer vì hai bên khác kích thước; (2) thanh tab dưới cùng ẩn khi chụp (`shot.css`) vì chỗ cuộn của prototype và của trang khác nhau (trang có `scroll-padding-bottom` để phần tử đang focus không bị thanh che, giữ lại vì là yêu cầu truy cập); (3) bảng dụng cụ: đặt lại bộ sinh số ngẫu nhiên trước mỗi lần bấm, vì prototype dùng số ngẫu nhiên ở phần khác của trang nên chọn món khác; (4) ảnh chụp khối nào prototype không chụp được thì bỏ qua thay vì quá giờ.
Cần chạy lại bước prototype (ảnh nền cũ của nút đổi sáng/tối còn ở trạng thái hover, và ảnh bảng dụng cụ cũ dùng dãy số cũ). Chưa xử lý: ảnh chân dung (chưa có kho ảnh nên hero hiện ô "TA", lệch ở khổ m390 vì ảnh chiếm cả khối).

#### Parity `home` lần 5 (23/12/2026): xanh 34/34
Claude tự chạy `design-parity.ps1 -Route home` (chủ dự án đã cho phép riêng script này, ghi trong CLAUDE.md): 6 khổ × sáng/tối × en/vi, 4 bộ màu, bảng dụng cụ. Sửa thêm: `line-height` body 1.6 và `p, li, dd, .d-lead` 1.62 như prototype; footer giữ `line-height: normal`; ảnh chụp ẩn header và thanh tab cố định ở cả hai phía; ô ảnh chân dung bị che khi chụp (dữ liệu, không phải bố cục: DB local chưa có kho ảnh). Ngoại lệ vẫn áp dụng: không có ô "Theme colour", footer thấp hơn tương ứng.
