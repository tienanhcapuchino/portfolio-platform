## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-07
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/traceability.json > coverage FR5.1, FR6.1, FR6.2 so với unit-of-work-story-map.md | Story map ghi FR5.1 cho U1 và U2, FR6.1 và FR6.2 cho U1, U2 và U3. `traceability.json` chỉ ghi một target (U1) cho cả ba ID. Hai tệp không khớp: FR6.1 và FR6.2 trông như chỉ do U1 làm, nên việc kiểm lại ở U2 và U3 dễ bị bỏ sót. | Cho cả ba ID trong `coverage` có đủ các Unit như story map (mảng `targets` hoặc thêm hàng), hoặc sửa story map về một Unit chủ sở hữu và ghi các Unit còn lại ở cột Ghi chú. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 Ghi chú ("kiểm test hiện có của `navItems` vẫn xanh") | `apps/web/src/__tests__/u3/components.test.tsx` đang import `SiteHeader`, `SkipLink`, `navItems` từ `components/layout/SiteHeader` và `SiteNav` từ `components/layout/SiteNav`. `app/[locale]/layout.tsx` đang dùng `SiteHeader` và `SkipLink`. components.md cho biết FloatingDock thay SiteHeader và SiteNav, nhưng U1 chỉ nhắc `navItems`. Không chỗ nào ghi `navItems`, `SkipLink` và test của SiteNav (menu mở/đóng) sẽ ra sao khi hai tệp bị thay. Nếu xóa hoặc dời mà không có kế hoạch cho các test này thì `verify.ps1` của skeleton đỏ, hoặc NFR5 bị phá. | Ghi vào U1: `navItems` và `SkipLink` ở lại vị trí export cũ hoặc dời kèm cập nhật import trong test hiện có; test của `SiteNav`/`SiteHeader` được cập nhật hoặc thay bằng test của FloatingDock, và nêu rõ cách giữ các ca đã được kiểm (lọc Blog, `aria-current`, nhãn nav). | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 Trách nhiệm và U3 Trách nhiệm (CV, Chính sách riêng tư) | Hero của U1 có nút Tải CV (mã hiện tại dùng `CvAction`/`CvDownloadButton`), còn U3 làm "nút Tải CV PDF" ở trang CV và mockups ghi `CvAction` restyle thành nút vô hiệu. Không Unit nào được nêu là chủ sở hữu việc restyle `CvAction`. Tương tự, `web-theme.css` do U1 tạo nhưng U3 thêm kiểu cho TagFilter, ErrorPages, CV, Chính sách riêng tư và Markdown. | Ghi `CvAction` thuộc U1 (có ở hero) và U3 chỉ dùng lại; ghi U3 được thêm phần kiểu riêng vào `web-theme.css` (hoặc tệp riêng) mà không đổi phần của U1. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 Trách nhiệm ("khóa i18n mới") | Chỉ U1 nhắc khóa i18n mới (`lib/i18n/en.ts`, `vi.ts`). U2 (số liệu, production, case study) và U3 (lỗi, quay lại, bộ lọc) cũng có thể cần khóa mới, nhưng không nơi nào nói Unit nào thêm. Đây là điểm mở R-04 đã hoãn sang Functional Design. | Thêm một dòng ở Ràng buộc chung: mỗi Unit tự thêm khóa i18n EN và VI cho phần của mình, giữ test đồng bộ hai ngôn ngữ xanh. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 (walking skeleton) | Skeleton đúng nghĩa: Hero chỉ cần MediaPlaceholder, theme và RevealEffect (đều trong U1), không cần ProjectCard hay khóa của Unit sau. Nhưng lệnh xác minh skeleton chỉ được nêu là `verify.ps1`; Lighthouse và ảnh chụp tổng nằm ở sau U3. Giữa U1 và U2 trang chủ có khối cũ (kể cả `ProjectCard` cũ) trên nền mới. | Ghi rõ tiêu chí skeleton của U1: `verify.ps1` xanh, trang chủ EN và VI chạy với dữ liệu thật, dock và hero hiển thị, ảnh chụp 360/1280 của phần U1; chấp nhận khối cũ chưa có `.reveal`. | Resolved (reviewer) |
| R-06 | Major | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 > "Nơi các thành phần cũ ở lại (R-02)", bullet "Test hiện có" | Artifact nói thay đổi test duy nhất có chủ ý là các ca `SiteNav` trong `components.test.tsx`. Điều này sai. `tests/e2e/specs/u3-public-site.spec.ts` có ca "the menu works from the keyboard on a narrow screen" (dòng 97-112). Ca này dùng `menu-button`, `aria-expanded` và đóng bằng Escape trên màn 375 px. Dock bỏ nút menu nên ca này chắc chắn đỏ. Ca "without scripts the links are a list in the header" (dòng 135-146) nói về "header" và nút menu bị ẩn. Nó vẫn xanh vì phần tử không tồn tại, nhưng tên và ý đã lỗi thời. Ca 404 kiểm `site-header` visible (dòng 89) và `pages.test.tsx:383` kiểm `site-header`. Hai ca này chỉ xanh nếu `SiteHeader` giữ `data-testid="site-header"`. Artifact không nói điều này. NFR5 yêu cầu toàn bộ test hiện có vẫn xanh, nên checkpoint U1 sẽ gặp test đỏ mà chủ dự án chưa được báo trước. | Bổ sung vào bullet test: (a) ca E2E menu-button bị thay bằng ca dock, ca "without scripts" được đổi tên; (b) `SiteHeader`/dock giữ `data-testid="site-header"` và `nav-<id>`; (c) cả hai thay đổi được nêu ở checkpoint U1 cùng các ca `SiteNav`. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 > bullet `SiteHeader.tsx`/`layout.tsx` | Đặt `SiteHeader` (thẻ `<header>`) sau `SiteFooter` trong DOM làm landmark `banner` nằm sau `contentinfo`. Thứ tự Tab đúng FR3.1, nhưng thứ tự đọc của trình đọc màn hình đảo. Artifact chưa ghi quyết định này. | Ghi ở Functional Design của U1 là dock dùng `<nav>` có nhãn (không nên là `banner`) hoặc đổi thẻ bao. Có thể chọn thứ tự DOM khác kèm CSS cố định ở đáy. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 > `DockNav` | `SiteNav` hiện nhận `menuLabel` và `closeLabel`. `DockNav` bỏ hai prop này, nhưng `SiteHeader` hiện truyền chúng và các khóa `nav.menu`, `nav.closeMenu` còn trong i18n. Artifact không nói khóa nào bị gỡ hay giữ. | Ghi trong Functional Design: giữ hoặc gỡ khóa `nav.menu`/`nav.closeMenu` (nếu gỡ, gỡ cả EN và VI cùng lúc). | New |

