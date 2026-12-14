<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-13T14:00:00Z — Interpretation: khôi phục bản nháp ở trình duyệt có phiên bản khác bản trên máy chủ đi qua `ConflictDialog`, không ghi đè.
- 2026-12-13T14:00:00Z — Interpretation: chèn thành phần hoặc ảnh khi ô nhập chưa có focus thì chèn vào cuối văn bản (không phải vị trí 0).
- 2026-12-13T14:00:00Z — Interpretation: trang chính sách mà API trả 404 (nháp ở cả hai ngôn ngữ) hiện `LanguageNotice` và `noindex`, không gọi `notFound()` (BR2.4); dự án không tồn tại vẫn 404.
- 2026-12-13T14:00:00Z — Interpretation: `availableLanguages` của API quyết định ngôn ngữ nào có; thiếu trường (API cũ) thì suy từ tiêu đề có chữ.
- 2026-12-13T14:00:00Z — Interpretation: một thành phần ngoài danh sách bị bỏ khỏi trang công khai (hợp đồng của `unknown-component`); API từ chối lúc lưu nên không xảy ra với nội dung đã lưu.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

- 2026-12-13T12:40:00Z — Deviation: giữ hằng số lưu trữ cũ (`PublishableContent.TitleMaxLength` 200, `Project.SummaryMaxLength` 500, dùng cho cột và cho Post); giới hạn mới 120 và 300 nằm ở `WriteLimits` và chỉ áp ở đường ghi (BR1.2). Coordinator đã chấp nhận.
- 2026-12-13T12:40:00Z — Interpretation: cú pháp `figure` là `:::figure{src="/media/<uuid>" alt="..."}` kèm chú thích là nội dung khối; ghi trong `contracts/markdown/README.md`. Bộ dựng .NET tự tách khối `:::` (không dùng phần mở rộng Markdig) để lỗi có dòng và cột chính xác; phía web dùng `remark-directive` cộng một plugin nhỏ (`directives.ts`) đổi thành phần ngoài danh sách thành văn bản.
- 2026-12-13T12:40:00Z — Interpretation: migration dừng ở bước kiểm tra trước nếu tiêu đề > 120 hoặc tóm tắt > 300 (theo Step 2 của kế hoạch), dù BR1.2 nói dữ liệu cũ vẫn hiển thị; không tự cắt dữ liệu.
- 2026-12-13T14:00:00Z — Deviation: thêm một chỗ lưu thứ ba ở trình duyệt, `apps/admin/src/lib/draftStorage.ts` (localStorage, khóa `pf-admin-draft:`, chỉ chữ và số phiên bản, TTL 7 ngày), mở rộng NFR1.35 vốn kể hai chỗ; theo BR11.x, không lưu bí mật.
- 2026-12-13T14:00:00Z — Deviation: thêm mục sidebar `nav.pages` (`/pages`) cho trang chính sách; kế hoạch chỉ nói thêm `to` cho các mục có sẵn. Test sidebar u4 đổi số mục bị làm mờ từ 6 xuống 2.
- 2026-12-13T14:00:00Z — Deviation: sửa hai tệp dùng chung của U4/U5: `ModalDialog` (thêm `size`, `max-h-[90vh] overflow-y-auto`) và `components/ui/button.tsx` (thêm `ref`), cùng `InUseDialog` (hậu tố cho `sitepage`, `profile`). Không đổi hành vi cũ.
- 2026-12-13T14:00:00Z — Deviation: `ReservedMemoryMb` của `compose-rules.ps1` giảm 256 → 128 (kế hoạch chỉ nói "cập nhật"): `api` 640m làm tổng 2688 > trần 2560; trần giữ nguyên, phần dự trữ cho Umami của Unit sau bị co lại và Unit đó phải tính lại ngân sách. Pester thêm kiểm `api` = 640m và trần = 2560.
- 2026-12-13T14:00:00Z — Deviation: `proxy.ts` cho đường dẫn `/internal/csp-report` đi qua bức tường `/internal` (404 cho lưu lượng tunnel); mọi đường `/internal/*` khác vẫn 404. Tunnel phải thêm route `^/internal/csp-report` trước rule 404 (ghi ở `deploy/README.md` mục 1.13 và 3.4).
- 2026-12-13T14:00:00Z — Deviation: `logger.ts` thêm ba trường vào danh sách cho phép (`directive`, `blocked`, `page`) cho dòng `csp violation`; chỉ chứa chỉ thị, origin bị chặn và đường dẫn trang.
- 2026-12-13T14:00:00Z — Deviation: `nginx.conf` và `nginx.e2e.conf` nạp `/tmp/csp-report.conf` (do `40-runtime-config.sh` ghi lúc khởi động) và CSP kết thúc bằng `$csp_report_uri`; test u4 `container-files` đổi chuỗi mong đợi cho khớp. CSP vẫn một chuỗi duy nhất ở cả hai tệp.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-13T14:00:00Z — Tradeoff: bộ đếm 30 báo cáo mỗi phút ở tuyến CSP nằm trong bộ nhớ một tiến trình, tối đa 2000 nguồn; đầy thì nguồn mới được nhận mà không nhớ, để bộ nhớ không tăng. Chấp nhận vì chỉ có một web container.
- 2026-12-13T14:00:00Z — Tradeoff: test script `40-runtime-config.sh` chạy bằng `sh` thật và bị bỏ qua (skipIf) khi máy không có shell POSIX; trên Windows có Git Bash thì chạy.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-13T12:20:00Z — BLOCKER: sau khi tôi đọc kế hoạch (có mục `## Testing Contract` với khối json), `code-generation-plan.md` bị sửa lúc 19:16:26 (+0700) và mất toàn bộ mục `## Testing Contract` (23.584 → 16.468 byte); tôi không sửa file này. Hook PreToolUse từ chối mọi ghi vào `src/`, `apps/`, `tests/` và các lệnh shell không đọc được cho tới khi kế hoạch có lại khối json và được duyệt lại bằng `aidlc engine orchestrate next`. Đã dừng tại đây; chưa tick bước nào.
- 2026-12-13T12:20:00Z — Đã làm trước khi bị chặn (Step 1, chưa tick vì chưa kiểm tra bộ chạy test hoàn chỉnh): thêm `Markdig` 1.6.0 (BSD-2-Clause) vào `Directory.Packages.props` và `Portfolio.Application.csproj` (kèm `EmbeddedResource` trỏ `contracts/markdown/allowlist.json`), `remark-directive` 4.0.0 (MIT) vào `apps/web`, tạo `contracts/markdown/allowlist.json` và `README.md`, cập nhật `packages.lock.json` và `pnpm-lock.yaml`; Docker Desktop do tôi khởi động và hiện chạy.
- 2026-12-13T14:00:00Z — Open question: E2E Playwright (bốn spec mới, chuỗi `admin-content-*` trong `playwright.config.ts`) đã viết, đã qua typecheck và lint nhưng CHƯA chạy: cần stack Docker E2E đầy đủ và PostgreSQL của host (`scripts/e2e.ps1`), và chủ dự án tự chạy kiểm tra. Các `data-testid` trong spec lấy từ mã giao diện, chưa thử trên trình duyệt thật.
- 2026-12-13T14:00:00Z — Open question: route Tunnel `^/internal/csp-report` trên apex và `portfolio-admin` chưa tồn tại; cần chủ dự án thêm trước khi tin báo cáo CSP (mất báo cáo không làm hỏng trang).
- 2026-12-13T14:00:00Z — Open question: đo RAM `api` khi xem trước 100.000 ký tự đồng thời (5 bản cùng lúc) chưa làm; thuộc Build and Test/deploy.
- 2026-12-13T16:00:00Z — Open question (trạng thái cuối ngày): E2E đã chạy nhiều vòng, lần cuối 143 test qua, 1 lỗi, 3 không chạy. Đã sửa trong lúc chạy: ba Dockerfile (web, api, migrator) thiếu `contracts/markdown/allowlist.json`; spec dự án (tiêu đề tiếng Việt mang mốc thời gian, `save-status` là `saved` sau khi lưu mục đã có); spec editor (sau khi chọn ảnh focus ở ô soạn thảo); app: `MarkdownEditor` trả focus về nút mở khi đóng hộp thoại chọn ảnh bằng Escape/Cancel. Còn lỗi: `admin-u6-profile-experience-skill.spec.ts:44`, `getByTestId('link-url-error')` khớp 4 phần tử (strict mode) vì mỗi dòng liên kết có một thẻ lỗi; cần khoanh vào dòng vừa thêm (`link.getByTestId('link-url-error')`). Ba test sau đó (Kinh nghiệm, Kỹ năng) chưa chạy lần nào. Cơ sở dữ liệu E2E được giữ giữa các lần chạy: nếu một lần chạy hỏng giữa chừng thì xóa dự án `e2e-content-%` còn sót trước khi chạy lại. Sau khi E2E xanh cần chạy lại `scripts/verify.ps1` vì mã admin đã đổi sau lần verify xanh trước.
