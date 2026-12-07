# Requirements – Làm lại giao diện public site kiểu Magic UI

Nguồn: `intent-statement.md`, `scope-document.md` (Ideation, đã duyệt), `initiative-brief.md`, `wireframes.md`, và `requirements-analysis-questions.md` (Q1–Q7, ký hiệu `[Q<n>]` bên dưới). Kết quả quét code `apps/web` được dùng để xác định hiện trạng.

## Intent analysis

Chủ site muốn trang public trông chuyên nghiệp theo phong cách Magic UI trước khi gửi link kèm CV cho recruiter/HR và tech lead/CTO (intent-statement: Problem Statement, Target Customer). Đây là việc đổi giao diện (restyle) của các trang public hiện có trong `apps/web`: không đổi API, dữ liệu, admin hay hạ tầng, và không thêm trang hoặc tính năng mới (scope-document: Ngoài phạm vi).

Hiện trạng đã biết từ code: giao diện là CSS thuần tối giản; màu lấy từ gói `@portfolio/design-tokens` (dùng chung với admin); chế độ sáng/tối theo hệ điều hành và có nút chuyển; ảnh chỉ nhận đường dẫn cùng nguồn gốc `/media/...` khớp CSP `img-src 'self' data:`; nút Liên hệ chỉ hiện khi `FEATURE_CONTACT` bật.

## Functional requirements

### FR1 – Trang chủ (EN `/`, VI `/vi`)

- **FR1.1 Hero:** ảnh chân dung tròn lấy từ dữ liệu hồ sơ, tên lớn, tagline, nút Tải CV và nút Liên hệ, căn giữa (scope-document; wireframes Màn hình 1). Nút Liên hệ chỉ hiện khi `FEATURE_CONTACT` bật và trỏ tới `/contact` như hiện nay; không tạo trang `/contact` mới (initiative-brief).
- **FR1.2 Thanh số liệu:** trình bày các số liệu hiện có theo phong cách mới.
- **FR1.3 Khối "site này là hệ thống production":** giữ nội dung hiện có, trình bày lại.
- **FR1.4 Dự án nổi bật:** thẻ dự án theo FR2.3, nút "Xem tất cả dự án".
- **FR1.5 Timeline kinh nghiệm:** restyle phần timeline đã có; không thêm dữ liệu mới.
- **FR1.6 Nhóm kỹ năng:** trình bày lại các nhóm kỹ năng hiện có.

### FR2 – Dự án

- **FR2.1 Danh sách dự án:** lưới thẻ dự án với bộ lọc tag; bộ lọc chỉ đổi giao diện, không đổi cách hoạt động (Q3).
- **FR2.2 Chi tiết dự án:** đầu trang có tên, 3 số liệu, tag; nội dung Markdown dựng bằng bộ dựng hiện có; liên kết quay lại "Dự án".
- **FR2.3 Thẻ dự án:** ảnh bìa, tên, mô tả ngắn, tag và tối đa 3 số liệu; tag hiển thị ở cả thẻ trên trang chủ và trang danh sách (Q3; wireframes).

### FR3 – Phần dùng chung

- **FR3.1 Dock điều hướng nổi:** cố định ở cạnh dưới mọi kích cỡ, thay menu ngang; nội dung có đệm dưới để không bị che; có nhãn `nav`; mỗi mục có vùng chạm tối thiểu 44 px; thứ tự Tab đi theo nội dung rồi tới dock (wireframes; Q1).
- **FR3.2 Mục trong dock:** tên site (về trang chủ), Dự án, CV, nút sáng/tối, chuyển ngôn ngữ EN/VI; mục Liên hệ chỉ thêm khi `FEATURE_CONTACT` bật, mục Blog chỉ thêm khi `FEATURE_BLOG` bật (Q2; initiative-brief).
- **FR3.3 Footer:** có trên mọi trang; chứa liên kết Chính sách riêng tư.
- **FR3.4 Nút sáng/tối và chuyển ngôn ngữ:** giữ hành vi hiện tại (theo hệ điều hành, có nút chuyển), chỉ đổi giao diện, đặt trong dock.
- **FR3.5 Liên kết bỏ qua tới nội dung:** vẫn có ở đầu mọi trang.
- **FR3.6 Trang lỗi và 404:** dùng cùng ngôn ngữ thị giác mới.

### FR4 – CV và Chính sách riêng tư

- **FR4.1 Trang CV:** hiển thị nội dung CV hiện có và nút Tải CV PDF, theo phong cách mới.
- **FR4.2 Trang Chính sách riêng tư:** trình bày lại văn bản hiện có.

### FR5 – Hiệu ứng

- **FR5.1 Blur-fade khi cuộn:** CSS thuần; nếu trình duyệt không hỗ trợ thì nội dung hiện ngay, không ẩn nội dung; tắt hẳn khi `prefers-reduced-motion` (Q5).
- **FR5.2 Dock tự ẩn khi cuộn xuống, hiện lại khi cuộn lên:** dùng một đoạn JavaScript nhỏ; dock luôn hiện khi có focus bàn phím bên trong, khi bật `prefers-reduced-motion`, và khi JavaScript không chạy (Q1; initiative-brief).
- **FR5.3 Nền trang trí:** lưới chấm hoặc gradient bằng CSS, không ảnh nền ngoài nguồn gốc.

### FR6 – Trạng thái dữ liệu thiếu hoặc API lỗi

