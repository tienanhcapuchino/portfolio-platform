## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-07
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/traceability.json > coverage FR5.1, FR6.1, FR6.2 so với unit-of-work-story-map.md | Story map ghi FR5.1 cho U1 và U2, FR6.1 và FR6.2 cho U1, U2 và U3. `traceability.json` chỉ ghi một target (U1) cho cả ba ID. Hai tệp không khớp: FR6.1 và FR6.2 trông như chỉ do U1 làm, nên việc kiểm lại ở U2 và U3 dễ bị bỏ sót. | Cho cả ba ID trong `coverage` có đủ các Unit như story map (mảng `targets` hoặc thêm hàng), hoặc sửa story map về một Unit chủ sở hữu và ghi các Unit còn lại ở cột Ghi chú. | New |
| R-02 | Major | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 Ghi chú ("kiểm test hiện có của `navItems` vẫn xanh") | `apps/web/src/__tests__/u3/components.test.tsx` đang import `SiteHeader`, `SkipLink`, `navItems` từ `components/layout/SiteHeader` và `SiteNav` từ `components/layout/SiteNav`. `app/[locale]/layout.tsx` đang dùng `SiteHeader` và `SkipLink`. components.md cho biết FloatingDock thay SiteHeader và SiteNav, nhưng U1 chỉ nhắc `navItems`. Không chỗ nào ghi `navItems`, `SkipLink` và test của SiteNav (menu mở/đóng) sẽ ra sao khi hai tệp bị thay. Nếu xóa hoặc dời mà không có kế hoạch cho các test này thì `verify.ps1` của skeleton đỏ, hoặc NFR5 bị phá. | Ghi vào U1: `navItems` và `SkipLink` ở lại vị trí export cũ hoặc dời kèm cập nhật import trong test hiện có; test của `SiteNav`/`SiteHeader` được cập nhật hoặc thay bằng test của FloatingDock, và nêu rõ cách giữ các ca đã được kiểm (lọc Blog, `aria-current`, nhãn nav). | New |
| R-03 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 Trách nhiệm và U3 Trách nhiệm (CV, Chính sách riêng tư) | Hero của U1 có nút Tải CV (mã hiện tại dùng `CvAction`/`CvDownloadButton`), còn U3 làm "nút Tải CV PDF" ở trang CV và mockups ghi `CvAction` restyle thành nút vô hiệu. Không Unit nào được nêu là chủ sở hữu việc restyle `CvAction`. Tương tự, `web-theme.css` do U1 tạo nhưng U3 thêm kiểu cho TagFilter, ErrorPages, CV, Chính sách riêng tư và Markdown. | Ghi `CvAction` thuộc U1 (có ở hero) và U3 chỉ dùng lại; ghi U3 được thêm phần kiểu riêng vào `web-theme.css` (hoặc tệp riêng) mà không đổi phần của U1. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 Trách nhiệm ("khóa i18n mới") | Chỉ U1 nhắc khóa i18n mới (`lib/i18n/en.ts`, `vi.ts`). U2 (số liệu, production, case study) và U3 (lỗi, quay lại, bộ lọc) cũng có thể cần khóa mới, nhưng không nơi nào nói Unit nào thêm. Đây là điểm mở R-04 đã hoãn sang Functional Design. | Thêm một dòng ở Ràng buộc chung: mỗi Unit tự thêm khóa i18n EN và VI cho phần của mình, giữ test đồng bộ hai ngôn ngữ xanh. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261207-public-site-redesign/inception/units-generation/unit-of-work.md > U1 (walking skeleton) | Skeleton đúng nghĩa: Hero chỉ cần MediaPlaceholder, theme và RevealEffect (đều trong U1), không cần ProjectCard hay khóa của Unit sau. Nhưng lệnh xác minh skeleton chỉ được nêu là `verify.ps1`; Lighthouse và ảnh chụp tổng nằm ở sau U3. Giữa U1 và U2 trang chủ có khối cũ (kể cả `ProjectCard` cũ) trên nền mới. | Ghi rõ tiêu chí skeleton của U1: `verify.ps1` xanh, trang chủ EN và VI chạy với dữ liệu thật, dock và hero hiển thị, ảnh chụp 360/1280 của phần U1; chấp nhận khối cũ chưa có `.reveal`. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Kiểm tay: 11 khối ở components.md so với Unit | PASS | WebThemeLayer, RevealEffect, MediaPlaceholder, DockAutoHide, FloatingDock, SiteFooter thuộc U1; ProjectCard thuộc U2; ProjectPages, TagFilter, ErrorPages thuộc U3; HomeSections tách giữa U1 (Hero) và U2 (các khối còn lại). Không khối nào mồ côi. |
| Kiểm tay: màn hình trong mockups.md | PASS | Màn hình 1 do U1 (hero, dock, footer) và U2 (phần còn lại); màn hình 2 đến 6 do U3; dock dùng chung do U1. |
| Khối yaml `units` | PASS | Đúng cú pháp; DAG U1 -> U2 -> U3, U3 cũng phụ thuộc U1; không có chu trình; tên khớp thư mục trong unit-of-work.md. Kind `ui` hợp lý vì chỉ sửa `apps/web`. |
| Story map so với 24 FR trong requirements.md | PASS về độ phủ, FAIL về khớp | Đủ 24 ID, mỗi ID đúng một hàng. Khớp `traceability.json` về tập ID nhưng lệch target ở FR5.1, FR6.1, FR6.2 (xem finding Major thứ nhất). |
| Phụ thuộc dòng của Hero và thứ tự xây | PASS | Hero không phụ thuộc Unit sau; thứ tự trong từng Unit đi từ theme đến footer rồi hero. |
| Ràng buộc mã hiện có (footer ngoài `main`, CSP nonce, 404 gốc) | PASS | Layout hiện giữ footer ngoài `main`; U1 giữ script có nonce; 404 gốc import `globals.css` qua root layout nên chịu theme mà không cần dock. Riêng tệp test hiện có xem finding Major thứ hai. |

### Summary

Phân chia 3 Unit hợp lý: mọi khối và màn hình đều có Unit xây, DAG đúng và không chu trình, và U1 là lát cắt chạy độc lập thật sự. Cần sửa hai điểm Major trước khi tiến lên: `traceability.json` lệch story map ở FR5.1, FR6.1, FR6.2, và U1 chưa nêu cách giữ test hiện có khi thay SiteHeader và SiteNav. Verdict READY vì chỉ có 2 Major và không có Critical. Đây là ý kiến tham vấn cho người duyệt tại gate.
