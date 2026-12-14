## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-13T07:25:53Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261213-u6-admin-content/inception/domain-design/components.md > component Content depends_on ContentRendering; decisions.md > ADR-001 | Content (backend .NET) được khai báo phụ thuộc đồng bộ vào ContentRendering (thư viện TypeScript). Hai bên khác runtime, nên cạnh này không thể là lời gọi. Thực tế chỉ dùng chung một tệp danh sách thành phần. Việc "đánh dấu lỗi kèm vị trí" khi lưu (FR6E.3) cần bộ phân tích Markdown phía .NET, khác với bộ dựng TypeScript ở xem trước. ADR-001 bác phương án "hai thư viện riêng" vì dễ lệch, nhưng thiết kế vẫn dẫn tới hai bộ phân tích (xem trước và kiểm tra khi lưu) mà chỉ danh sách được dùng chung. Xem trước báo hợp lệ nhưng lưu từ chối, hoặc ngược lại, là rủi ro thật. Việc này mới nằm ở OQ-U6-6 và chưa có ràng buộc nào về tính nhất quán. | Ghi rõ trong components.md và ADR-001 rằng phần dùng chung chỉ là dữ liệu danh sách thành phần, không phải mã. Đổi loại cạnh Content đến ContentRendering cho đúng bản chất, hoặc bỏ cạnh và ghi là hợp đồng dữ liệu. Thêm một ràng buộc kiểm thử: cùng một bộ mẫu Markdown phải cho cùng kết quả chấp nhận hoặc từ chối ở cả hai phía. Giữ OQ-U6-6 làm điều kiện chặn của Functional Design. | Resolved (reviewer) |
| R-02 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/domain-design/components.md > entity SitePage (identifier: slug) | SitePage dùng `slug` làm identifier, nhưng slug được sinh từ tiêu đề và chỉ khóa sau lần xuất bản đầu, nên có thể đổi trước đó. MediaUsage tham chiếu SitePage qua `usedById`, và định danh đổi được làm gãy tham chiếu này. Đồng thời Content nói trang chính sách "chỉ sửa" (không tạo, không xóa), nên chưa rõ slug được sinh khi nào và từ đâu. | Dùng định danh bất biến (ví dụ `id`) cho SitePage và giữ slug làm thuộc tính. Hoặc nêu rõ trang chính sách là tập cố định có slug đặt sẵn. Ghi quyết định này vào Functional Design hoặc một OQ. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/domain-design/components.md > component CacheRefresh (style: event); decisions.md > ADR-002 | Tín hiệu từ Content sang CacheRefresh chưa nêu độ bền. Nếu tiến trình dừng sau khi lưu nhưng trước khi làm mới, trang công khai giữ nội dung cũ vượt NFR2 (≤ 10 giây) mà không có dấu vết nào. Thiết kế chỉ nêu "thử tối đa 3 lần" và cảnh báo vào nhật ký. ADR-002 cũng nói U7 (lịch xuất bản) sẽ dùng lại, nhưng lịch xuất bản cần làm mới không do lần lưu nào kích hoạt. | Ghi nhận trong ADR-002 là chấp nhận rủi ro mất tín hiệu khi tiến trình dừng (làm mới nằm trong tiến trình, không có hàng đợi bền), hoặc thêm OQ cho NFR Design về cách bù, ví dụ hết hạn cache theo thời gian. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/domain-design/decisions.md > ADR-001 đến ADR-005 | Số ADR của U6 (ADR-001 đến ADR-005) trùng với ADR-001 đến ADR-005 của chương trình và của U5. Văn bản có ghi "của chương trình" hoặc "của U5" ở nhiều chỗ, nhưng ADR-003 ("như ADR-001 của chương trình") và cách nhắc ngắn ở nơi khác dễ bị hiểu nhầm. | Dùng tiền tố khác, ví dụ U6-ADR-001, hoặc luôn ghi tiền tố nguồn khi dẫn chiếu chéo. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/domain-design/components.md > component PublicSite (depends_on, external_dependencies) | Content gọi CacheRefresh, và CacheRefresh gọi đường làm mới của PublicSite. Đường này chỉ là phụ thuộc ngoài của CacheRefresh nên không có cạnh nào đi từ PublicSite ngược về Content hay CacheRefresh. Vì vậy PublicSite không khai bất kỳ phụ thuộc nào vào hợp đồng làm mới có ký, trong khi nó phải cung cấp đường đó và tag. Hợp đồng tag và chữ ký đang không có chủ ở cả hai phía. | Ghi ở Functional Design hoặc NFR Design rằng hợp đồng tag và chữ ký của đường làm mới thuộc Unit nào. Cân nhắc thêm một dòng vào hành vi của PublicSite nói nó phục vụ đường làm mới này. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261213-u6-admin-content/inception/domain-design/decisions.md > U6-ADR-001 Consequences | Xem trước gọi API khi người dùng gõ, nhưng chưa có ngưỡng nào cho độ trễ hay tần suất. Chỉ có câu "cần giới hạn tần suất". Cũng chưa nói endpoint xem trước chịu giới hạn thân yêu cầu 1 MiB và 100.000 ký tự (NFR17) hay không. | Thêm một open question cho NFR Design về độ trễ và giới hạn tần suất của endpoint xem trước, và nói nó dùng chung giới hạn kích thước với endpoint lưu. | New |