- **FR6.1** Giữ đúng hành vi hiện tại và thiết kế lại giao diện cho từng trạng thái: không có ảnh bìa hoặc ảnh đại diện (khung giữ chỗ, hoặc chữ cái đầu của tên), không có số liệu (ẩn khối), danh sách dự án hoặc timeline rỗng (ẩn khối rỗng), API lỗi (trang lỗi); không đổi logic lấy dữ liệu (Q4).
- **FR6.2** Văn bản dài hoặc tiếng Việt có dấu không làm vỡ bố cục: tên dự án, tag và tiêu đề tự xuống dòng, không tràn ngang (corner checklist).

### FR7 – Phong cách thị giác

- **FR7.1** Nền trung tính (sáng/tối) cộng một màu nhấn duy nhất là xanh dương, nằm trong hệ design token, với chế độ sáng và tối đều có giá trị (Q7; Q3 của Rough Mockups).
- **FR7.2** Thay đổi màu chỉ áp dụng cho `apps/web`; admin site không đổi (xem Open questions về gói token dùng chung).

## Non-functional requirements

- **NFR1 Hiệu năng:** Lighthouse ≥ 95 ở Performance, Accessibility, Best Practices, SEO cho trang chủ EN `/` và VI `/vi`, mobile và desktop, chế độ sáng (scope-document; Intent Statement: Success Metrics). Hiệu ứng không dùng thư viện animation nặng.
- **NFR2 Bố cục:** không có thanh cuộn ngang và không lỗi bố cục ở mọi chiều rộng từ 360 đến 1920 px, ở cả chế độ sáng và tối.
- **NFR3 Truy cập:** dùng được bằng bàn phím; hiệu ứng tắt khi `prefers-reduced-motion`; chữ thường tương phản ≥ 4.5:1 và thành phần giao diện ≥ 3:1 ở cả sáng và tối; mỗi trang có một `h1`, landmark `main`, `nav` (dock) và `footer`; chuẩn WCAG đầy đủ để sau (Q6 của Rough Mockups).
- **NFR4 Bảo mật CSP:** không nới chính sách CSP hiện tại: không script nội tuyến ngoài nonce, không ảnh hoặc font từ nguồn ngoài; ảnh chỉ qua `/media/...` cùng nguồn gốc.
- **NFR5 Không hồi quy:** dữ liệu từ API, song ngữ EN và VI, chế độ sáng/tối, đường dẫn, SEO (sitemap, thẻ meta) và toàn bộ test hiện có của `apps/web` vẫn xanh (Intent Statement: Success Metrics).
- **NFR6 Kiểm chứng giao diện:** thêm ảnh chụp so sánh (Playwright) cho trang chủ EN và VI, sáng và tối, ở 360, 768 và 1280 px; chạy Lighthouse cho trang chủ EN và VI; chủ site tự xem trang chạy thử và duyệt (Q6; Scope Definition Q5).
- **NFR7 Hoạt động khi không có JavaScript:** nội dung và dock hiển thị đầy đủ và dùng được khi JavaScript không chạy; JavaScript chỉ thêm hành vi tự ẩn của dock.

## Constraints

- Không đổi API, dữ liệu, admin site hay hạ tầng (Intent Statement: Initial Scope Signal).
- Không thêm trang hoặc tính năng mới ngoài các trang public hiện có (Intent Statement: Initial Scope Signal).
- Không thêm thư viện animation nặng làm hỏng Lighthouse hoặc CSP (Intent Statement: Initial Scope Signal).
- Quy tắc dự án: mọi thay đổi phải qua `pwsh -File scripts/verify.ps1` trước khi đề nghị duyệt; AI không tự commit hay push.
- Chỉ một người làm, không có ngày cứng (Approval & Handoff Q3).

## Assumptions

- Dock được coi là restyle của điều hướng hiện có, không phải tính năng mới (Scope Definition).
- Mục Blog trong dock chỉ có ý nghĩa khi tính năng blog bật; hiện chưa có route blog trong `apps/web`, nên mục này không hiển thị trong bản này.
- Hình đại diện dùng ảnh trong dữ liệu hồ sơ; khi không có ảnh thì dùng chữ cái đầu của tên làm hình đại diện (hành vi dự phòng, chủ site có thể sửa).
- Điểm liên hệ cuối luồng là nút Liên hệ hiện có; khi `FEATURE_CONTACT` tắt thì người xem liên hệ qua các liên kết đã có trên site (GitHub, LinkedIn).

## Out of scope

- Đổi API, dữ liệu, admin, hạ tầng, pipeline CI/CD.
- Trang `/contact`, trang blog hoặc bất kỳ trang mới nào.
- Chuẩn WCAG đầy đủ (Lighthouse Accessibility ≥ 95 vẫn giữ).
- Thư viện animation nặng, ảnh hoặc font từ nguồn ngoài.
- Thay đổi logic lấy dữ liệu, cache và cơ chế làm mới nội dung (ISR).

## Open questions

- Gói `@portfolio/design-tokens` dùng chung với admin. Đổi màu nhấn thành xanh dương có thể cần ghi đè riêng trong `apps/web` để không đổi giao diện admin; cách làm cụ thể chốt ở Functional Design.
- Khi `FEATURE_CONTACT` tắt, chưa có lối liên hệ nổi bật ngoài các liên kết GitHub/LinkedIn; chủ site đã chấp nhận hành vi hiện tại (Approval & Handoff Q5).
