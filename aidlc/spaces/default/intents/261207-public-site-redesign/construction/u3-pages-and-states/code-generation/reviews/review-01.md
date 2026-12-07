## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-07
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | apps/web/src/app/globals.css > `.tag-filter a[data-active='true']::before` (content: '2713') và `.back-link::before` (content: '2190') | Dấu tích và mũi tên là chuỗi trong `content` của pseudo-element. Spec và `frontend-components.md` nói chúng "không đọc" vì là nội dung CSS, nhưng trình đọc màn hình hiện đại vẫn đọc nội dung `::before` và gộp vào tên liên kết (ví dụ "check mark dotnet (selected)", "leftwards arrow Projects"). Tiêu chí "dấu trang trí không bị đọc" chưa đạt thật. | Dùng cú pháp có chữ thay thế rỗng, `content: '2713' / ''` và `content: '2190' / ''`, hoặc chuyển sang nền/mask; thêm một dòng vào `css.test.ts` kiểm cú pháp đó. | New |
| R-02 | Minor | apps/web/src/__tests__/u3-pages/css.test.ts > describe 'new CSS of the unit (NFR4)' > it 'keeps its at-rules balanced' | Ca này chỉ gọi `atRule(globals, '@media (min-width: 40rem)')` rồi `toContain('{')`; kết quả luôn có `{` nên ca không bao giờ fail (vacuous). Ngoài ra FR6.2 trong spec nêu `.timeline` trong danh sách kiểm `overflow-wrap: anywhere`, nhưng `css.test.ts` chỉ kiểm `.page h1` và `.tag-filter a`. | Xóa ca vacuous hoặc thay bằng kiểm cân bằng ngoặc thật (đếm `{` và `}` của toàn tệp); thêm một ca khẳng định `.timeline` (hoặc phần tử tiêu đề mốc) có `overflow-wrap: anywhere`. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/construction/u3-pages-and-states/code-generation/traceability.json > coverage FR2.2, FR3.6, FR4.1, FR4.2, FR6.2 | Target của FR2.2, FR3.6, FR4.1, FR4.2 là tệp nguồn, không phải tệp test (test tương ứng có ở `projects-pages`, `error-page`, `cv-privacy`). Target FR6.2 là `css.test.ts` nhưng đó chỉ là kiểm chuỗi CSS; bằng chứng thật cho "không tràn ngang ở 360 px" nằm ở ca e2e chưa chạy được. Các target đều tồn tại và không sai, nhưng chưa nói được "test nào chứng minh". | Thêm target test cho từng FR (hoặc ghi cả nguồn lẫn test), và với FR6.2 ghi thêm `tests/e2e/specs/u3-pages-and-states.spec.ts` kèm chú thích "chưa chạy" để người duyệt thấy mức bằng chứng thật. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/construction/u3-pages-and-states/code-generation/code-summary.md > Kết quả kiểm (thật) > Coverage riêng các tệp U3 | Số coverage riêng của `ErrorPage.tsx`, `TagFilter.tsx`, `projects/page.tsx` được ghi là "chưa đọc được", nên mục tiêu riêng ≥ 80% của `unit-test-instructions.md` chưa được chứng minh cho ba tệp này (chỉ có tổng 97,47%). Nhìn test thì ba tệp đều được chạy bởi các ca nêu trên, nên rủi ro thấp. Ngoài ra `unit-test-instructions.md` mô tả ca i18n `project.back` thuộc `css.test.ts` trong khi thực tế nằm ở `tag-filter.test.tsx`. | Chạy lại lệnh coverage riêng theo `unit-test-instructions.md` và ghi số từng tệp; sửa dòng mô tả `css.test.ts` cho khớp. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `pnpm --filter web exec vitest run src/__tests__/u3-pages src/__tests__/u3/pages.test.tsx src/__tests__/u3/components.test.tsx` (chạy trong apps/web) | PASS: 7 file, 112 ca | Khớp với code-summary; ca mới có khẳng định thật về class, thứ tự DOM, href theo locale, ẩn khối rỗng, không `reveal`. |
| `pnpm lint` (apps/web) | sạch | Không lỗi eslint. |
| `tsc -p tsconfig.json --noEmit` (apps/web) | sạch | Không lỗi kiểu. |
| `git status` / `git diff --stat` | Chỉ đổi `globals.css`, 4 trang, `ErrorPage.tsx`, `en.ts`, `vi.ts`, test mới và e2e spec | `packages/design-tokens`, `apps/admin`, `CvAction`, `ProjectCard`, `MarkdownContent`, `localized.ts`, `TagFilter.tsx` và `vitest.config.ts` không đổi; ngưỡng `lines: 80` giữ nguyên. Không có scope creep. |
| e2e Playwright | Không chạy (không có trình duyệt/stack) | Đã khai báo trung thực trong code-summary; đọc spec thì hợp lý (selector khớp testid thật, `expectNoHorizontalOverflow` và axe helper có sẵn trong `tests/e2e/support/page-checks.ts`). Test e2e cũ (`u3-public-site`, `skeleton`) chỉ dùng testid không đổi nên không bị ảnh hưởng. |

**Đối chiếu yêu cầu và quyết định**

- FR2.1: chip chọn có nền `color-mix` nhạt, viền nhấn, dấu tích, `font-weight` đậm; không có chip "Tất cả" (Q3); `tag-clear` được `.tag-filter a` bắt nên không cần sửa `TagFilter.tsx`; vùng bấm 2.75rem. Đạt.
- FR2.2: liên kết `project-back` là phần tử đầu của article, `project.back` có ở EN ("Projects") và VI ("Dự án"); `ul.tags` ẩn khi rỗng; `.reading` chỉ nằm trên các `section` Markdown, khối số liệu không có (có test); không `reveal`. Đạt.
- FR3.6: `ErrorPage` chỉ đổi class nút và CSS; DOM, testid, h1 duy nhất giữ nguyên; không thêm "Thử lại" (Q4). Đạt.
- FR4.1: `header.page-header` bọc h1, tên (chỉ khi có) và `CvAction`; bốn section CV có `reveal`, header không có; lưới 2 cột từ 40rem. Đạt.
- FR4.2: `div.reading` bọc `MarkdownContent`, h1 và dòng cập nhật ở chiều rộng chung; không `reveal`. Đạt.
- FR6.1, FR6.2: trạng thái rỗng được test ở cấp component; `overflow-wrap: anywhere` cho `.page h1` và `.tag-filter a`; kiểm tràn ngang thật chỉ có ở e2e chưa chạy (đã nêu ở Minor 3).
- Sai lệch trong code-summary (header CV không thêm phần tử cột trái, việc dùng `sed -i.bak` một lần và đã dọn, hàm `rule()` bỏ qua rule dạng danh sách) đều được giải thích hợp lý và đầy đủ so với diff thực tế.
- Truy cập: contrast của `--pf-accent` trên nền đã nằm trong cặp token được kiểm ở `packages/design-tokens`; chữ chip chọn dùng `--pf-foreground` trên nền nhạt nên đủ; focus dùng `:focus-visible` toàn cục; CSS không có `url(` ngoài nguồn, không script mới, không phụ thuộc JavaScript.

### Summary

Unit được cài đặt đúng spec và các quyết định Q1 đến Q6, không có thay đổi ngoài phạm vi, 112 ca test chạy xanh cùng lint và tsc sạch; chỉ còn các điểm Minor (nội dung `content` CSS vẫn bị trình đọc màn hình đọc, một ca CSS vacuous, traceability và coverage từng tệp chưa đủ chặt) và phần e2e/axe/Lighthouse còn phải xác nhận ở Build and Test.