> R-01 Reviewer note: Khối ContentRendering đã bị bỏ. Content (.NET) tự dựng, làm sạch và kiểm tra Markdown, có endpoint xem trước. PublicSite dựng riêng. Phần dùng chung chỉ là dữ liệu danh sách thành phần được phép (U6-ADR-001). OQ-U6-6 vẫn là điều kiện chặn (US2.1, US2.2) và có hai phần: cách dùng chung danh sách, và ràng buộc kiểm thử dùng chung bộ mẫu cho cả hai phía.

> R-02 Reviewer note: SitePage có định danh `id` bất biến. Slug chỉ là thuộc tính. MediaUsage tham chiếu bằng định danh (U6-ADR-003, danh mục).

> R-03 Reviewer note: CacheRefresh ghi rõ tín hiệu nằm trong tiến trình và không bền. Rủi ro được chấp nhận ở U6 (U6-ADR-002) và cách bù được ghi là OQ-U6-7 cho NFR Design.

> R-04 Reviewer note: Các ADR của U6 dùng tiền tố `U6-`. Mọi tham chiếu sang ADR khác đều ghi nguồn ("của chương trình", "của U5").

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Kiểm tra catalogue YAML (đọc tay) | PASS | 6 component, tên duy nhất. depends_on và dependents đối xứng ở cả 9 cạnh. Đồ thị không có vòng. Mỗi entity (Profile, Experience, Skill, Project, SitePage, MediaAsset, MediaUsage) có đúng một chủ và có identifier. Mọi reference khai `owned_by` đúng. Hạ tầng (PostgreSQL, RustFS, đường làm mới) chỉ nằm ở external_dependencies. |
| Tìm tham chiếu ContentRendering (grep) | PASS | Không còn component hay cạnh phụ thuộc nào. Chỉ còn 3 lần nhắc trong mục Alternatives Rejected của components.md và decisions.md, ghi đúng là phương án đã bị loại. |
| traceability.json so với stories.md | PASS | 37 mã US trong stories.md, 37 mã trong upstream_ids, mỗi mã có coverage với target là component hoặc entity có trong catalogue. |
| Hệ quả Q1=B | PASS | Có hai bộ dựng (.NET cho xem trước và kiểm tra khi lưu, Next.js cho trang công khai) và rủi ro lệch AC2.1.3 được ghi trung thực ở U6-ADR-001 và OQ-U6-6. |

### Summary

Cả bốn finding trước đã được xử lý. Catalogue nhất quán, không còn dấu vết của ContentRendering ngoài mục phương án bị loại, và hệ quả của Q1=B được ghi trung thực. Chỉ còn hai điểm Minor, không chặn.
