## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-07T00:00:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | apps/web/src/components/pages/HomeSections.tsx > ProductionSystem `<span class="production-dot" aria-hidden="true">` | Chấm trang trí được thêm thành một phần tử `span` trong h2, trong khi functional-spec Workflow 3 mô tả "thuần CSS" và đề bài Unit nói không đổi DOM. Sai lệch đã được nêu trong code-summary và có test giữ tên h2 không đổi, nhưng lý do "pseudo-element không gắn được aria-hidden" khá yếu (pseudo-element với `content: ''` vốn không vào cây truy cập). Không ảnh hưởng thứ tự DOM hay testid. | Chủ dự án xác nhận chấp nhận sai lệch tại checkpoint, hoặc chuyển chấm sang `::before` của h2 và sửa tiêu chí FR1.3 trong spec cho khớp. | New |
| R-02 | Minor | apps/web/src/app/globals.css > `.timeline`, `.timeline > li::before`, `.timeline ul` | `.timeline` dùng chung với trang CV (`app/[locale]/cv/page.tsx`, thuộc U3), nên đường dọc, chấm và `list-style: disc` của U2 đổi luôn giao diện trang CV. Đã ghi trong code-summary, nhưng không có test hay ảnh chụp nào cho trang CV ở U2. | Ghi rõ ở checkpoint U2 và để U3 xác nhận/ảnh chụp trang CV; nếu U3 cần kiểu khác thì tách bằng class riêng. | New |
| R-03 | Minor | tests/e2e/specs/u2-home-and-cards.spec.ts > "long strings at 360 px (FR6.2)" | Ca e2e chỉ gán chuỗi 80 ký tự vào link dự án, nhãn số liệu (`dt`) và tag của `featured-projects`. Timeline, nhóm kỹ năng, khối production không được thử, dù traceability trỏ FR6.2 về file này; phần đó chỉ có test chuỗi CSS (`overflow-wrap`) làm bằng chứng. | Thêm tiêu đề timeline và chip kỹ năng vào danh sách phần tử gán chuỗi dài, hoặc ghi trong traceability rằng FR6.2 cho các khối này dựa vào test CSS. | New |
| R-04 | Minor | apps/web/src/__tests__/u2/css.test.ts > "uses 9rem columns, so two fit side by side at 360px" | Dòng `expect(2 * 9 * 16 + 16).toBeLessThanOrEqual(360 - 2 * 24)` chỉ so hai hằng số, luôn đúng bất kể CSS. Phần kiểm thật là `toContain('minmax(9rem')` bằng chuỗi; bằng chứng hai ô cùng hàng nằm ở e2e (đã viết, chạy được trên dev server). | Bỏ dòng số học hoặc rút số từ chuỗi CSS đã đọc; không chặn. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/construction/u2-home-and-cards/code-generation/code-summary.md > Viết nhưng chưa chạy | Chưa có bằng chứng thật cho `pwsh -File scripts/verify.ps1`, axe, Lighthouse, ảnh chụp tham chiếu (ảnh sinh ra đã xóa) và coverage riêng của `ProjectCard.tsx`; tương phản của `.metric-source a` (màu `--pf-primary` trên nền card) và chữ `.reveal` chưa kiểm. Code-summary nêu trung thực các điểm này. | Build and Test chạy `verify.ps1`, Lighthouse/axe (kể cả tương phản liên kết nguồn ở chế độ tối) và tạo ảnh tham chiếu trên image e2e; chủ dự án duyệt ảnh. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `pnpm --filter web exec vitest run src/__tests__/u2` | PASS: 4 file, 53 ca | Đúng với phần tự kiểm; test có khẳng định thật (class `reveal`, `aria-hidden`, `loading`, `null` khi rỗng, hình học SVG, chuỗi CSS). |
| `pnpm --filter web exec vitest run --coverage` | PASS: 19 file, 387 ca; line 98.21% (statements 97.16%); `HomeSections.tsx` 100% dòng | Khớp con số trong code-summary; ngưỡng 80% không bị hạ (`vitest.config.ts` không đổi trong `git status`). |
| `pnpm --filter web lint` | PASS (không lỗi) | Sạch. |
| `pnpm --filter web exec tsc -p tsconfig.json --noEmit` | PASS (không in lỗi) | Sạch. |
| `git status` | Chỉ đổi `globals.css`, `HomeSections.tsx`, `ProjectCard.tsx`, thêm `__tests__/u2/*` và spec e2e | `packages/design-tokens`, `apps/admin`, i18n, `lib/content/localized.ts` không bị chạm; không scope creep. |
| Grep CSS | Không có `url(`, `http(s)://` hay `style=` mới; SVG chỉ dùng `var()` trong thuộc tính trình bày | An toàn với CSP. |

### Summary

Cả 9 ID (FR1.2–FR1.6, FR2.3, FR5.1, FR6.1, FR6.2) đều có cài đặt thật trong mã và test không rỗng; target trong traceability.json trung thực. Các sai lệch trong code-summary (chấm `span`, `.timeline` dùng chung với CV, lưới tối đa 3 ô, không đặt `priority` cho thẻ đầu, R-17 không xử lý) đều được nêu và chấp nhận được; DOM, testid và i18n không đổi, a11y (aria-hidden, reduced motion, focus không bị cắt) và 360 px (`minmax(0, 1fr)`, `overflow-wrap: anywhere`, sơ đồ 2×2) đều có đối chứng. Chỉ có các điểm Minor, không có Critical hay Major.

READY
