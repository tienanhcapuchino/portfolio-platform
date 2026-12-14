# Câu hỏi Domain Design – U6 Admin Content

Thiết kế chung của chương trình (`docs/inception/domain-design/components.md`, ADR-001, ADR-006 đến ADR-009) và Domain Design của U5 đã chốt: Content sở hữu Profile, Experience, Skill, Project, Post, SitePage; Media sở hữu ảnh và chỗ dùng; Content không bị Media gọi ngược; khóa phiên bản, slug duy nhất kể cả thùng rác, xuất bản từng ngôn ngữ. U6 dùng lại tất cả, không hỏi lại. Các câu dưới chỉ chốt những ranh giới mới mà U6 tạo ra. Ranh giới ở đây là mức "khối xây dựng"; cách gom thành Unit và chi tiết lưu trữ thuộc các stage sau.

## Q1. [Kiến trúc] Việc dựng Markdown thành HTML (cho xem trước ở admin và cho trang công khai) đặt ở đâu?

Lý do hỏi: AC2.1.3 đòi xem trước và trang công khai cho cùng cấu trúc HTML đầu ra; AC2.1.2 và NFR6 đòi làm sạch nội dung; danh sách thành phần có sẵn (OQ-U6-3) phải dùng chung một chỗ.

A. Một khối dùng chung `ContentRendering` (thư viện trong monorepo) mà cả PublicSite và AdminApp cùng dùng để dựng và làm sạch Markdown; danh sách thành phần có sẵn định nghĩa một lần ở đó
B. Admin gọi một endpoint xem trước của Content, Content dựng HTML bằng mã phía máy chủ; PublicSite dựng riêng bằng mã của Next.js
C. Hai bên tự dựng bằng hai thư viện riêng, kiểm thử so sánh đầu ra
X. Other (please specify)

[Answer]: B (đổi từ A sau review; chủ site chọn khi yêu cầu sửa)

## Q2. [Kiến trúc] Việc báo cho site công khai làm mới cache sau khi lưu được mô hình hóa thế nào?

Lý do hỏi: PublicSite đang gọi Content (đọc nội dung), còn sau khi lưu Content phải báo PublicSite làm mới (FR6H.1); nếu vẽ thành một cạnh gọi ngược sẽ tạo vòng giữa hai component.

A. Là một phụ thuộc ngoài của Content (đường dẫn làm mới có ký của site web, gọi sau khi lưu xong), không phải component và không tạo cạnh ngược; PublicSite vẫn chỉ gọi Content
B. Một component riêng `CacheRefresh` làm cầu nối, nhận sự kiện từ Content và gọi PublicSite
X. Other (please specify)

[Answer]: B

## Q3. [Kiến trúc] Content (đã sở hữu cả năm loại nội dung của U6) có nên tách ra không?

Lý do hỏi: Dự án và trang chính sách có slug, nháp, xuất bản và (Dự án) thùng rác; Hồ sơ, Kinh nghiệm, Kỹ năng chỉ lưu và xóa hẳn, nhưng chung khóa phiên bản, chung nguồn dữ liệu của CV PDF và chung đường làm mới site.

A. Giữ một component Content cho cả năm loại (như ADR-001 của chương trình); hai nhóm quy tắc là hai nhóm hành vi bên trong
B. Tách thành hai component: `PublishedContent` (Dự án, trang chính sách, Post) và `ProfileContent` (Hồ sơ, Kinh nghiệm, Kỹ năng, CV PDF), mỗi component có khóa phiên bản và đường làm mới riêng
X. Other (please specify)

[Answer]: A

## Q4. [Giao diện] Các phần dùng chung của màn hình soạn (tab ngôn ngữ, ô slug, xung đột, bản giữ ở trình duyệt, chọn ảnh) nằm ở đâu trong AdminApp?

Lý do hỏi: chương trình chốt không có package `ui` dùng chung giữa web và admin; các phần này dùng cho cả năm màn hình soạn của U6 và Blog (U7) sau này.

A. Một module nội bộ của AdminApp (bộ phần dùng chung cho màn hình soạn), không phải component riêng; mỗi loại nội dung là một feature gọi module đó
B. Một package dùng chung trong monorepo tách khỏi AdminApp
X. Other (please specify)

[Answer]: A

## Q5. [Kiến trúc] Chốt cách vẽ CacheRefresh để không tạo vòng trong đồ thị component

Lý do hỏi: ở Q2 bạn chọn component riêng CacheRefresh. Nếu Content gọi CacheRefresh, CacheRefresh gọi PublicSite, mà PublicSite lại gọi Content (đọc nội dung), thì ba component tạo thành một vòng; đồ thị component phải không có vòng trừ khi cố ý và ghi lý do.

A. CacheRefresh không gọi PublicSite như một component; đường làm mới có ký của site web được khai là phụ thuộc ngoài (external_dependencies) của CacheRefresh, nên đồ thị chỉ có Content, rồi CacheRefresh, và PublicSite chỉ gọi Content (không vòng)
B. Giữ cạnh CacheRefresh gọi PublicSite và ghi rõ đây là vòng cố ý (một ADR) vì hai chiều gọi khác loại: đọc đồng bộ và làm mới bất đồng bộ
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Content dựng, làm sạch và kiểm tra Markdown phía máy chủ và cung cấp endpoint xem trước cho AdminApp; PublicSite dựng riêng bằng mã Next.js; không còn khối dùng chung ContentRendering.
- Q2 và Q5: Có component riêng CacheRefresh nhận tín hiệu từ Content; đường làm mới có ký của site web là phụ thuộc ngoài của CacheRefresh, nên đồ thị không có vòng.
- Q3: Giữ một component Content cho cả năm loại nội dung.
- Q4: Các phần dùng chung của màn hình soạn là module nội bộ của AdminApp, không phải component riêng.

- Looks correct
- Request changes

[Answer]: Looks correct
