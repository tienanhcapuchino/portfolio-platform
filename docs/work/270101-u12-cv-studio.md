# U12 CV Studio (cỡ L, 01/01/2027)

Nhánh: `feat/u12a-cv-composition` · Unit: U12 · Trạng thái: đã merge (PR #105, 02/01), chờ deploy

## Mục tiêu

Chủ dự án tự cấu hình CV PDF trong admin: mẫu, màu, thứ tự và bật tắt mục, chọn dự án, gộp freelance, xem trước theo ngôn ngữ, đặt làm mẫu đang dùng. Xong khi `/api/public/cv.pdf` vẽ theo mẫu đã publish, chưa publish thì giống hiện nay.

Ngoài phạm vi (R2): kéo thả, Undo/Redo nhiều bước, font thứ hai, nhiều variant, lịch sử revision đầy đủ. Không đụng `apps/web` và hai endpoint public (đường dẫn, mã trả về).

## Hiện trạng (HEAD `d5f0351`)

Viết tắt: `App` = `src/Portfolio.Application/Cv`, `Infra` = `src/Portfolio.Infrastructure/Cv`.

| Chỗ           | Code hiện tại                                                                                                                                                                 | Cần đổi                                                     |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Lọc dự án     | `Infra/CvDataReader.cs:48` dùng `IsPublic` (trạng thái chung); `App/CvAvailability.cs:82-84` chỉ xét có title, body. Unpublish EN mà còn chữ EN thì CV EN vẫn có (trái BR2.8) | Cờ theo ngôn ngữ như `Content/PublicContentReader.cs:54-55` |
| Composition   | `App/CvAvailability.cs:78-125`: mọi dự án, 3 case đầu có highlights và link; `:32` chỉ Work                                                                                   | Nhận settings                                               |
| Mẫu PDF       | `Infra/QuestPdfCvRenderer.cs:42-46` thứ tự mục cố định; `:85,104,110,127-128` năm màu cố định                                                                                 | Tách Classic, thêm Professional                             |
| Fingerprint   | `App/CvContentFingerprint.cs:14`                                                                                                                                              | Tính cả settings                                            |
| Cổng render   | `Infra/CvPdfService.cs:25` một semaphore; `:101` timeout 10 s gồm cả chờ cổng                                                                                                 | Preview chờ ngắn                                            |
| Dữ liệu CV    | `App/CvSource.cs:25-35` dự án không có Id                                                                                                                                     | Thêm Id, cờ ngôn ngữ                                        |
| Bundle        | `scripts/lib/bundle-size.mjs:11,68-77`: 250 KB, chỉ đếm `.js`                                                                                                                 | Tách ngân sách, đếm cả `.mjs`                               |
| CSP admin     | `deploy/admin/nginx.conf:20`, ghim ở `apps/admin/src/__tests__/u1/container-files.test.ts:20`                                                                                 | Không đổi                                                   |
| Quy ước admin | `Endpoints/ContentWriteHttp.cs:24-37` (`If-Match`), `:59-72` (409/422); `Admin/AdminGroupFilters.cs:39-49` (header, Origin, 4 KB, no-store)                                   | Dùng lại                                                    |

## Thiết kế

### Settings v1 (đề xuất, xem Q1)

- `schemaVersion: 1`, `template: classic | professional`.
- `colors`: `heading, body, secondary, link, divider` (hex). Bốn màu chữ phải đạt 4.5:1 trên nền trắng; `divider` được miễn; dấu `|` giữ cố định trong template.
- `sections`: đủ 5 id `summary, experience, education, projects, skills`, mỗi id một lần, kèm `visible`. `experience` luôn hiện.
- `projects`: `mode: auto | manual`, `ids` (manual: 1-3, không trùng). `includeFreelance: bool`.
- Cỡ chữ và font (Geist Regular, Bold) cố định trong template.
- Default = preset Classic: thứ tự Summary, Experience, Education, Projects, Skills; màu đúng `Colors` QuestPDF đang dùng; auto, không freelance.

### Composition

- Manual: ID đã chọn đứng đầu theo thứ tự chọn, là case chi tiết; dự án public còn lại của ngôn ngữ ở dạng ngắn theo `Ordered`, trừ ID đã chọn. ID hết public: public bỏ qua, không dồn dự án khác lên; admin báo lỗi trường.
- Auto: như hiện nay.
- Freelance: Work và Freelance chung danh sách `CvData.Work` theo đúng thứ tự reader (`DisplayOrder`, tháng, Id). Vẫn cần ít nhất một Work.
- Trang HTML vẫn sắp theo tháng (`apps/web/src/app/[locale]/cv/page.tsx:43-45`), có thể khác PDF: ghi ở ADR-0048.

### Lưu trữ (U12b)

Một bảng `cv_layouts`: `language` PK, `draft` jsonb, `version` int, `published` jsonb null, `published_version` int, `previous_published` jsonb null, `published_at`, `created_at`, `updated_at`. Khóa dòng bằng `SELECT ... FOR UPDATE`; lần lưu đầu insert, trùng PK trả 409. Public đọc `published`; null hoặc không đọc được thì default và ghi log.

### API (`/api/admin/cv-layout/{lang}`, U12b)

| Method          | Việc                                                                                 | Version                                                       |
| --------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| GET             | draft, published, version, catalog (preset, giới hạn), dự án chọn được               |                                                               |
| PUT             | lưu draft                                                                            | `If-Match`, lần đầu 0                                         |
| POST `/preview` | settings chưa lưu → `{ pdf (base64), pageCount, fingerprint }`, cũng dùng cho Export |                                                               |
| POST `/publish` | draft → published, bản cũ vào `previous_published`                                   | `If-Match` = draft; body `publishedVersion` (cần hai version) |
| POST `/restore` | đổi chỗ published và bản trước (một bước)                                            | body `publishedVersion`                                       |

Lỗi 422 `validation_failed` kèm `errors[]`, 409 `version_conflict` kèm `current`, 403 thiếu header/Origin, thiếu dữ liệu CV thì `cv_unavailable`. Không thêm CSRF token. Preview có rate limit riêng `admin-cv-preview`, xin cổng render tối đa 500 ms, bận thì 503 `cv_renderer_busy`, không lưu cache. OpenAPI: `pwsh scripts/update-contract.ps1`.

### Màn admin (U12c)

- Route CV Studio (`React.lazy`), mục mới trong `SIDEBAR_ITEMS`, chuỗi song ngữ trong `apps/admin/src/i18n/`. Phân biệt ngôn ngữ giao diện với ngôn ngữ CV đang sửa.
- Form theo catalog, sắp mục bằng nút lên/xuống, bản chưa lưu dùng `lib/draftStorage.ts`, hộp xác nhận publish.
- Preview: debounce 700 ms, chỉ một request đang bay, 503 thì thử lại.
- PDF.js `pdfjs-dist` `6.5.438` (pin, Apache-2.0): worker đóng gói qua `?url`, `getDocument({ data, isEvalSupported: false })`, `destroy()` task cũ. Lỗi worker: báo lỗi và nút Export. Cần decoder wasm thì dừng và hỏi.
- Ngân sách: 250 KB gzip cho JS admin trừ PDF.js; 550 KB riêng cho chunk `pdfjs-*` và worker. Worker là `.mjs`, script hiện không đếm, phải đếm cả hai đuôi.
- nginx admin phải trả `.mjs` kiểu JavaScript (`nosniff` sẽ chặn worker nếu sai); kiểm trên image thật.

### ADR

ADR-0048 (viết ở U12a) amend ADR-0013: PDF có thể khác trang CV về mục và thứ tự; ghi hai ngân sách bundle. Dòng 0013 trong `docs/adr/README.md` đổi thành "Amended by ADR-0048".

## Phần, tiêu chí chấp nhận, task

Cả U12 làm trên `feat/u12a-cv-composition` theo thứ tự U12-0 → U12a → U12b → U12c, xong hết mới mở một PR. Một phần chỉ bắt đầu khi `quick.ps1` của phần trước xanh.

Mỗi task: viết test trước, thấy đỏ, sửa, xanh, rồi `pwsh scripts/quick.ps1`. Lệnh tầng 2: `dotnet test tests/Portfolio.UnitTests --filter FullyQualifiedName~Cv`.

### Phần 1: U12-0 lọc dự án theo ngôn ngữ (S, đổi prod đúng BR2.8)

- [x] AC1 Publish VI, unpublish EN, còn chữ EN: CV EN không có, CV VI có.
- [x] AC2 Đảo lại (unpublish VI): CV VI không có.
- [x] AC3 Dự án hẹn giờ đã tới giờ vẫn có ở ngôn ngữ đủ title, body.
- [x] AC4 Dự án chưa tới giờ, draft, trong thùng rác không có.
- [x] AC5 Dự án bị ẩn một ngôn ngữ không chiếm chỗ case của ngôn ngữ đó.
- [x] AC6 Test CV cũ xanh, không sửa.

Task:

- [x] T1 (AC1-AC4) `CvSourceProject` thêm `ShownVi`, `ShownEn` (mặc định true); reader lọc `IsPublicInAnyLanguage` và chiếu hai cờ. Test: `CvDataReaderTests`.
- [x] T2 (AC5, AC6) `CvAvailability.Projects` lọc theo cờ. Test: `CvProjectsTests`. Thêm dòng CHANGELOG.

Tầng 1-2: `pwsh scripts/quick.ps1 -Integration 'FullyQualifiedName~Cv'`.

### Phần 2: U12a composition (M, không DB, không UI, prod không đổi hành vi)

- [x] AC1 Default: thứ tự mục, dự án, highlights, cỡ chữ như cũ; `CvPdfTypeTests` xanh không sửa.
- [x] AC2 Preset Classic và Professional qua validator; màu Classic khớp `Colors` QuestPDF.
- [x] AC3 Validator từ chối: tương phản dưới 4.5:1, mục thiếu/trùng, ẩn experience, ID trùng, quá 3.
- [x] AC4 Đổi thứ tự hoặc ẩn mục thì render theo đúng; Professional chỉ dùng Regular, Bold.
- [x] AC5 Manual: dự án ngoài trang chủ làm case được; đảo 3 ID thì đảo case.
- [x] AC6 Manual có ID hết public: bỏ qua, không dồn dự án khác lên.
- [x] AC7 Bật freelance giữ thứ tự admin; tắt thì như cũ; chỉ có freelance thì CV không khả dụng.
- [x] AC8 Đổi bất kỳ setting nào thì fingerprint đổi.

Task:

- [x] T3 (AC2, AC3) `Domain/Content/CvLayout.cs` (đặt ở Domain vì bảng `cv_layouts` giữ nó) (settings, preset, validator). Test: `CvLayoutRulesTests`.
- [x] T4 (AC5-AC7) `CvSourceProject.Id`; `CvAvailability.Build(source, language, layout)`. Test: `CvLayoutCompositionTests`.
- [x] T5 (AC1, AC4) `CvData` mang layout; renderer tách Classic, Professional. Test: characterization trên render model, cộng so ảnh trang QuestPDF trước và sau khi tách.
- [x] T6 (AC8) Fingerprint gồm settings. Test: `CvPdfServiceTests`.
- [x] T7 ADR-0048, log ADR, CHANGELOG.

Tầng 1-2: `pwsh scripts/quick.ps1 -Integration 'FullyQualifiedName~Cv'`.

### Phần 3: U12b lưu trữ, API, contract (M, prod không đổi tới khi publish; `/review`)

- [x] AC1 Migration chỉ thêm bảng; `HasPendingModelChanges()` false.
- [x] AC2 Chưa có dòng: GET trả version 0 và default; PUT `If-Match: 0` tạo dòng.
- [x] AC3 Version cũ, hoặc hai lần lưu đầu đồng thời: 409 kèm `current`.
- [x] AC4 Settings sai hoặc ID không public ở ngôn ngữ đó: 422 theo trường.
- [x] AC5 Thiếu phiên: 401; thiếu header hoặc sai Origin: 403.
- [x] AC6 Draft không ảnh hưởng PDF public; publish thì có; restore trả về bản trước.
- [x] AC7 Preview trả PDF, số trang, fingerprint; không đổi cache public, không ghi sự kiện tải.
- [x] AC8 Cổng bận: preview 503 trong khoảng 500 ms; quá giới hạn: 429.
- [x] AC9 Publish và khôi phục không ghi nội dung CV hay cookie vào log.
- [x] AC10 OpenAPI và `schema.d.ts` khớp.

Task:

- [x] T8 (AC1) Entity, cấu hình EF, migration (`dotnet ef` sẽ hỏi quyền). Test: `CvLayoutSchemaTests`.
- [x] T9 (AC2-AC6, AC9) Repository, service, endpoint; public đọc `published`. Test: `CvLayoutApiTests`.
- [x] T10 (AC7, AC8) Preview trong `CvPdfService`, rate limit trong `appsettings.json`. Test: `CvPdfServiceTests`, `CvLayoutApiTests`.
- [x] T11 (AC10) Contract, CHANGELOG, `/review`.

Tầng 1-2: `pwsh scripts/quick.ps1 -Integration 'FullyQualifiedName~Cv'`.

### Phần 4: U12c CV Studio theo prototype (L, có `/review`)

- [x] AC1 Sửa, lưu, tải lại cho từng ngôn ngữ; 409 và 422 hiện đúng.
- [x] AC2 Sắp mục, chọn dự án dùng được bằng bàn phím, giữ focus, báo vị trí mới.
- [x] AC3 Xem trước hiện đủ trang và số trang; đổi liên tục chỉ một request.
- [x] AC4 Worker lỗi: hiện lỗi và Tải PDF vẫn dùng được.
- [x] AC5 Publish (liệt kê nội dung) và khôi phục có hộp xác nhận.
- [x] AC6 Bản chưa lưu còn lại sau tải lại trang và khi đổi ngôn ngữ.
- [x] AC7 Khóa i18n đủ EN, VI.
- [x] AC8 Ngân sách bundle tách hai phần, đếm cả `.mjs`, trang khác không tải PDF.js.
- [x] AC9 CSP không đổi, `container-files.test.ts` xanh, `.mjs` trả kiểu JavaScript.
- [x] AC10 Professional theo prototype; Classic không đổi một lệnh vẽ.
- [x] AC11 Bộ màu: 2 bộ trong code, bảng `cv_palettes` tạo sẵn 2 bộ; thêm, đổi tên, ghi đè, xoá dưới `If-Match`; vẫn một migration.

Task:

- [x] T12 Prototype `prototype-cv-studio.html`, chủ dự án duyệt.
- [x] T13 (AC1, AC2, AC5-AC7) `features/cv-studio/`. Test: `cv-studio.test.tsx`.
- [x] T14 (AC3, AC4) `PreviewPane`, `pdfjs-engine.ts` (mock `pdfjs-dist` trong vitest).
- [x] T15 (AC8, AC9) `bundle-size.mjs`, MIME nginx. Test: `load-and-bundle.test.mjs`, `container-files.test.ts`.
- [x] T16 Spec `tests/e2e/specs/admin-u12-cv-studio.spec.ts`, CHANGELOG, roadmap.
- [x] T17 (AC10) Renderer Professional. Test: `CvPdfTypeTests`, so lệnh vẽ Classic trước và sau.
- [x] T18 (AC11) `CvPalette`, API, contract, gộp vào `AddCvLayouts`. Test: `CvPaletteApiTests`.
- [ ] T19 Sau deploy: cập nhật tài liệu ở repo này và `portfolio-runbook`.

Khác prototype: tablet và desktop chia cột theo bề rộng khung admin; "đang dùng bộ nào" suy từ mã màu, layout không lưu id bộ; không có Undo.

## Câu hỏi cần chốt

- Q1 File đề xuất `270101-u12-cv-studio.md` không còn trong Downloads nên Settings v1, mẫu Professional và AC suy từ review và code. (Đề xuất: gửi lại file để đối chiếu trước khi duyệt.)
- Q2 Professional trông thế nào? (Đề xuất: một cột, cùng nội dung, khác kiểu header và tiêu đề mục; duyệt bằng PDF mẫu ở U12a.)
- Q3 Mục nào được ẩn? (Đề xuất: tất cả trừ experience.)

## Quyết định

- 01/01: làm ngay form màu trong admin, không chờ prototype; sắp mục, chọn dự án, PDF.js và tách ngân sách bundle vẫn chờ prototype (chủ dự án).
- 01/01: cả U12 chỉ một migration chung (`AddCvLayouts`). Phần sau cần đổi DB thì sửa vào chính migration đó, không thêm cái mới (chủ dự án).
- 01/01 (Claude, trong lúc build, khác thiết kế): lần lưu đầu dùng advisory lock như branding thay vì bắt trùng PK, vẫn trả 409; `CvLayout` đặt ở Domain.
- 01/01: duyệt Mục tiêu, Thiết kế; Q1-Q3 theo đề xuất (chủ dự án).
- 01/01: R1 không chỉnh cỡ chữ và khoảng cách (chủ dự án).
- 01/01: tới phần màn admin (U12c) thì dừng chờ prototype (chủ dự án).
- 01/01: manual theo cách (b), dự án chọn thành case chi tiết theo thứ tự chọn, còn lại dạng ngắn (chủ dự án).
- 01/01: Work và Freelance theo thứ tự admin, không sắp theo tháng (chủ dự án).
- 01/01: cả U12 trên một nhánh `feat/u12a-cv-composition`, làm xong hết mới mở một PR; bỏ cách chia 4 PR (chủ dự án).
- 01/01: giữ PDF.js, nới ngân sách: 250 KB admin trừ PDF.js, 550 KB riêng PDF.js (chủ dự án).
- 01/01 20:58: duyệt prototype CV Studio, Professional vẽ lại, bộ màu lưu DB (chủ dự án).
- 01/01: migration `AddCvLayouts` được tạo lại (id `20270101142013`) để gộp `cv_palettes`; DB local đã áp bản cũ thì phải xoá bảng `cv_layouts` và dòng lịch sử migration cũ.

- 01/01: đồng ý sửa `ContentSchemaTests` (thêm hai bảng mới) và spec e2e CV Studio (`click()` rồi trả lời hộp hỏi; đầu spec đặt lại layout và bộ màu qua API) (chủ dự án).

## Review

01/01, agent `reviewer`, phần 1-3: không có lỗi bảo mật, migration hay luật NEVER.

- Phải sửa, đã xử lý: thêm test AC9 (log) và hai lần lưu đầu đồng thời (bỏ lock thì test đỏ).
- Nên sửa, đã xử lý: layout hỏng không còn làm màn admin lỗi 500; thêm test AC5 sai Origin, AC7, layout bị validator từ chối; cập nhật `01-guideline-ky-thuat.md`; hoàn nguyên `next-env.d.ts`.
- Ghi chú, đã xử lý: publish lại bản không đổi giữ nguyên bản trước; giới hạn `projectIds` cả ở auto.
- Ghi chú, để lại: preview quá 10 s hoặc renderer lỗi trả 500 chung; lỗi DB khi đọc layout public trả 500 như `ICvDataReader`; `pageCount` mới test một trang.

01/01, agent `reviewer`, phần 4 (migration, nginx): không có lỗi phải sửa.

- Đã sửa (test đỏ trước): chỉnh trong lúc đang lưu bị ghi đè; form lồng trong form; tải bộ màu lỗi thì im lặng.
- Để lại: preview đã hỏng thì không thử lại đến khi đổi ngôn ngữ; vùng zoom 135% không cuộn được bằng bàn phím; bản chưa lưu bị bỏ không báo khi version server đã đổi; route import tĩnh thay vì `React.lazy` (PDF.js vẫn tải động); không có test tự động so lệnh vẽ Classic (đã so tay, giống).
- Đã kiểm tay trên image nginx: `.mjs` trả `application/javascript`, đủ header; màn dựng bằng build Linux vẽ được PDF dưới CSP.
- Có từ trước, ngoài U12: `pnpm build` admin trên Windows ra hai bản `AuthProvider` (trang trắng); build Docker không bị.

## Cần bạn chạy

Đã chạy xong (bảng dưới). Còn lại: deploy, rồi publish layout trong admin khi muốn đổi PDF công khai.

## Kết quả bạn gửi

| Ngày        | Lệnh                                                  | Kết quả                                                                                                                                                             |
| ----------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01/01 22:17 | `verify.ps1`                                          | Đỏ 1 bước: `backend tests` (1 trong 675 integration test, `ContentSchemaTests` còn danh sách bảng cũ); 986 unit test xanh; `coverage floor` chờ; các bước khác xanh |
| 01/01 22:55 | `verify.ps1 -Only 'backend tests,coverage floor'`     | Xanh                                                                                                                                                                |
| 01/01       | `e2e.ps1 -Spec admin-u12-cv-studio.spec.ts -Isolated` | Đỏ: spec dùng `check()` trên nút mở hộp hỏi                                                                                                                         |
| 01/01       | `e2e.ps1` (đầy đủ, sau khi sửa spec)                  | Xanh: 318 passed, 0 failed, 0 flaky, 22 phút                                                                                                                        |

## Ship

PR: [#105](https://github.com/tienanhcapuchino/portfolio-platform/pull/105), merge 02/01 · Deploy: chưa · Smoke: tải PDF EN và VI qua trang CV và Ctrl+K.
