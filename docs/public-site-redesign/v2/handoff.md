# Bàn giao: thiết kế lại public site theo bản "tường dụng cụ" (v2)

Viết ngày 22/12/2026 từ prototype đã duyệt, đọc trên nhánh `main` ở commit `464b032` (sau PR #47, quy trình gọn của ADR-0043).

File này là **đầu vào cho `/plan`**, không phải work file. Claude Code đọc hết file này, rồi làm đúng quy trình trong `CLAUDE.md` và `docs/workflow.vi.md`.

---

## 0. Cách dùng file này (đọc trước)

1. Đặt file vào repo, ví dụ `docs/public-site-redesign/v2/handoff.md`, kèm bản prototype `docs/public-site-redesign/v2/prototype.html`. Link Netlify bên dưới có thể bị gỡ, nên bản HTML trong repo mới là bản gốc lâu dài.
2. Gọi `/plan` với file này làm mô tả việc, ví dụ: `/plan docs/public-site-redesign/v2/handoff.md`.
3. **Cỡ việc: L, gói trong MỘT Unit, một work file** (chủ dự án chốt ngày 22/12, xem mục 8 và 9). Theo `docs/workflow.vi.md`:
   - viết **Mục tiêu và Thiết kế** trước, dừng xin duyệt;
   - có ADR mới, bắt đầu từ `ADR-0044` (số tiếp theo trong `docs/adr/README.md`);
   - thêm Unit vào `docs/roadmap.md` (mục 9);
   - chỉ chia Task sau khi chủ dự án duyệt Mục tiêu và Thiết kế.
   - Các câu hỏi ở mục 8 **đã được chủ dự án trả lời**. Không hỏi lại; ghi vào mục "Quyết định" của work file.
4. Gate bắt buộc của dự án vẫn giữ nguyên. Không code khi plan chưa duyệt. Migration thì phải chạy `/review`. Claude **không chạy** verify, e2e, vitest hay `dotnet test`. Claude chỉ ghi lệnh vào mục "Cần bạn chạy". Không tự commit hay push.
5. Mọi khẳng định về hiện trạng trong work file phải có `file:dòng`. Mục 3 dưới đây chỉ là điểm bắt đầu để đọc, không thay cho việc đọc code thật.

---

## 1. Nguồn thiết kế

| Nguồn | Ở đâu | Dùng để |
| --- | --- | --- |
| Prototype đã deploy | https://portfolio-tien-anh.netlify.app/ | Xem bố cục, màu, chuyển động, trạng thái. Đổi ngôn ngữ bằng nút EN/VI, đổi sáng tối bằng nút mặt trăng, đổi bộ màu bằng 5 chấm ở chân trang. |
| Xem từng bộ màu | Thêm `?p=workshop`… vào URL. Trong prototype mã cũ là `?p=concrete`, `safety`, `blueprint`, `verdigris`, `arc` | So sánh 5 theme |
| File prototype | `prototype.html` (một file HTML, khoảng 270 KB) | Đọc CSS và SVG gốc khi cần số đo chính xác |

Các route của prototype và route thật tương ứng:

| Prototype (hash) | Route thật trong `apps/web` |
| --- | --- |
| `#/` | `/[locale]` |
| `#/projects` | `/[locale]/projects` |
| `#/projects/:slug` | `/[locale]/projects/[slug]` |
| `#/cv` | `/[locale]/cv` |
| `#/contact` | `/[locale]/contact` |
| `#/privacy` | `/[locale]/privacy` |
| route lạ | `not-found.tsx` |

### Những gì KHÔNG được chép từ prototype

- Router bằng hash, dữ liệu viết cứng trong JS, hàm `tr()`, toast "mock". Bản thật dùng bộ i18n sẵn có (`apps/web/src/lib/i18n/`) và dữ liệu từ API.
- Chữ, con số và tên dự án trong prototype chỉ là **dữ liệu minh họa**. Mọi nội dung lấy từ admin (mục 5).
- Các lớp CSS `!important` chồng nhau ở cuối file prototype. Đó là dấu vết của nhiều vòng sửa. Bản thật phải dựng lại thành tokens và component sạch, không chép CSS nguyên khối.
- Form liên hệ của prototype báo "Chưa gửi" vì không có máy chủ. Bản thật giữ nguyên luồng U8 hiện tại (Turnstile, honeypot, toast), chỉ đổi giao diện.

---

## 2. Mục tiêu thiết kế (để viết mục Mục tiêu)

- **Vấn đề:** người trong ngành nhận xét site hiện tại trông như CV, giống AI làm, thiếu cá tính. Nhà tuyển dụng phải lướt lâu mới thấy bằng chứng.
- **Hướng đã chốt:** một kỹ sư back-end làm hệ thống chạy cùng phần cứng thật. Ẩn dụ chính là **tường dụng cụ** (pegboard): mỗi món nằm đúng chỗ, món đang cho mượn sáng màu nhấn. Mỗi dự án có một **mô phỏng luồng** đi từng bước, mỗi dự án một kiểu vẽ riêng.
- **Thế nào là xong:** các màn trong mục 4 dựng đúng prototype ở 1440/768/390 px, sáng và tối, VI và EN. Mọi chữ, số, ảnh, theme và kịch bản mô phỏng sửa được trong admin. Màn hình phải đạt tương phản WCAG AA, xem mục 6.
- **Ngoài phạm vi:** blog (U7), đổi luồng xác thực, đổi hạ tầng, đổi mẫu CV PDF (U12).

---

## 3. Hiện trạng cần đọc (điểm bắt đầu, phải tự xác minh `file:dòng`)

| Khu vực | Chỗ trong repo | Ghi chú |
| --- | --- | --- |
| Design tokens và 5 theme | `packages/design-tokens/src/tokens.ts`, `contrast.ts`, `css/tokens.css` (sinh bằng `pnpm run build:css`) | Theme hiện có: `claude, ocean, forest, violet, slate` (ADR-0040: theme cố định trong code, DB chỉ lưu mã). Có test đo tương phản từng cặp màu. |
| Mã theme phía API | `src/Portfolio.Domain/Branding/BrandingConstants.cs` (`ThemeIds`), `SiteSettings.PublicThemeId/AdminThemeId` | Danh sách đóng; phải khớp với `themeIds` của design-tokens |
| Theme trên web | `apps/web/src/app/web-theme.css`, `apps/web/src/app/layout.tsx` (`data-theme` trên `<html>`, font Geist) | Font sẽ đổi, xem mục 6.2 |
| Trang chủ | `apps/web/src/app/[locale]/page.tsx`, `components/pages/HomeSections.tsx` (Hero, MetricsStrip, ProductionSystem, FeaturedProjects, ExperienceTimeline, SkillGroups) | Bố cục mới ở mục 4.1 |
| Trang dự án | `app/[locale]/projects/page.tsx`, `projects/[slug]/page.tsx`, `components/pages/ProjectCard.tsx`, `ProjectCover.tsx`, `TagFilter.tsx` | |
| Khung trang | `components/layout/SiteHeader.tsx`, `DockNav.tsx` (thanh tab dưới trên điện thoại), `SiteFooter.tsx`, `ThemeToggle.tsx`, `LanguageSwitch.tsx`, `ErrorPage.tsx` | Giữ hành vi, đổi giao diện |
| Liên hệ | `components/contact/*` (U8) | Chỉ đổi giao diện |
| CV | `app/[locale]/cv/page.tsx`, `components/pages/CvAction.tsx`, `CvDownloadButton.tsx` | Thêm stylesheet in |
| Nội dung (domain) | `src/Portfolio.Domain/Content/Project.cs` (Title, Summary, Body markdown, Metrics, Tags, Featured, ProductionSystem, Cover), `Profile.cs` (FullName, Headline, Summary, Links, Avatar), `Experience.cs` (Kind = Work/Education, Organization, Role, tháng bắt đầu/kết thúc, Achievements), `Skill.cs` (Name, Group) | Mục 5 nói trường nào dùng lại, trường nào thêm |
| Markdown | `contracts/markdown/allowlist.json` (component `note`, `warning`, `figure`) | Body case study vẫn là markdown |
| Admin | `apps/admin/src/features/content/` (editor dự án, U6), `features/branding/` (U11) | Thêm editor kịch bản mô phỏng và cập nhật bộ chọn theme |
| API client | `packages/api-client` (sinh từ `packages/api-client/openapi`) | Đổi API thì sửa OpenAPI cùng PR, theo luật ALWAYS trong CLAUDE.md |
| e2e có snapshot | `tests/e2e/specs/u1-theme-dock-hero.spec.ts`, `u2-home-and-cards.spec.ts`, `u3-pages-and-states.spec.ts`, `u3-public-site.spec.ts`, `admin-u11-branding.spec.ts`, `admin-u6-projects.spec.ts` | Snapshot sẽ đổi hết, cần chủ dự án chạy và cập nhật |

---

## 4. Đặc tả từng màn

Kích thước tham chiếu: điện thoại 390, máy tính bảng 768, máy tính 1440. Khung nội dung tối đa khoảng 80rem. Trên điện thoại có thanh tab dưới (DockNav), như hiện tại.

### 4.1 Trang chủ, thứ tự section

1. **Hero** (hai cột từ 64rem trở lên; 48–64rem vẫn hai cột hẹp; điện thoại một cột, bảng dụng cụ nằm dưới chữ):
   - khối nhận diện: ảnh chân dung (ảnh màu, không đen trắng; vuông bo 16px; 4.5rem trên điện thoại), tên, vai trò một dòng;
   - `h1` là câu định vị (tối đa khoảng 19ch, 3 dòng trên máy tính);
   - đoạn dẫn 1.25rem, tối đa khoảng 42ch;
   - hai hành động: **Tải CV (PDF)** là nút chính màu nhấn, **Xem việc tiêu biểu** là link gạch chân cuộn xuống section việc tiêu biểu;
   - **bảng dụng cụ**: SVG 30 món treo theo hàng (cờ lê, đai ốc, tua vít, kìm, búa) trên nền bảng tối `--board`, khung panel trung tính viền 1px `--rule`. Đúng một món "đang cho mượn" tô màu `--on-board`. Chú thích dưới bảng ghi số món đúng chỗ, kèm hai nút viền "Mượn một món" và "Trả lại". Bấm "Mượn" thì một món ngẫu nhiên rời chỗ (opacity và dịch lên 14px, 0.4s), chú thích cập nhật qua `aria-live="polite"`. Tôn trọng `prefers-reduced-motion`. Trên điện thoại bảng thu về tối đa 16rem, căn giữa.
2. **Việc tiêu biểu**: 3 case nổi bật (`Featured`). Mỗi case gồm tiêu đề đặt theo bài toán (không phải tên dự án), 2–3 câu, link "Đọc case study", và bên cạnh là **hình minh họa tĩnh** của dự án. Đề xuất lấy chính renderer mô phỏng ở bước cuối, không vẽ riêng. Sau đó là danh sách "Còn làm" gồm các dự án khác (tên, nơi, một dòng) và nút "Xem cả N hệ thống".
3. **Kinh nghiệm**: bản đồ tuyến thời gian (route map). Trục năm ở trên. Mỗi làn là một loại việc (toàn thời gian, freelance). Mỗi đoạn là một vai trò hoặc dự án, đoạn đang làm kéo tới vạch **Hôm nay**: chữ xanh `#17773f` ở bản sáng, `--live` ở bản tối. Dưới bản đồ là danh sách vai trò: role, tổ chức, thời gian, 2 thành tích, link "1 ý nữa" nếu còn. Cuối section có nút "CV đầy đủ".
4. **Công cụ**: nhóm kỹ năng, mỗi nhóm một hàng: nhãn nhóm bên trái, các chip bên phải. Chip bo tròn, nền panel, viền `--rule`, chữ 0.9375rem đậm 600. Danh sách dự án dùng công cụ đó hiện ở `title`/tooltip, không in ra trang.
5. **Ngoài giờ**: 3–6 sở thích, mỗi mục một biểu tượng nét mảnh và một câu ngắn.
6. **Kết trang**: tiêu đề lớn bằng cỡ `h1`, một câu, nút chính "Liên hệ/Điền phiếu" và link "Tải CV (PDF)".

Phần "Cách tôi làm việc" (before/after) **không** nằm ở trang chủ. Nó nằm trong case study của dự án portfolio, dạng dữ liệu before/after của kịch bản (mục 5.3).

### 4.2 Trang Dự án

- Đầu trang: eyebrow "N hệ thống", `h1` "Dự án", một câu dẫn.
- **3 thẻ nổi bật lên trước bộ lọc** (lưới 3 cột từ 56rem): nơi làm, tên dự án, hai chỉ số (nhãn chữ thường, giá trị font mono), link "Đọc case study". Hover thì viền 2px màu nhấn.
- `h2` "Tất cả hệ thống", rồi bộ lọc theo tag (chip bo tròn, chip đang chọn nền mực), rồi danh sách hàng gồm thời gian (mono), tên, nơi làm, chỉ số đầu tiên và ảnh thu nhỏ. Thanh đếm kết quả đặt dưới danh sách.

### 4.3 Trang case study

- Breadcrumb: "Trang chủ" (nút viền) › "Dự án" › **tên dự án** (một dòng, dài thì cắt bằng dấu ba chấm, tối đa 34ch). Không dùng số thứ tự.
- Đầu trang hai cột: eyebrow là nơi làm, `h1` tên dự án, đoạn tóm tắt. Bên phải là **ảnh bìa trong khung panel**:
  - padding 0.6rem, bo 14px, viền 1px;
  - ảnh `object-fit: contain`, phía sau là bản mờ của chính ảnh (blur 26px, độ bão hòa 0.85, opacity 0.55) để logo hay ảnh vuông không để lại dải xám;
  - chú thích dưới khung: nơi làm bên trái, thời gian (mono) bên phải, chỉ hiện khi dự án có thời gian;
  - không có nhãn số.
- Dải chỉ số (Metrics) dạng lưới, chip công nghệ.
- Thân trang hai cột: mục lục dính bên trái, nội dung bên phải. Thứ tự section: Bài toán → **Mô phỏng luồng** (mục 5.3) → Quyết định chính → Phần tôi làm → Kết quả. Với dự án portfolio thì thêm "Cách tôi làm việc" (before/after). Body markdown của dự án vẫn render như hiện tại.
- Cuối trang: điều hướng dự án trước và sau.

### 4.4 CV, Liên hệ, Quyền riêng tư, 404

- **CV:** tên (`h1`), vai trò, nút "Tải CV (PDF)". Khối kinh nghiệm dạng accordion, vai trò hiện tại mở sẵn và có nhãn "Hiện tại". Sau đó là học vấn và công cụ dạng chip. Thêm `@media print`: ẩn header, tab, breadcrumb, footer và nút; mở mọi accordion; nền trắng; mỗi vai trò không bị cắt qua trang.
- **Liên hệ:** cột trái là "phiếu mượn" (form U8), cột phải "Cách khác" với email `mailto:`, GitHub, LinkedIn (link thật, mở tab mới). Thông báo lỗi validate theo đúng ngôn ngữ trang.
- **Quyền riêng tư, 404:** cùng hệ chữ và màu, không thêm chi tiết riêng.
- **Tiêu đề tab và breadcrumb** theo ngôn ngữ: "Dự án · Tên", "Liên hệ · Tên"… Trang chủ dùng "Tên · Vai trò". Không còn chữ "(prototype)".

### 4.5 Header và footer

- Header: logo và tên site (U11), menu (Trang chủ, Dự án, CV, Liên hệ), nút **Ctrl K** mở command palette (làm trong đợt này, xem 4.6), nút đổi ngôn ngữ, nút sáng tối.
- Footer: bản quyền (U11), Quyền riêng tư, GitHub, LinkedIn.
- **Public site không có bộ chọn màu.** 5 chấm màu ở chân trang prototype chỉ để chủ dự án xem thử 5 theme. Bản thật bỏ hẳn; theme chỉ đổi trong admin (5.2).
- Nhãn "Powered by Netlify" trên prototype là của Netlify, không thuộc thiết kế.

### 4.6 Command palette (Ctrl K / ⌘K), làm trong đợt này

- **Cách mở:** `Ctrl K` hoặc `⌘K` ở mọi trang. Trên header có nút hiển thị phím tắt, tên nút đổi theo hệ điều hành.
- **Hộp thoại:** `role="dialog"`, `aria-modal="true"`, trong đó là ô tìm (`role="combobox"`, `aria-controls`, `aria-activedescendant`) và danh sách `role="listbox"`.
- **Phím:** mũi tên lên xuống để chọn, Enter để chạy, Esc để đóng. Tab giữ focus trong hộp. Đóng thì trả focus về chỗ cũ. Bấm ra ngoài thì đóng.
- **Lệnh và nguồn dữ liệu:**

  | Nhóm lệnh | Nguồn |
  | --- | --- |
  | Đi tới Trang chủ, Dự án, CV, Liên hệ, Quyền riêng tư | **cố định trong code**, nhãn theo i18n |
  | Mở từng dự án | **từ API**: danh sách dự án đã xuất bản theo ngôn ngữ, tên dự án lấy từ admin. Không đánh số thứ tự |
  | Tải CV | dùng đúng hành động tải CV hiện có (`CvAction`/`CvDownloadButton`) |
  | Đổi sáng tối, đổi ngôn ngữ | **cố định trong code**, gọi chính `ThemeToggle` và `LanguageSwitch` |
  | Sao chép email, mở GitHub, mở LinkedIn | **từ admin** (`Profile.Links`). Link nào trống thì không hiện lệnh |

- **Không có kết quả:** hiện một dòng theo i18n.
- **Không có lệnh đổi theme.** Theme chỉ đổi trong admin.
- Component client-side, tải lười (dynamic import) để không nặng trang đầu. Kiểm tra CSP hiện tại vẫn đủ.

---

## 5. Nội dung: cái gì sửa trong admin

Nguyên tắc của chủ dự án: **hầu hết nội dung phải sửa được trong admin**, kể cả theme và kịch bản mô phỏng. Code chỉ giữ cách vẽ.

### 5.1 Bảng ánh xạ (đã rà: cố định trong code hay lấy từ admin)

Luật chung: **chữ hiển thị cho khách đọc mà nói về chủ dự án hoặc dự án thì lấy từ admin. Nhãn giao diện, hình vẽ trang trí và chuyển động thì cố định trong code**, kèm i18n.

| Phần trên màn | Nguồn dữ liệu | Có sẵn hay thêm |
| --- | --- | --- |
| Tên, vai trò, ảnh chân dung | `Profile.FullName`, `Headline`, `AvatarMediaId` | Có sẵn |
| Câu định vị `h1` của hero, đoạn dẫn | Trường mới `Profile.Statement` (song ngữ) cho `h1`; `Profile.Summary` cho đoạn dẫn | Thêm |
| Link GitHub, LinkedIn, email | `Profile.Links` | Có sẵn |
| Bảng dụng cụ: số món, hình, món đang mượn, nút Mượn/Trả | **Cố định trong code**, chú thích theo i18n | Đã chốt (Q4) |
| Nhãn giao diện: tiêu đề section ("Việc tiêu biểu", "Kinh nghiệm", "Công cụ", "Ngoài giờ", "Tất cả hệ thống"…), nút, breadcrumb, tiêu đề tab, chữ của mô phỏng (Lùi, Bước tiếp, Chạy hết, Chạy lại), nhãn "Log message", 404 | **Cố định trong code**, i18n VI/EN | |
| Biểu tượng (cờ lê, tay nghe, máy bay…) | **Cố định trong code**. Admin chỉ chọn mã trong danh sách đóng | |
| Vạch "Hôm nay", trục năm của route map | Tính từ ngày hiện tại và dữ liệu Experience | |
| Nút đổi bộ màu ở chân trang prototype | **Không làm** trên public site | |
| 3 case nổi bật | `Project.Featured` | Có sẵn |
| Tiêu đề case theo bài toán và 2–3 câu dẫn | Trường mới `Project.CaseTitle`, `Project.CaseLead` (song ngữ, tùy chọn); trống thì dùng Title và Summary | Thêm |
| Hình case trên trang chủ | Renderer mô phỏng của dự án ở bước cuối, dạng tĩnh; không có kịch bản thì dùng ảnh bìa | Đã chốt (Q6) |
| Chỉ số dự án, tag, ảnh bìa, nơi làm, thời gian | `Metrics`, `Tags`, `CoverMediaId`; nơi làm và thời gian xem có trường chưa, chưa có thì thêm | Kiểm tra |
| Bài toán, Quyết định, Phần tôi làm, Kết quả | Body markdown hoặc `ProductionSystemBlock`. Xác minh dữ liệu đang nằm ở đâu, giữ một nguồn duy nhất | Có sẵn (xác minh) |
| Route map kinh nghiệm | `Experience` (tháng bắt đầu và kết thúc, tổ chức, vai trò). Làn theo `Kind` | Thêm `ExperienceKind.Freelance` (đã chốt Q5); Education chỉ hiện ở CV |
| Nhóm công cụ | `Skill.Group`, `Skill.Name`. Danh sách "dùng ở" suy ra từ `Project.Tags` | Có sẵn |
| Ngoài giờ | Danh sách mới `Profile.Hobbies` (biểu tượng chọn từ danh sách đóng, câu song ngữ, thứ tự) | Thêm |
| Tiêu đề và câu ở section kết trang | Trường song ngữ mới. Đề xuất đặt ở SiteSettings vì là phần của site, không của profile; Thiết kế chốt chỗ | Thêm |
| Lệnh trong command palette | Xem 4.6 | |
| Theme | `SiteSettings.PublicThemeId` (bộ chọn đã có ở admin U11) | Có sẵn, đổi danh sách theme (5.2) |
| Kịch bản mô phỏng | Mới: `Project.FlowScenario` (5.3) | Thêm |

### 5.2 Theme: 5 bộ màu mới thay 5 bộ cũ

Vẫn giữ ADR-0040: theme cố định trong code, DB chỉ lưu mã, admin chọn trong danh sách đóng. Chỉ đổi **bộ màu** và **mã**. Bảng màu đầy đủ ở Phụ lục A. Mọi cặp chữ và nền đều đã đo trong Chrome ở cả sáng lẫn tối: không chữ nào dưới AA.

| Mã đề xuất | Tên VI / EN | Màu nhấn sáng / tối | Chữ trên nút |
| --- | --- | --- | --- |
| `workshop` (mặc định) | Cam xưởng / Workshop orange | `#ff6a13` / `#ff7a2e` | tối |
| `safety` | Vàng an toàn / Safety yellow | `#f2b300` / `#ffc21a` | tối |
| `blueprint` | Xanh bản vẽ / Blueprint blue | `#2f5bea` / `#7391ff` | trắng / tối |
| `verdigris` | Ngọc gỉ đồng / Verdigris teal | `#0b7d72` / `#3cc7b4` | trắng / tối |
| `arc` | Tím hồ quang / Arc violet | `#6b46e5` / `#9d82ff` | trắng / tối |

- Ánh xạ sang tên token hiện có trong `tokens.ts`, đề xuất:

  | Token hiện có | Lấy từ |
  | --- | --- |
  | `background` | `paper` |
  | `card` | `panel` |
  | `foreground` / `cardForeground` | `text` / `ink` (tiêu đề dùng `ink`) |
  | `primary` | `signal` |
  | `primaryForeground` | `on` |
  | `secondary` | `steel` |
  | `muted` | `paper2` |
  | `mutedForeground` | `muted` |
  | `accent` | `acc` (link và chữ nhấn) |
  | `border` | `rule` |
  | `input` | `frame` |
  | `focusRing` | `acc` |

  Thêm token mới:

  | Token mới | Lấy từ | Dùng để |
  | --- | --- | --- |
  | `primaryHover` | `hi` | nền hover nút chính ở bản tối |
  | `onBoard` | `onBoard` | màu nhấn trên nền bảng tối: món đang mượn, chữ màn hình trong mô phỏng |
  | `board` | `board` | nền bảng dụng cụ, đầu ghi, màn hình |
  | `accentSoft` | `soft` | nền nhãn "Hiện tại", mục lục đang chọn |

  `success` và `danger` giữ như cũ.
- Màu nhấn **không bao giờ là màu chữ trên nền sáng**. Màu nhấn chỉ dùng cho nút chính, món đang mượn, vạch trạng thái và viền hover. Chữ nhấn dùng `accent`.
- **Đổi mã theme (đã chốt Q1):** `claude→workshop`, `ocean→blueprint`, `forest→verdigris`, `violet→arc`, `slate→safety`, áp cho cả `PublicThemeId` và `AdminThemeId`. Mã lạ còn sót thì thành `workshop`. Đổi đồng bộ ở `ThemeIds` (.NET), `themeIds` (design-tokens), OpenAPI, admin và web.
- Viết ADR mới thay một phần ADR-0040 (danh sách theme), giữ nguyên nguyên tắc "cố định trong code".
- **Chỉ một migration cho cả đợt (đã chốt Q3):** đổi mã theme, các trường Profile, Project, SiteSettings mới, `ExperienceKind.Freelance` và cột kịch bản mô phỏng. Vì có migration nên **bắt buộc `/review`**.
- **Chỗ chọn theme là trang Branding của admin** (`apps/admin/src/features/branding/BrandingSettingsPage.tsx`, `ThemeCardList.tsx`, `PreviewPane.tsx`; U11). Bộ chọn hiện 5 theme mới: tên VI/EN, chấm màu nhấn, và xem trước sáng và tối. Lưu xong thì public site đổi theo cơ chế cache có tag của ADR-0039. Public site chỉ đọc `PublicThemeId`, không có nút đổi.
- **Admin dùng cùng 5 bộ (đã chốt Q2).**

### 5.2b Lỗi cần sửa kèm: admin đổi theme xong không cập nhật

Chủ dự án báo: trong admin, đổi theme rồi lưu thì màu admin không đổi theo. Hãy tái hiện trước, tìm nguyên nhân rồi mới sửa (đúng luật "sửa theo log, không đoán"), và viết test chặn lỗi quay lại.

Điểm nghi để bắt đầu đọc (chưa xác minh khi chạy):
- Lưu xong, `apps/admin/src/features/branding/BrandingSettingsPage.tsx:317` gọi `shared.refresh()`.
- `BrandingProvider.tsx:40` đọc lại `GET /api/public/branding` với `cache: 'reload'` (`publicBranding.ts:122`), rồi `ThemeProvider.tsx:65` đặt `data-theme` theo giá trị đọc được.
- Endpoint này trả `Cache-Control: public, max-age=60` (`src/Portfolio.Api/Endpoints/BrandingEndpoints.cs:17`). `cache: 'reload'` chỉ bỏ qua cache của trình duyệt. Nếu Cloudflare hoặc proxy giữ bản cũ thì admin vẫn nhận theme cũ tới 60 giây.
- Hàm đọc trả `null` khi quá 1.5 giây hoặc lỗi (`publicBranding.ts:121–129`), lúc đó `themeOf` rơi về theme mặc định. Hiện tượng là màu nhảy về mặc định thay vì màu mới.

Hướng sửa đề xuất: sau khi `PUT` thành công, áp ngay theme admin từ chính phản hồi `PUT` (đã có dữ liệu đúng), rồi mới đọc lại. Việc đọc lại cũng phải tránh được cache trung gian (tham số chống cache hoặc header phù hợp). Ghi nguyên nhân thật vào mục Quyết định của work file.

### 5.3 Mô phỏng luồng: renderer cố định trong code, kịch bản là dữ liệu admin

Mô hình chủ dự án đã đồng ý: **renderer cố định trong code** cùng **kịch bản JSON cho từng dự án**. Kịch bản gồm các bên tham gia, các bước, công tắc lỗi và số before/after. Khi không có hoặc lỗi kịch bản thì **hiện bản tĩnh**.

**Renderer có trong prototype** (SVG viewBox 640×250, mỗi dự án một kiểu):

| Mã renderer | Hình | Dự án mẫu |
| --- | --- | --- |
| `cabinet-stepper` | Tủ có cửa mở, bước chạm thẻ, mở cửa, ghi log (stepper riêng, có cửa tủ HTML) | Smart Cabinet |
| `camera-db` | Đầu ghi, Gateway, RabbitMQ (đếm hàng đợi), Processor, PostgreSQL, SignalR, chuông. Có công tắc "Database đang sập": X đỏ trên DB, hàng đợi tăng, bật lại thì xả | NVR |
| `conveyor` | Băng chuyền ERP sang server sang MES/WMS, thùng hàng chạy, đèn theo trạng thái | Factory |
| `pc-grid` | Lưới 60 ô máy tính chuyển xanh hoặc đỏ, thẻ checklist, biểu đồ cột, file Excel | PC QC |
| `two-tanks` | Hai bồn dữ liệu cũ và mới, ống nối qua Xuất → Ánh xạ → Đối soát, mức nước | NHG LMS |
| `lanes` | Các làn khách thuê (tenant), gateway, service, RabbitMQ, Teams/Zoom, thẻ analytics | Curricula |
| `envelope` | Phong bì liên hệ qua Cloudflare, Next.js, API, Postgres, admin | Portfolio |

**Khung chung** (giống nhau mọi renderer):

- sân khấu SVG có token di chuyển, bước hiện tại sáng lên;
- chú thích bước gồm tiêu đề đậm và một câu;
- nút Lùi, Bước tiếp (chính), Chạy hết; bước cuối nút đổi thành "Chạy lại";
- công tắc lỗi nếu kịch bản có;
- **Log message**: khung tối, font mono 0.8125rem, cao cố định 11rem, tự cuộn, nhãn "minh họa, mã là ví dụ";
- ARIA: sân khấu `role="img"` có `aria-label`, chú thích bước `aria-live="polite"`;
- `prefers-reduced-motion` thì bỏ chuyển động token, chỉ đổi trạng thái;
- trên điện thoại sân khấu `min-width: 36rem` và cuộn ngang trong khung, không làm vỡ trang;
- nhãn chữ trong SVG có viền cùng màu nền sân khấu (`paint-order: stroke`) để đường nối không bao giờ cắt qua chữ.

**Phác schema** (để Thiết kế chốt; validate cả ở .NET và web; lưu `jsonb`):

```jsonc
{
  "version": 1,
  "renderer": "camera-db",            // một mã trong danh sách đóng
  "title": { "vi": "…", "en": "…" },
  "actors": [ { "key": "gateway", "label": { "vi": "…", "en": "…" } } ],   // renderer biết vị trí theo key
  "steps": [
    {
      "actor": "gateway",               // token đi tới đâu
      "title": { "vi": "…", "en": "…" },
      "text":  { "vi": "…", "en": "…" },
      "log": [ { "source": "gateway", "message": "event face.matched evt-7781", "status": "ok|warn|bad|", "ms": 12 } ]
    }
  ],
  "toggles": [ { "key": "db-down", "label": { "vi": "Database đang sập", "en": "Database down" }, "affects": ["postgres"] } ],
  "beforeAfter": [ { "label": { "vi": "…", "en": "…" }, "before": { "vi": "…", "en": "…" }, "after": { "vi": "…", "en": "…" } } ],
  "staticCaption": { "vi": "…", "en": "…" }
}
```

- Giới hạn đề xuất: tối đa 10 bước, mỗi bước tối đa 3 dòng log, độ dài chữ có giới hạn.
- Chữ trong JSON là văn bản thuần, **không** markdown, không HTML. Renderer chỉ đặt chữ vào `<text>` và text node, không bao giờ `innerHTML`.
- `renderer` và `actor.key` phải thuộc danh sách đóng của renderer. Mã lạ thì API trả lỗi validate, web hiện bản tĩnh.
- Admin: thêm tab "Mô phỏng" trong editor dự án. Có chọn renderer, danh sách bước kéo thả, công tắc, bảng before/after và **xem trước trực tiếp** bằng chính component của web, hoặc bản tối giản nếu chia sẻ component khó (ADR-0034 nói phần editor dùng chung nằm trong admin).
- Đây là thay đổi kiến trúc: viết ADR, sửa OpenAPI trong `packages/api-client/openapi` cùng PR, có migration nên bắt buộc `/review`.

---

## 6. Hệ thiết kế

### 6.1 Màu
Xem 5.2 và Phụ lục A. Nền bảng tối `--board` dùng cho bảng dụng cụ, đầu ghi và màn hình. Cam, vàng, xanh, ngọc, tím chỉ ở: nút chính, tab đang chọn, món đang mượn, token và khung đang sáng trong mô phỏng, vạch hover. Không đổ bóng to, không gradient trang trí, không lồng panel quá hai lớp.

### 6.2 Chữ (đã sửa vì lỗi tiếng Việt)
- **Barlow** cho chữ thường (400, 500, 600, 700, kèm 400 nghiêng). **Barlow Semi Condensed** cho mọi tiêu đề (600, 700). **IBM Plex Mono** chỉ cho ngày tháng, con số, log và nhãn sơ đồ (400, 500).
- **Không dùng Archivo.** Đã đo trong Chrome: dấu móc của ơ và ư lòi khỏi chữ 3.2–3.5px ở cỡ 40px và ăn mất gần nửa khoảng trắng. Ở cỡ lớn đậm, chữ "ế" mất dấu sắc. Barlow giữ mọi dấu nằm gọn.
- Nạp bằng `next/font/google` với subset `latin`, `latin-ext`, `vietnamese` để font tự host. CSP đang là `font-src 'self'` (`apps/web/src/lib/security-headers.ts`), nên không gọi Google Fonts lúc chạy. Bỏ Geist và serif hiện tại.
- Thang chữ (clamp theo viewport):

  | Phần | Cỡ |
  | --- | --- |
  | `h1` hero và kết trang | clamp(2.5rem, 1.5rem + 3.4vw, 4.25rem) |
  | `h1` trang con | clamp(2.25rem, …, 3.5rem) |
  | `h2` | clamp(1.75rem, …, 2.5rem) |
  | `h3` case | clamp(1.5rem, …, 2rem) |
  | Thân | 1.125rem |
  | Đoạn dẫn | 1.25rem |
  | Nhỏ | 0.9375rem / 0.875rem |
  | Log | 0.8125rem |

- **Giãn dòng tiêu đề tối thiểu 1.14**, `h2` 1.18, `h3` 1.25, thân 1.62. Chữ hai tầng dấu (ễ, ỗ, ẫ) cần chỗ, không được nhỏ hơn. `letter-spacing: 0` cho tiêu đề.

### 6.3 Thành phần và trạng thái
- **Nút:** chính (nền màu nhấn, chữ `primaryForeground`), viền (viền mực). Hover: nút viền nền mực chữ nền; nút chính bản sáng nền mực chữ nền; nút chính bản tối nền `primaryHover`. **Mọi trạng thái hover phải còn đọc được chữ.** Prototype từng có lỗi nút cuối trang hover thì chữ trùng màu nền.
- **Focus:** viền 3px màu `focusRing`, cách 3px, trên mọi phần tử bấm được.
- **Vùng bấm** tối thiểu 44×44px (nút bảng dụng cụ 2.75rem).
- **Link:** gạch chân 2px, cách 5px.
- **Chip, thẻ, panel:** bo 14px (thẻ), 999px (chip), viền trong 1px `border`.

### 6.4 Chế độ tối
Mỗi theme có bộ tối riêng (Phụ lục A), không phải đảo màu. Ảnh trong bản tối giảm nhẹ (brightness 0.86, độ bão hòa 0.9), không bao giờ đen trắng.

---

## 7. Chất lượng, đo được (để viết AC)

- Tương phản AA: chữ thường ≥ 4.5:1, chữ lớn ≥ 3:1, viền điều khiển ≥ 3:1. Áp cho 5 theme × sáng/tối, trên mọi màn ở mục 4. Mở rộng test `packages/design-tokens/src/contrast.ts` cho cặp mới (`primaryForeground`/`primary`, `onBoard`/`board`, `accent`/`background`, `accent`/`card`).
- Tiếng Việt: không dòng tiêu đề nào có giãn dòng dưới 1.12 khi chứa chữ hai tầng dấu; không dấu nào bị cắt.
- Không cuộn ngang trang ở 390px, trừ khung mô phỏng có cuộn riêng.
- Breadcrumb một dòng ở 390px.
- Mô phỏng chạy được bằng bàn phím: Tab tới nút, Enter hoặc Space.
- Lighthouse và axe theo bộ e2e hiện có. Chủ dự án chạy.

---

## 8. Quyết định đã chốt (chủ dự án, 22/12/2026)

| # | Câu hỏi | Quyết định |
| --- | --- | --- |
| Q1 | Mã theme | Đổi sang `workshop, safety, blueprint, verdigris, arc`, migrate mã cũ theo bảng ở 5.2 |
| Q2 | Admin có dùng 5 theme mới | Có. Sửa luôn lỗi admin đổi theme xong không cập nhật (5.2b) |
| Q3 | Migration | **Một migration chung** cho mọi thay đổi dữ liệu của đợt này |
| Q4 | Bảng dụng cụ sửa trong admin | Không. Cố định trong code |
| Q5 | Làn freelance | Thêm `ExperienceKind.Freelance` |
| Q6 | Hình case trên trang chủ | Renderer mô phỏng ở bước cuối dạng tĩnh, ảnh bìa làm dự phòng |
| Q7 | Command palette | Làm trong đợt này (4.6). Đã rà phần nào cố định trong code, phần nào lấy từ admin (5.1, 4.6) |
| – | Chia Unit | **Một Unit duy nhất**, không tách |

Ghi bảng này vào mục "Quyết định" của work file, kèm ngày và "chủ dự án chốt".

---

## 9. Unit

| Unit | Nội dung | Cỡ | Phụ thuộc |
| --- | --- | --- | --- |
| U15 `u15-public-site-v2` | Toàn bộ đợt thiết kế lại trong file này: tokens, 5 theme mới, font, khung trang, trang chủ, dự án và case study, mô phỏng luồng (schema, API, renderer, editor admin), CV, Liên hệ, Quyền riêng tư, 404, command palette, sửa lỗi theme admin | L | U3, U6, U11 |

Một work file `docs/work/<yymmdd>-u15-public-site-v2.md`. Đề xuất thứ tự Task trong work file (để mỗi bước còn kiểm được, không phải tách Unit):
1. Tokens, 5 theme, font, nút, focus, khung header, footer, DockNav. Sửa lỗi theme admin.
2. Migration chung và API, OpenAPI, các trường mới. Chạy `/review`.
3. Trang chủ.
4. Trang dự án, case study, ảnh bìa.
5. Mô phỏng luồng: schema, 7 renderer, bản tĩnh, editor admin có xem trước.
6. CV có bản in, Liên hệ, Quyền riêng tư, 404, tiêu đề tab.
7. Command palette.
8. Cập nhật e2e và snapshot, rồi ghi phần "Cần bạn chạy".

Có thể ra nhiều PR theo các bước trên nếu chủ dự án muốn, nhưng vẫn chung một Unit và một work file.

---

## 10. Cần chủ dự án chạy (dự kiến)

- `pwsh -File scripts/verify.ps1`
- e2e có snapshot sẽ đổi: `u1-theme-dock-hero`, `u2-home-and-cards`, `u3-pages-and-states`, `u3-public-site`, `admin-u11-branding`, `admin-u6-projects`, `admin-u6-profile-experience-skill`.
- e2e mới cần viết: mô phỏng luồng (bước, công tắc lỗi, bản tĩnh), command palette (phím tắt, bàn phím, focus), đổi theme trong admin rồi màu admin đổi ngay.
- `scripts/lighthouse.ps1` cho trang chủ và một case study.

Claude ghi đúng tên spec vào mục "Cần bạn chạy" của từng work file, không tự chạy.

---

## Phụ lục A. Bảng màu đầy đủ của 5 theme

Tên token theo prototype. `on` là chữ trên nền màu nhấn, `hi` là bước sáng hơn của màu nhấn, `acc` là màu chữ nhấn, `soft` là nền nhạt của màu nhấn, `onBoard` là màu nhấn trên nền bảng tối, `board` là nền bảng.

#### workshop - Cam xưởng (Workshop orange)
| Token | Sáng | Tối |
| --- | --- | --- |
| paper | `#ecedea` | `#1b1e21` |
| paper2 | `#e2e4e0` | `#212529` |
| panel | `#f8f8f6` | `#24282c` |
| ink | `#1d2226` | `#eceef0` |
| text | `#24292e` | `#d9dde0` |
| muted | `#575d63` | `#a5abb1` |
| rule | `#d1d4cf` | `#33393e` |
| frame | `#80868b` | `#7f868d` |
| steel | `#dfe1dd` | `#2a2f34` |
| steel2 | `#c9ccc7` | `#363c42` |
| signal | `#ff6a13` | `#ff7a2e` |
| on | `#15171a` | `#1b1e21` |
| hi | `#ff9a55` | `#ffb27f` |
| acc | `#a8420a` | `#ffa266` |
| soft | `#ffe1cf` | `#3e2716` |
| onBoard | `#ff6a13` | `#ff7a2e` |
| board | `#1e2a33` | `#1e2a33` trộn 14% đen |

#### safety - Vàng an toàn (Safety yellow)
| Token | Sáng | Tối |
| --- | --- | --- |
| paper | `#eeede8` | `#1c1b18` |
| paper2 | `#e4e2db` | `#22211d` |
| panel | `#f9f8f4` | `#26251f` |
| ink | `#1f1e1a` | `#efeee8` |
| text | `#2a2924` | `#dcdad2` |
| muted | `#5c5a52` | `#a9a69c` |
| rule | `#d5d3ca` | `#36352e` |
| frame | `#85837a` | `#827f75` |
| steel | `#e2e0d8` | `#2c2b25` |
| steel2 | `#cdcbc2` | `#38362f` |
| signal | `#f2b300` | `#ffc21a` |
| on | `#1f1e1a` | `#1c1b18` |
| hi | `#ffd04d` | `#ffd866` |
| acc | `#7a5600` | `#ffcf4d` |
| soft | `#fdf0c4` | `#3a3115` |
| onBoard | `#f2b300` | `#ffc21a` |
| board | `#26251f` | `#26251f` trộn 14% đen |

#### blueprint - Xanh bản vẽ (Blueprint blue)
| Token | Sáng | Tối |
| --- | --- | --- |
| paper | `#edf0f5` | `#161a22` |
| paper2 | `#e2e7ef` | `#1b2029` |
| panel | `#f9fafc` | `#1f2530` |
| ink | `#141b2b` | `#e9edf5` |
| text | `#1d2536` | `#d5dbe6` |
| muted | `#545e72` | `#a0a9b8` |
| rule | `#d3d9e3` | `#2e3542` |
| frame | `#7b869a` | `#7a8496` |
| steel | `#dfe4ec` | `#262d39` |
| steel2 | `#c8d0dc` | `#313946` |
| signal | `#2f5bea` | `#7391ff` |
| on | `#ffffff` | `#0f1420` |
| hi | `#8aa4ff` | `#a8bbff` |
| acc | `#2347c8` | `#9cb1ff` |
| soft | `#dde5ff` | `#1f2a4a` |
| onBoard | `#8aa4ff` | `#7391ff` |
| board | `#17223a` | `#17223a` trộn 14% đen |

#### verdigris - Ngọc gỉ đồng (Verdigris teal)
| Token | Sáng | Tối |
| --- | --- | --- |
| paper | `#ebefee` | `#151c1b` |
| paper2 | `#e0e6e5` | `#1a2221` |
| panel | `#f7f9f9` | `#1e2726` |
| ink | `#142422` | `#e6efed` |
| text | `#1c2e2c` | `#d2dcda` |
| muted | `#52625f` | `#9db0ac` |
| rule | `#d0dad8` | `#2c3836` |
| frame | `#7b8a87` | `#788986` |
| steel | `#dce4e2` | `#243030` |
| steel2 | `#c5d1ce` | `#2f3c3a` |
| signal | `#0b7d72` | `#3cc7b4` |
| on | `#ffffff` | `#0f1716` |
| hi | `#4fd1c0` | `#86e3d6` |
| acc | `#0a6b62` | `#6fd8c9` |
| soft | `#d3efea` | `#173430` |
| onBoard | `#4fd1c0` | `#3cc7b4` |
| board | `#172a2a` | `#172a2a` trộn 14% đen |

#### arc - Tím hồ quang (Arc violet)
| Token | Sáng | Tối |
| --- | --- | --- |
| paper | `#eeedf3` | `#18161f` |
| paper2 | `#e4e2ec` | `#1e1b27` |
| panel | `#faf9fc` | `#23202d` |
| ink | `#1c1830` | `#eeecf5` |
| text | `#252139` | `#dcd9e6` |
| muted | `#5b5670` | `#aaa5bb` |
| rule | `#d7d4e0` | `#343041` |
| frame | `#84809a` | `#827d96` |
| steel | `#e2dfea` | `#2a2735` |
| steel2 | `#ccc8d8` | `#363244` |
| signal | `#6b46e5` | `#9d82ff` |
| on | `#ffffff` | `#15121f` |
| hi | `#ab95ff` | `#c4b5ff` |
| acc | `#5634c9` | `#b3a0ff` |
| soft | `#e6defe` | `#2d2550` |
| onBoard | `#ab95ff` | `#9d82ff` |
| board | `#211d35` | `#211d35` trộn 14% đen |

