# Requirements Analysis – Câu hỏi: làm lại giao diện public site kiểu Magic UI

Bối cảnh đã biết từ code và tài liệu: ảnh bìa và ảnh đại diện lấy từ đường dẫn cùng nguồn gốc `/media/...` nên khớp `img-src 'self' data:` của CSP; chế độ sáng/tối hiện theo hệ điều hành và có nút chuyển; nút Liên hệ chỉ hiện khi `FEATURE_CONTACT` bật. Những điều đã chốt ở Ideation (hero, dock, thẻ dự án, ba hiệu ứng, Lighthouse, truy cập) không hỏi lại.

## Q1. [Thiết kế] Dock nổi hoạt động thế nào? (làm rõ R-05 của Rough Mockups)

- A. Cố định ở cạnh dưới màn hình; nội dung có đệm dưới để không bị che; mỗi mục có vùng chạm tối thiểu 44 px; vùng điều hướng có nhãn `nav` rõ ràng; Tab đi theo thứ tự nội dung rồi tới dock
- B. Cố định ở cạnh dưới nhưng tự ẩn khi cuộn xuống, hiện lại khi cuộn lên
- C. Chưa xác định
- X. Other (please specify)

[Answer]: B

## Q2. [Thiết kế] Dock chứa những mục nào?

- A. Tên site (về trang chủ), Dự án, CV, nút sáng/tối, chuyển ngôn ngữ EN/VI; mục Liên hệ chỉ thêm vào khi `FEATURE_CONTACT` bật; mục Blog chỉ thêm khi tính năng blog bật
- B. Như A nhưng không bao giờ có mục Liên hệ và Blog trong dock
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q3. [Thiết kế] Thẻ dự án hiển thị tag ở đâu? (làm rõ R-04 của Rough Mockups)

- A. Cả thẻ trên trang chủ và thẻ trên trang danh sách đều có tag; bộ lọc tag ở trang danh sách chỉ đổi giao diện, không đổi cách hoạt động
- B. Chỉ thẻ trên trang danh sách có tag
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q4. [Sản phẩm] Khi dữ liệu thiếu hoặc API lỗi, giao diện mới xử lý thế nào?

Các tình huống: dự án không có ảnh bìa, không có ảnh đại diện, không có số liệu, danh sách dự án rỗng, timeline rỗng, API tạm thời lỗi.

- A. Giữ đúng hành vi hiện tại của site (khung giữ chỗ cho ảnh, ẩn khối rỗng, trang lỗi) và thiết kế lại giao diện cho cả các trạng thái đó; không đổi logic lấy dữ liệu
- B. Có thêm trạng thái trống mới (ví dụ thông báo "chưa có dự án") cho danh sách rỗng
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q5. [Thiết kế] Hiệu ứng blur-fade khi cuộn làm bằng cách nào?

- A. CSS thuần; nếu trình duyệt không hỗ trợ thì nội dung hiện ngay, không ẩn nội dung; tắt hẳn khi `prefers-reduced-motion`
- B. Cho phép một đoạn JavaScript nhỏ (IntersectionObserver) để chạy hiệu ứng ổn định hơn giữa các trình duyệt, vẫn tắt khi `prefers-reduced-motion` và vẫn nằm trong CSP hiện tại
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q6. [Chất lượng] Kiểm tra giao diện mới bằng cách nào?

- A. Các test hiện có vẫn xanh, cộng ảnh chụp so sánh (Playwright) cho trang chủ EN và VI, sáng và tối, ở 360, 768 và 1280 px; chạy Lighthouse cho trang chủ EN/VI; chủ site tự xem trang chạy thử
- B. Chỉ các test hiện có và chủ site tự xem trang chạy thử, không thêm ảnh chụp so sánh
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q7. [Thiết kế] Màu nhấn duy nhất chọn màu nào? (nằm trong design token, đạt tương phản chữ ≥ 4.5:1 ở cả sáng và tối)

- A. Xanh dương
- B. Xanh lá
- C. Cam
- D. Để thiết kế chọn, miễn đạt tương phản
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
