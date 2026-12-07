## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-07
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261207-public-site-redesign/inception/domain-design/components.md > component FloatingDock behaviour; decisions.md > ADR-001 | FloatingDock được mô tả là server component, "điều hướng không phụ thuộc hydrate", nhưng lại phải đặt `aria-current` cho mục đang mở (mockups.md, mục Dock nổi). Code hiện tại tính `aria-current` bằng `usePathname()` trong `SiteNav.tsx` ('use client'). Layout `[locale]/layout.tsx` không render lại khi chuyển trang, và server component không biết pathname hiện tại. Thiết kế vì vậy không chỉ ra khối nào đặt `aria-current` và `Tab`/nhấn mạnh mục hiện tại. | Ghi rõ cách xác định mục hiện tại. Ví dụ: tách một client component nhỏ (hoặc giữ phần chọn mục của SiteNav) chỉ dùng `usePathname`, hoặc nói rõ cách khác. Nêu thêm rằng ở trạng thái không có JS thì `aria-current` có hay không. Sửa lại câu "không phụ thuộc hydrate" cho đúng phạm vi. | New |
| R-02 | Major | aidlc/spaces/default/intents/261207-public-site-redesign/inception/domain-design/components.md > component MediaPlaceholder behaviour; ADR-004 | Khối này cần xử lý "ảnh tải lỗi" (hiện vòng chữ cái hoặc khung gradient). `ProjectCard` hiện là server component (`ProjectCard.tsx` không có 'use client'), `<img>` ở server không gắn được `onError`. Thiết kế không nói cách phát hiện ảnh lỗi: client component, script, hay CSS. Cách chọn quyết định `ProjectCard` và `HomeSections` còn là server component hay không, và có ảnh hưởng NFR7 (không JS). Ngoài ra ca "ảnh tải lỗi" không có trong requirements.md (FR6.1 chỉ nêu không có ảnh) và mockups.md, nên đây là phạm vi thêm không có nguồn. | Hoặc bỏ ca "ảnh tải lỗi" khỏi MediaPlaceholder (chỉ xử lý thiếu `avatar`/`cover`, đúng FR6.1 và mockups), hoặc nêu cơ chế cụ thể (client component riêng, tác động lên ProjectCard) và ghi nguồn yêu cầu. Cập nhật ADR-004 nếu chọn client component. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/domain-design/components.md > component FloatingDock; traceability.json > FR3.5 | FR3.5 (liên kết bỏ qua tới nội dung) được ánh xạ vào FloatingDock nhưng khối này không nhắc tới SkipLink. Trong code, `SkipLink` và `navItems()` nằm trong `components/layout/SiteHeader.tsx`, là tệp mà thiết kế nói FloatingDock "thay". Nếu xóa SiteHeader theo đúng chữ, layout mất SkipLink và `navItems`. | Nêu rõ SkipLink và `navItems` được giữ (chuyển sang tệp nào) và vẫn render đầu `[locale]/layout.tsx` trước nội dung. Bổ sung vào responsibilities của khối nhận FR3.5. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/domain-design/components.md > component FloatingDock vs refined-mockups/mockups.md > Dock nổi | Components nói dock chứa "tên site, Dự án, CV"; mockups ghi mục Home (biểu tượng Home ở 360 px, nhãn tên site ở 1280 px) và nhãn mới `nav.theme`, `nav.language` (khóa i18n cần thêm ở EN và VI), cùng chế độ ThemeToggle/LanguageSwitch chỉ biểu tượng có `aria-label`. components.md không nhắc khóa i18n mới hay việc đổi hai nút đó, trong khi nói "hiện có". `navItems()` còn trả cả mục `home`, không nói giữ hay bỏ. | Bổ sung vào FloatingDock: mục Home là mục tên site, khóa i18n mới `nav.theme` và `nav.language`, và hai nút hiện có cần chế độ biểu tượng. Nói rõ xử lý mục `home` của `navItems`. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/domain-design/components.md > component DockAutoHide | Script có nonce cần `x-nonce`, hiện chỉ `app/layout.tsx` đọc header này; `[locale]/layout.tsx` chưa đọc (hoàn toàn khả thi vì trang đã `force-dynamic`, nhưng chưa được nêu). Ngoài ra script đặt `data-hidden` và `inert` lên phần tử do React quản lý có thể gây cảnh báo hydration nếu chạy trước hydrate. | Ghi rằng layout locale đọc `x-nonce` để truyền cho DockAutoHide, và script chỉ chạy sau khi tải xong (hoặc thuộc tính được khai báo `suppressHydrationWarning`). | New |
| R-06 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/domain-design/traceability.json | FR4.1 và FR4.2 (CV, Chính sách riêng tư) ánh xạ vào WebThemeLayer, chỉ là CSS, trong khi `CvAction`/`CvDownloadButton` và các trang là code thật cần đổi class; không khối nào sở hữu chúng. `upstream_ids` chỉ có FR, không có NFR (NFR4 CSP và NFR7 không JS chỉ được xử lý trong ADR). | Chấp nhận được cho mức Minimal, nhưng nên ghi tên khối "trang CV và Chính sách" hoặc nói rõ phần này thuộc WebThemeLayer cộng bố cục hiện có, và thêm NFR vào ánh xạ nếu bước sau cần. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Kiểm tra thủ công yaml components | PASS | Tên duy nhất (11 khối); `depends_on` và `dependents` đối xứng ở mọi cặp (WebThemeLayer, RevealEffect, MediaPlaceholder, ProjectCard, TagFilter, DockAutoHide); đồ thị không chu trình, không tự phụ thuộc; `entities: []` nhất quán |
| Kiểm tra thủ công traceability.json | PASS | 24 FR trong `upstream_ids`, khớp 24 hàng `coverage` và khớp requirements.md (FR1.1 đến FR7.2); mỗi target là tên khối có thật |
| Kiểm tra ADR | PASS | ADR-001 đến ADR-005 đều có Context, Decision, Consequences, Alternatives Rejected |
| Đối chiếu code | Một phần | Khớp: footer nằm ngoài `main` trong `[locale]/layout.tsx`; 404 gốc ngoài cây locale có `main` nhưng không có dock/footer (đúng ADR-005); nonce có sẵn ở `app/layout.tsx`; `navItems` lọc Blog theo cờ; `avatar` có trong schema API. Không khớp: xem hai phát hiện Major |

### Summary

Danh mục khối chặt chẽ (đối xứng, không chu trình, phủ đủ 24 FR) và các ADR đầy đủ, nhưng chưa chỉ ra cách đặt `aria-current` cho dock "server component" và chưa nêu cơ chế cho ca "ảnh tải lỗi" của MediaPlaceholder. Hai phát hiện Major này nên sửa trước khi duyệt; các điểm Minor còn lại có thể xử lý ở Units Generation hoặc Code Generation.
