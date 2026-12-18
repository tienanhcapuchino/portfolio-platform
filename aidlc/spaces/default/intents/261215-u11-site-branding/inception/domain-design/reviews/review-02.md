## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-15T15:34:37Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261215-u11-site-branding/inception/domain-design/components.md > Branding behaviour (đọc công khai) và traceability.json > FR23.1 | FR23.1 yêu cầu tự sinh các kích thước biểu tượng (tab, màn hình chính) từ ảnh favicon, nhưng không thành phần nào nhận việc này. Media hiện chỉ lưu và phục vụ một file WebP tại `/api/public/media/{id}.webp` (tối đa 2000 px) và không có bản sinh kích thước; Branding chỉ trả "đường dẫn favicon". traceability.json gán FR23.1 cho thực thể SiteSettings, mà một thực thể thì không sinh được ảnh. | Chỉ rõ ai sinh các kích thước favicon: Media thêm bản phái sinh, hoặc Public site dựng qua cơ chế metadata icons của Next, hoặc hạ yêu cầu xuống một kích thước. Ghi việc đó vào responsibilities của thành phần đó và sửa dòng FR23.1 trong traceability.json. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261215-u11-site-branding/inception/domain-design/components.md > Branding behaviour (liệt kê giá trị đọc công khai) và ADR-U11-003 | FR22.7 và NFR21 đòi logo có `width` và `height` để không xê dịch bố cục (CLS). Danh sách giá trị đọc công khai chỉ gồm đường dẫn ảnh, mã theme, kiểu hiển thị, tên site, bản quyền; không có kích thước ảnh. Public site không có chỗ nào khác để lấy kích thước nên không dựng được logo đúng yêu cầu. | Thêm chiều rộng, chiều cao (và văn bản thay thế nếu cần) của từng logo và favicon vào dữ liệu đọc công khai; MediaAsset đã có `Width` và `Height` nên không cần thêm trường mới. | Resolved (reviewer) |
| R-03 | Minor | components.md > Entity Ownership (ghi chú dưới bảng) và Open questions OQ-U11-6 | OQ-U11-6 hỏi Media đã lưu chiều rộng, chiều cao chưa. Mã `MediaAsset` đã có `Width`, `Height` (1 đến 2000), nên câu hỏi đã có đáp án. Ngoài ra hợp đồng `IMediaUsageRegistrar` hiện chỉ có `MissingAsync` (trả danh sách id thiếu) và không trả kích thước, trong khi Branding cần kích thước để kiểm tra favicon vuông (FR23.3). | Đóng OQ-U11-6 là "đã có". Nêu rằng hợp đồng C9 của Media cần thêm một truy vấn trả kích thước ảnh, và ghi nó vào interaction Branding đến Media. | Resolved (reviewer) |
| R-04 | Minor | components.md > Media entities (MediaUsage attributes) và ADR-U11-006 | Catalogue liệt kê MediaUsage có `id` và `registeredAt`, nhưng mã dùng khóa ghép (MediaId, UsedByKind, UsedById, Role) và không có hai trường đó. ADR-U11-006 cũng chưa nói tên loại chỗ dùng mới và việc phải nới hai ràng buộc CHECK (`ck_media_usages_kind`, `ck_media_usages_role`) bằng migration. Mặt khác MediaUsage khai `references SiteSettings` mà không khai tương tự cho Project, Profile, SitePage, và không có `depends_on` Media đến Branding, nên đồ thị khai báo chưa nhất quán. | Sửa danh sách thuộc tính MediaUsage cho đúng mã; ghi tên loại mới (ví dụ `sitesettings`, vai trò `logo`, `favicon`, vừa với độ dài cột 20 và 10) cùng migration nới CHECK tương thích ngược; bỏ dòng references SiteSettings hoặc khai đủ cho mọi loại. | Resolved (reviewer) |
| R-05 | Minor | components.md > PublicSite behaviour và ADR-U11-004 | Theme "trong HTML đầu tiên" khả thi (root layout đã là `force-dynamic` và đọc nonce theo request), nhưng thuộc tính theme phải đặt trên thẻ `html` ở `app/layout.tsx`; `[locale]/layout.tsx` chỉ dựng nội dung bên trong và không đặt được. Văn bản chỉ nói "layout của Public site". Chưa nói rõ năm bộ CSS theme đều phải có trong stylesheet toàn cục, và kết quả mặc định khi đọc lỗi không được lưu cache dưới tag cài đặt (nếu không, giao diện mặc định có thể bị giữ lại sau khi Branding hồi phục). | Ghi rõ root layout là nơi đọc cài đặt và đặt thuộc tính theme và icons; ghi rằng giá trị mặc định do lỗi không được cache dưới tag. | Resolved (reviewer) |
| R-06 | Minor | components.md > Branding behaviour và ADR-U11-003 | Chưa nói cách bảo đảm "đúng một bản ghi" (id cố định hoặc ràng buộc duy nhất), lần lưu đầu tiên khi chưa có hàng nào (version bắt đầu từ đâu, hàng mặc định do seed hay tạo khi lưu), và endpoint đọc công khai không có yêu cầu về header cache, giới hạn tốc độ hay thời hạn chờ phía API. NFR23 và NFR22 cần các điều này. | Bổ sung vào Functional và Contract Design: singleton và lần lưu đầu; chính sách cache, giới hạn tốc độ và chỉ trả trường hiển thị cho endpoint công khai. Có thể ghi thành câu hỏi mở với chủ rõ ràng. | Resolved (reviewer) |
| R-07 | Minor | traceability.json > FR24.3, FR24.4, FR24.1 và components.md > AdminApp depends_on | Bảng màu và kiểm tra tương phản nằm ở gói `packages/design-tokens` (có `contrast.ts`, `css.ts`), nhưng traceability gán FR24.3, FR24.4 cho Branding, thành phần chỉ giữ mã theme. Gói token dùng chung được ADR-U11-005 phụ thuộc, nhưng không có trong catalogue hay trong depends_on của PublicSite và AdminApp. | Khai gói token dùng chung như một thành phần hoặc external dependency, hoặc sửa target của FR24.3, FR24.4 sang nơi thật sự giữ bảng màu và kiểm tra. | Resolved (reviewer) |
| R-08 | Minor | components.md > Open questions OQ-U11-7 và mockups S1 | Trường "Tên site" (mở rộng Q2) chưa có trong mockups S1 đã duyệt, và vị trí ô trên màn hình bị hoãn sang Functional Design. Vì sau Functional Design không còn bước mockup, UI mới sẽ không có bản vẽ để duyệt. Đây là mở rộng có chủ ý và đã ghi gốc, nên không chặn. | Hoặc cập nhật mockups S1 và S6 với ô Tên site, hoặc ghi rõ ở Functional Design rằng đây là ngoại lệ cần chủ dự án duyệt bố cục tại gate đó. Cũng nên thêm vào phần mở rộng này tiêu chí chấp nhận cho `siteName` (giới hạn, chỉ văn bản thuần). | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261215-u11-site-branding/inception/domain-design/traceability.json > coverage FR23.1 | FR23.1 ghi trạng thái OK dù thiết kế chỉ đáp ứng cách hiểu hẹp (không sinh bản phái sinh). Việc này phụ thuộc chủ dự án xác nhận OQ-U11-8 ở gate. | Nhắc chủ dự án xác nhận OQ-U11-8 khi duyệt. Nếu bị bác, thêm việc sinh bản phái sinh vào Media rồi cập nhật ánh xạ. Không chặn. | New |

