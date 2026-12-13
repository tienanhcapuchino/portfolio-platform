# Câu hỏi NFR Requirements – U6 Admin Content

Đầu vào: `functional-design/functional-spec.md` và `rules.md`, `requirements-analysis/requirements.md` (NFR2, NFR5, NFR6, NFR8, NFR12, NFR17 đến NFR20), `contract-design/contract-summary.md`, `codekb/portfolio-platform/technology-stack.md`. Stack đã chốt (.NET 10, EF Core, PostgreSQL 17, Next.js, Vite React, Seq, Docker Compose) nên không hỏi lại về công nghệ; chỉ hỏi các con số và mức chấp nhận chưa có. Các câu OQ-U6-7 và OQ-U6-8 chốt mục tiêu ở đây, cách làm để NFR Design.

## Đã có sẵn (không hỏi lại)

- Độ trễ làm mới site ≤ 10 giây (NFR2); thân yêu cầu ≤ 1 MiB và trường ≤ 100.000 ký tự (NFR17); coverage ≥ 80% (NFR5); Lighthouse và axe (NFR8, NFR20); migration cộng thêm (NFR12); không ghi bí mật vào log (NFR6).
- Một người dùng admin duy nhất, một VPS dùng chung với Odoo, giới hạn bộ nhớ theo dịch vụ trong Compose.

## Q1. [Hiệu năng] Xem trước Markdown: độ trễ và giới hạn tần suất? (OQ-U6-8)

Lý do hỏi: endpoint xem trước chạy bộ dựng và làm sạch ở máy chủ mỗi lần chủ site ngừng gõ; nội dung có thể tới 100.000 ký tự và dùng chung hạn mức thân 1 MiB.

A. p95 ≤ 300 ms cho nội dung 100.000 ký tự, tối đa 60 yêu cầu mỗi phút mỗi phiên, giao diện chờ 500 ms sau lần gõ cuối; vượt hạn mức trả 429 và giao diện tự thử lại sau
B. p95 ≤ 1 giây cho nội dung 100.000 ký tự, tối đa 30 yêu cầu mỗi phút mỗi phiên, giao diện chờ 800 ms: nhẹ tải hơn nhưng xem trước chậm hơn
C. Không giới hạn tần suất riêng, chỉ dùng hạn mức chung hiện có của API admin
X. Other (please specify)

[Answer]: A

## Q2. [Hiệu năng] Lưu nội dung: độ trễ mục tiêu?

Lý do hỏi: lưu gồm kiểm tra Markdown, ghi giao dịch, đăng ký ảnh và gửi tín hiệu làm mới; thân tới 1 MiB đi qua nginx admin và Cloudflare.

A. p95 ≤ 500 ms với thân ≤ 100 KiB và ≤ 2 giây với thân 1 MiB, đo ở API (không tính mạng của người dùng)
B. p95 ≤ 1 giây với thân ≤ 100 KiB và ≤ 4 giây với thân 1 MiB
X. Other (please specify)

[Answer]: A

## Q3. [Mở rộng] Quy mô dữ liệu thiết kế cho?

Lý do hỏi: danh sách không phân trang (AC11.1.3) và đổi thứ tự gửi cả danh sách, nên quy mô quyết định truy vấn và chỉ mục.

A. Tối đa 200 Dự án (kể cả thùng rác), 100 Kinh nghiệm, 300 Kỹ năng, 50 trang chính sách, 1 quản trị viên, tối đa 5 yêu cầu ghi đồng thời; danh sách và đổi thứ tự trả đủ trong một yêu cầu; không cần phân trang hay bộ nhớ đệm riêng cho admin
B. Tối đa 1.000 Dự án và 1.000 Kỹ năng: dự phòng rộng hơn nhưng danh sách dài có thể cần phân trang, trái AC11.1.3
X. Other (please specify)

[Answer]: B, và đổi AC11.1.3 sang phân trang theo số trang, mỗi trang 20 dòng cho Dự án và Kỹ năng (Kinh nghiệm giữ một danh sách); các tài liệu đã duyệt liên quan được sửa tại chỗ

## Q4. [Quan sát] Ghi nhận thay đổi nội dung thế nào?

Lý do hỏi: chủ site cần biết ai sửa gì khi nào; NFR6 cấm ghi chữ nhạy cảm vào log nhưng nội dung bài viết bản thân không phải bí mật; lịch sử phiên bản sẽ tốn bảng và dung lượng.

A. Mỗi thao tác ghi tạo một sự kiện có cấu trúc trong nhật ký ứng dụng (Seq): loại nội dung, id, thao tác, version trước và sau, kết quả, mã lỗi; không kèm nội dung văn bản; không thêm bảng lịch sử
B. Như A và thêm bảng lịch sử các phiên bản (giữ nội dung mỗi lần lưu) để xem và khôi phục: nhiều dung lượng và phải thiết kế thêm màn hình, ngoài phạm vi các story của U6
X. Other (please specify)

[Answer]: A

## Q5. [Độ tin cậy] Tín hiệu làm mới site bị mất (API khởi động lại giữa lúc lưu và làm mới) thì chấp nhận mức nào? (OQ-U6-7)

Lý do hỏi: quyết định ADR-004 đã chọn tín hiệu trong tiến trình, không bền; mất tín hiệu nghĩa là trang public có thể giữ bản cũ sau 10 giây dù dữ liệu đã lưu.

A. Chấp nhận mất hiếm, với lưới an toàn theo thời gian: mọi trang public tự hết hạn bộ nhớ đệm sau tối đa 5 phút nên bản cũ không tồn tại lâu hơn 5 phút; không thêm hàng đợi bền
B. Chấp nhận mất, lưới an toàn 1 giờ: ít tải hơn nhưng bản cũ có thể tồn tại lâu
C. Không được mất: thêm hàng đợi bền (bảng ghi tín hiệu chờ) với tiến trình nền thử lại; phức tạp hơn và thay quyết định ADR-004
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Xem trước p95 ≤ 300 ms cho nội dung 100.000 ký tự; tối đa 60 yêu cầu mỗi phút mỗi phiên, vượt trả 429; giao diện chờ 500 ms sau lần gõ cuối.
- Q2: Lưu p95 ≤ 500 ms với thân ≤ 100 KiB và ≤ 2 giây với thân 1 MiB, đo ở API.
- Q3: Thiết kế cho tối đa 1.000 Dự án (kể cả thùng rác) và 1.000 Kỹ năng; AC11.1.3 đổi sang phân trang theo số trang, 20 dòng mỗi trang cho Dự án và Kỹ năng, Kinh nghiệm giữ một danh sách (tối đa 100); các tài liệu đã duyệt liên quan (stories, requirements, hợp đồng, mockup, quy tắc BR13.1) đã được sửa tại chỗ.
- Q4: Mỗi thao tác ghi tạo một sự kiện có cấu trúc trong Seq (loại, id, thao tác, version trước và sau, kết quả, mã lỗi, không kèm nội dung văn bản); không có bảng lịch sử phiên bản.
- Q5: Tín hiệu làm mới trong tiến trình, không bền; lưới an toàn theo thời gian khiến trang public tự làm mới sau tối đa 5 phút; không thêm hàng đợi bền.

- Looks correct
- Request changes

[Answer]: Looks correct
