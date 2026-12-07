# Build and Test Summary – public-site-redesign

## Trạng thái build và điều kiện

- Build `pnpm --filter web build`: thành công. Lint, `tsc --noEmit`, Vitest 433 ca: xanh. Điều kiện: Node ≥ 24.15, pnpm, `API_INTERNAL_URL`, `SITE_URL`, `REVALIDATE_SECRET` (xem `build-instructions.md`).
- Phạm vi code: chỉ `apps/web` và test; `packages/design-tokens`, `apps/admin` không đổi.

## Các loại test đã có

- Unit và component (Vitest + React Testing Library, jsdom): 24 file, 433 ca.
- E2E Playwright (Chromium thật): các spec của U1, U2, U3, `u3-public-site`, `skeleton`; axe và ảnh chụp so sánh nằm trong các spec này.
- Integration: `integration-test-instructions.md` (chiến lược Standard).
- Không sinh `performance-test-instructions.md` và `security-test-instructions.md`: chiến lược Standard, không có NFR kind tương ứng; Lighthouse và CSP nằm trong ma trận bên dưới.

## Kỳ vọng coverage

Sàn 80% line coverage cho toàn bộ UI web (không hạ). Kết quả toàn bộ web: lines 98.21%. Coverage U3 riêng: `cv/page.tsx` 86,36%, `privacy/page.tsx` 100%, `projects/[slug]/page.tsx` 100%.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T-COV-WEB | team.md Testing Posture; Testing Contract scope floor | Line coverage ≥ 80% toàn bộ web | 98.21% lines, 433 ca pass | `pnpm --filter web test:coverage` (jsdom), `test-results.md` | build-and-test | Met |
| T-COV-BACKEND-ADMIN | team.md Testing Posture ("toàn bộ backend và toàn bộ UI web + admin") | ≥ 80% backend và admin | Không đổi trong intent này (`git diff --exit-code` thoát 0); chưa chạy `dotnet test` và test admin | `test-results.md` | build-and-test | Unverified |
| T-VERIFY-CMD | `verification-command.txt` đã duyệt | Test, lint, tsc đều thoát 0 | Thoát 0 cả ba | `test-results.md` | build-and-test | Met |
| T-VERIFY-PS1 | CLAUDE.md, team.md | `pwsh -File scripts/verify.ps1` xanh | Chưa chạy (không có `pwsh`, `dotnet`) | không có | build-and-test (chủ dự án chạy) | Unverified |
| T-CI | Testing Contract ("Run the selected tests in CI before merge") | Test chạy trong CI trước merge | Không áp dụng: kế hoạch bỏ qua CI Pipeline | `aidlc-state.md`: `ci-pipeline — SKIP` | n/a | N/A |
| NFR1 | requirements.md NFR1 | Lighthouse ≥ 95 (Perf, A11y, BP, SEO) cho `/` và `/vi`, mobile và desktop | Chưa đo | không có | test.yml / chủ dự án chạy Lighthouse CI | Unverified |
| NFR2 | requirements.md NFR2 | Không thanh cuộn ngang 360–1920 px, sáng và tối | Spec quét độ rộng pass trong Chromium thật; 1920 px chưa chắc nằm trong quét | `u1`/`u2`/`u3` e2e, `test-results.md` | build-and-test | Met |
| NFR3 | requirements.md NFR3 | axe không lỗi nghiêm trọng; reduced-motion tắt hiệu ứng; có `h1`, `main`, `nav`, `footer` | axe sáng/tối pass, `reducedMotion` pass trong Chromium thật; test DOM cho landmark pass | e2e + Vitest | build-and-test | Met |
| NFR4 | requirements.md NFR4 | Không nới CSP, ảnh chỉ `/media/...` | `watchPolicyViolations` không thấy vi phạm trong Chromium thật | e2e | build-and-test | Met |
| NFR5 | requirements.md NFR5 | Test hiện có của `apps/web` và e2e vẫn xanh | Vitest xanh; e2e còn 1 lỗi chưa điều tra (`works the other way round`) và test tải PDF cần API thật | `test-results.md` | build-and-test | Unverified |
| NFR6 | requirements.md NFR6 | Ảnh chụp so sánh 360/768/1280 EN/VI sáng/tối; Lighthouse; chủ site duyệt | Chưa có ảnh tham chiếu (24 spec lỗi vì thiếu baseline); chưa đo Lighthouse | `test-results.md` | build-and-test (chủ dự án tạo baseline) | Unverified |
| NFR7 | requirements.md NFR7 | Nội dung và dock dùng được khi tắt JavaScript | Spec `javaScriptEnabled: false` pass trong Chromium thật | `u3-public-site.spec.ts` | build-and-test | Met |

## Đánh giá sẵn sàng

- Build-ready: có (web).
- Test-ready: một phần. Unit và component xanh; E2E chạy được trong Chromium thật nhưng cần image e2e để có ảnh tham chiếu và API thật.
- Deployment-ready: chưa. Cần `verify.ps1`, `test.yml` (gồm Lighthouse), tạo ảnh tham chiếu, xem trang chạy thử.

## Tồn đọng và giới hạn

- Các mục `Unverified` ở trên đều do môi trường (không `pwsh`/`dotnet`/Docker/Lighthouse) hoặc cần dữ liệu thật; không có mục nào `Not Met`. Không hạ ngưỡng nào.
- `NFR1`–`NFR7` không có Unit nào gắn trong traceability của code-generation nên `cross-unit-traceability.md` ghi chúng là chưa phủ theo công cụ; ma trận trên là nơi chúng được kiểm.
- Sai lệch mockup có chủ đích: không có chip "Tất cả" (U3 Q3), không có nút "Thử lại" ở trang lỗi (U3 Q4).
- R-17 (ảnh bìa tải lỗi) chưa xử lý.
- Minor còn lại của reviewer U3: nội dung CSS `content` của dấu tích và mũi tên vẫn được trình đọc màn hình đọc (nên dùng `content: '…' / ''`); một ca trong `css.test.ts` ("keeps its at-rules balanced") luôn pass; `overflow-wrap` của `.timeline` chưa được kiểm; mục tiêu traceability của FR2.2, FR3.6, FR4.1, FR4.2 trỏ tới file nguồn; coverage riêng của `ErrorPage`, `TagFilter`, `projects/page.tsx` chưa ghi; ghi chú U3 nói ca `project.back` nằm ở `css.test.ts` nhưng nó nằm ở `tag-filter.test.tsx`. Minor của U1 và U2 giữ nguyên như đã ghi ở checkpoint tương ứng.