> R-01 Reviewer note: ADR-U11-007 chốt favicon là một ảnh vuông WebP duy nhất do Media phục vụ, không sinh bản phái sinh. OQ-U11-8 ghi rõ cách hiểu hẹp hơn FR23.1 để chủ dự án xác nhận ở gate. traceability.json ánh xạ FR23.1 sang PublicSite. Còn lại một quyết định cho chủ dự án, không phải lỗ hổng thiết kế.

> R-02 Reviewer note: components.md > Branding behaviour và ADR-U11-003 nay trả chiều rộng, chiều cao và chữ thay thế của từng ảnh logo và favicon, lấy từ MediaAsset. FR22.7 đã có chủ.

> R-03 Reviewer note: OQ-U11-6 đã trả lời (MediaAsset có width và height). Truy vấn kích thước theo mã ảnh của Media được ghi ở đoạn dưới bảng Entity Ownership và chuyển cho Contract Design.

> R-04 Reviewer note: MediaUsage dùng khóa ghép (mediaId, usedByKind, usedById, role). references khai báo Project, SitePage, Profile và SiteSettings.

> R-05 Reviewer note: PublicSite behaviour và ADR-U11-004 đặt thuộc tính theme trên `<html>` ở `app/layout.tsx`. Kết quả mặc định do lỗi tạo ra không được lưu cache dưới tag của cài đặt.

> R-06 Reviewer note: Branding behaviour và ADR-U11-003 nêu id cố định kèm ràng buộc, lần lưu đầu từ phiên bản 0 lên 1 và xử lý hai lần lưu đầu chạy song song. Endpoint đọc công khai có tiêu đề cache, giới hạn tần suất và thời hạn xử lý.

> R-07 Reviewer note: `packages/design-tokens` được mô tả là thư viện mã dùng chung, không phải thành phần. FR24.3 và FR24.4 ánh xạ sang PublicSite.

> R-08 Reviewer note: OQ-U11-7 giao chủ dự án duyệt vị trí ô Tên site ở Functional Design và không mở lại Refined Mockups.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Đối chiếu thủ công đồ thị phụ thuộc | PASS | Branding gọi Media, Identity, CacheRefresh. Media không gọi ngược Branding. Đồ thị không có vòng. |
| Đối chiếu thủ công traceability.json | PASS | 34 mã FR đều có đích. Mọi đích (SiteSettings, Branding, PublicSite, AdminApp, CacheRefresh, MediaUsage, Media) đều có trong components.md. |

### Summary

Cả tám phát hiện R-01 đến R-08 đã được sửa trong components.md, decisions.md (ADR-U11-001 đến 007) và traceability.json, không còn phát hiện Critical hay Major. Còn một điểm cần chủ dự án xác nhận ở gate là cách hiểu hẹp FR23.1 (OQ-U11-8).
