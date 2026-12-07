## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-07
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | tests/e2e/specs/u1-theme-dock-hero.spec.ts > describe `screenshots, light/dark` (12 ca `toHaveScreenshot`) | Spec đã commit nhưng chưa có ảnh tham chiếu nào. Ở lần chạy đầu Playwright ghi ảnh rồi báo ca lỗi, nên `test.yml` đỏ cho tới khi có ảnh. Ảnh tạo trên Windows sẽ khác hậu tố nền tảng so với runner Linux của CI. code-summary.md có nêu mục này là "chưa chạy". | Tạo ảnh tham chiếu bằng `--update-snapshots` trên chính image Linux của `docker-compose.e2e.yml` (không tạo trên Windows) và commit cùng Unit, trước khi chạy `test.yml` ở checkpoint. Ghi bước này thành điều kiện duyệt checkpoint. | New |
| R-02 | Minor | apps/web/src/app/globals.css > `.dock-inner { overflow: hidden }` cùng `:focus-visible` (outline 2px, offset 2px) | `.dock-inner` nằm trong đệm 0.5rem của dock và cắt nội dung ở mép của chính nó. Vòng focus của mục ngoài cùng (Home bên trái, nút sáng/tối bên phải) rộng 4px ra ngoài mép liên kết, nên có thể bị cắt ở phía ngoài. Không có test nào (vitest, e2e hay axe) kiểm vòng focus. Đây là suy luận từ CSS, chưa chạy trên trình duyệt. | Dùng `outline-offset: -2px` cho `.dock-link`, `.lang-switch`, `.theme-toggle` trong dock, hoặc bỏ `overflow: hidden` và để `max-width` giữ giới hạn. Thêm một ca Playwright chụp phần tử đang focus, hoặc kiểm bằng mắt ở checkpoint. | New |
| R-03 | Minor | apps/web/src/components/layout/LanguageSwitch.tsx > `aria-label` kèm span `.lang-name` | Ở trên 1024px, chữ nhìn thấy là `otherName` (ngôn ngữ đích viết bằng chính nó, ví dụ "English"). Accessible name ở `/vi` là "Chuyển sang Tiếng Anh: EN", không chứa "English". Quy tắc label-content-name-mismatch (WCAG 2.5.3) có thể báo ở màn hình rộng trên `/vi`. Axe chỉ được chạy ở 360px, nơi chữ nhìn thấy là mã EN. | Chạy axe ở 1280px trên `/vi`. Nếu báo, đặt `aria-label` chứa `otherName` (ví dụ `${label}: ${otherName}`) hoặc bỏ `aria-label` và để chữ nhìn thấy làm tên. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/construction/u1-theme-dock-hero/code-generation/traceability.json > FR3.2 (OK, `dock.test.tsx`) | FR3.2 ở requirements.md ghi "mục Blog chỉ thêm khi `FEATURE_BLOG` bật". Code và `dock.test.tsx` thì không bao giờ hiện Blog (`SiteHeader` lọc `id === 'blog'`). Đây là quyết định có chủ ý của functional-spec Workflow 2 (chưa có route blog), nhưng traceability ghi `OK` mà không nêu chỗ lệch với chữ của yêu cầu. | Ghi chú sai lệch có chủ ý vào traceability hoặc code-summary: Blog chưa vào dock cho tới khi có route. Chủ dự án xác nhận ở checkpoint. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/construction/u1-theme-dock-hero/code-generation/code-summary.md > Quyết định chính ("Mã EN/VI hiện dưới 1024 px") | Spec Workflow 2 và 3 ghi mã `EN`/`VI` hiện dưới 640px. Code đổi thành 1024px (`.lang-code` ẩn từ 64.01rem). Mục này được liệt kê dưới "Quyết định chính", không dưới "Sai lệch so với plan", và functional-spec không được cập nhật. | Chuyển mục này sang "Sai lệch so với plan", hoặc sửa functional-spec cho khớp code. | New |
| R-06 | Minor | tests/e2e/support/page-checks.ts > `expectNoSeriousAccessibilityViolations` | Hàm gọi `page.emulateMedia({ reducedMotion: 'reduce' })` và không khôi phục. Phần còn lại của ca gọi hàm này giữ reduced-motion và không thấy `.reveal`/dock auto-hide thật. Hiện chưa gây hại vì các ca dock/reveal dùng `test.use` riêng. | Khôi phục media sau khi chạy axe, hoặc ghi chú trong JSDoc rằng hàm đổi trạng thái trang. | New |
| R-07 | Minor | apps/web/src/app/[locale]/layout.tsx > `<script nonce dangerouslySetInnerHTML={DOCK_SCRIPT}>` | Không có test tự động nào kiểm layout (nonce trên script dock, thứ tự DOM dock cuối). `dock-script.test.ts` chỉ chạy chuỗi bằng `new Function`. Spec chỉ dựa vào test `security-headers` hiện có, mà test đó không đụng tới script dock. code-summary.md đã nêu CSP production chưa kiểm. | Ở checkpoint, chạy trên stack e2e thật. Thêm một ca e2e kiểm không có lỗi CSP trong console khi tải trang, hoặc kiểm script dock có thuộc tính `nonce`. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `vitest run src/__tests__/u1 src/__tests__/u3` (chạy lại ở đây) | PASS: 15 file, 334/334 | Khớp code-summary (334/334). Các ca của `dock-script`, `css`, `hero`, `theme` có assert thật (trạng thái `data-hidden`/`inert`, chuỗi CSS, tương phản WCAG). |
| `eslint src`, `tsc --noEmit` (apps/web) | Sạch | Khớp code-summary. |
| `git diff --stat -- packages apps/admin apps/web/vitest.config.*` | Rỗng | `packages/design-tokens`, `apps/admin` và ngưỡng coverage không bị đổi. |
| Test bị thay thế | Chỉ ca `SiteNav` (menu mở/đóng, focus, Escape, nhấp ngoài) thành ca `DockNav`; ca "marks the current page" được giữ | Khớp danh sách thay thế cho phép của functional-spec. |
| Playwright, `verify.ps1`, Lighthouse, docker | Không chạy lại | Container thiếu `pwsh`, `dotnet` và Docker. code-summary đã công khai điều này, kể cả ảnh chụp, stack e2e thật và Node 22 trong khi repo yêu cầu 24. Không có tuyên bố nào của code-summary bị lệch. |

### Summary

Cả 26 bước của plan có mặt trong mã. Bảng hiện/ẩn dock (`DOCK_SCRIPT`), quy tắc mục dock và cờ, đệm footer (`--dock-clearance`), `.reveal` trong `@supports`, và các trạng thái dữ liệu của Hero khớp functional-spec. Script có nonce theo cùng cách `BOOT_SCRIPT` và không đặt thuộc tính nào lúc tải nên không gây lệch hydration. Traceability trỏ tới các tệp có thật. Không có Critical hay Major. Còn bảy Minor, quan trọng nhất là ảnh tham chiếu chưa có (`test.yml` đỏ cho tới khi tạo) và vòng focus có thể bị cắt ở mép dock.

Verdict: READY