> R-01 Reviewer note: Story map ghi quy ước "target = Unit đầu tiên trong cột Units". `traceability.json` khớp: FR5.1, FR6.1, FR6.2 có target U1. 24 ID đủ, không thiếu hay thừa.

> R-02 Reviewer note: `unit-of-work.md` giờ nêu rõ nơi từng thành phần cũ ở lại. `SiteHeader.tsx` vẫn xuất `SkipLink`, `navItems`, `SiteHeader`. `SiteNav` đổi thành `DockNav`. `layout.tsx` vẫn gọi `SkipLink` và `SiteHeader`. Đối chiếu code thật: các ca `navItems`, `SkipLink`/`SiteHeader`, footer trong `components.test.tsx` vẫn xanh nếu giữ nguyên testid (`brand`, `language-switch`, `theme-toggle`, `skip-link`). Còn một phần bị bỏ sót, xem finding mới bên dưới.

> R-03 Reviewer note: U1 sở hữu restyle `CvAction`/`CvDownloadButton` và `.button`. U3 chỉ đặt vào trang CV. Khớp code: `CvAction` được `HomeSections` (hero) và `app/[locale]/cv/page.tsx` dùng.

> R-04 Reviewer note: Có mục "Khóa i18n" trong Ràng buộc chung, thêm EN và VI cùng lúc, theo từng Unit. `nav.theme` và `nav.language` chưa có trong `en.ts` nên đúng là khóa mới của U1.

> R-05 Reviewer note: Tiêu chí skeleton đã cụ thể: `verify.ps1` xanh, `/` và `/vi` chạy thật qua `docker compose`, ảnh chụp 360/768/1280 sáng và tối với `reducedMotion: 'reduce'`.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Đối chiếu `traceability.json` với story map | 24/24 ID khớp, target khớp quy ước | R-01 đã xử lý |
| Đối chiếu `SiteHeader.tsx`, `SiteNav.tsx`, `layout.tsx`, `components.test.tsx` | Khớp mô tả, trừ phần E2E và `site-header` testid chưa được nêu | Xem finding Major |
| Chạy test | Không chạy (pass này chỉ rà tài liệu Unit) | Không có kết luận về trạng thái test |

### Summary

Cả 5 finding R-01 đến R-05 đã xử lý. Chỉ còn một finding Major: tài liệu bỏ sót ca E2E dùng `menu-button`, nên "thay đổi test duy nhất" bị khai thiếu. Finding này sửa bằng vài dòng văn bản, không cần thiết kế lại. Theo quy tắc ≤2 Major thì READY, nhưng nên sửa trước khi duyệt.
