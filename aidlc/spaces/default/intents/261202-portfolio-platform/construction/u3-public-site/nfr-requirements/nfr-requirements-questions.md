# Câu hỏi NFR Requirements – u3-public-site

Phạm vi: web public (Next.js) và phần API mở rộng của U3 (sinh CV PDF, điểm đọc khả năng sinh CV, phát sự kiện, gọi làm mới cache). Các mục tiêu của U1 và U2 (NFR1.1–NFR1.10, NFR3.1–NFR3.9, NFR6.1–NFR6.24, NFR9.1–NFR9.14) vẫn áp dụng. Chỉ hỏi những điểm tài liệu đã duyệt chưa chốt.

## Q1. [Hiệu năng] Mục tiêu và cách giữ độ trễ của CV PDF

Sinh PDF tốn CPU trên VPS dùng chung (ADR-013, cần cache). Dữ liệu CV chỉ đổi khi chủ site sửa Profile, Experience hoặc Skill.

A. Giữ PDF đã sinh trong bộ nhớ của api, khóa theo ngôn ngữ và dấu nhận dạng nội dung; mất khi api khởi động lại. Mục tiêu p95 ≤ 500 ms khi đã có trong bộ nhớ, ≤ 3 giây khi phải sinh mới; tối đa một lần sinh đồng thời cho cùng một ngôn ngữ (đề xuất)
B. Sinh lại ở mọi yêu cầu; mục tiêu p95 ≤ 3 giây; không giữ trạng thái
C. Sinh sẵn khi dữ liệu đổi và lưu thành tệp trên volume
X. Other (please specify)

[Answer]: A

## Q2. [Bảo mật] Ngưỡng giới hạn tần suất của tải CV

Câu hỏi mở C2/C3: ngưỡng của tải CV. Chính sách riêng theo IP, bên cạnh `public-read` 120 yêu cầu mỗi phút của U2. Người xem phía sau cùng một mạng công ty dùng chung một IP.

A. 10 yêu cầu mỗi phút cho mỗi IP, tính riêng cho `cv.pdf` (đề xuất)
B. 5 yêu cầu mỗi phút cho mỗi IP
C. 30 yêu cầu mỗi phút cho mỗi IP
X. Other (please specify)

[Answer]: A

## Q3. [Độ tin cậy] Thời gian chờ và thử lại của các lời gọi giữa web và api

Web gọi API 2 giây (NFR3.6). Câu hỏi mở: số lần thử lại của web khi gọi API (C1, C3) và của API khi gọi làm mới cache (C8).

A. Web → API: chờ 2 giây, thử lại một lần sau 200 ms cho yêu cầu đọc; API → web (làm mới): chờ 2 giây mỗi lần, tối đa 3 lần cách nhau 200 ms, 500 ms (đề xuất)
B. Không thử lại ở cả hai chiều; nội dung cũ hiện cho tới khi cache hết hạn 60 giây
C. Web → API thử lại hai lần; API → web thử lại 5 lần
X. Other (please specify)

[Answer]: A

## Q4. [Bảo mật] Header bảo mật và chính sách nội dung (CSP) của trang public

U1 chỉ có `X-Content-Type-Options` và `Referrer-Policy`; danh sách đầy đủ chốt ở đây (AC4.10.3). Trang là bản cache chung nên không dùng nonce theo yêu cầu (PS29).

A. CSP chặt: `default-src 'self'`; `script-src` gồm `'self'`, băm SHA-256 của đoạn sáng/tối nội tuyến và địa chỉ script Umami cấu hình; `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`. Thêm `Strict-Transport-Security` một năm không preload, `Permissions-Policy` tắt camera, micro, định vị, `Referrer-Policy: strict-origin-when-cross-origin` (đề xuất)
B. Như A nhưng CSP chạy ở chế độ chỉ báo cáo (không chặn) ở lần đầu, bật chặn sau khi kiểm
C. Chỉ các header đơn giản (nosniff, Referrer-Policy, X-Frame-Options), không CSP
X. Other (please specify)

[Answer]: A

## Q5. [Chất lượng] Cách chạy Lighthouse để đạt ≥ 95

Lighthouse mặc định giả lập điện thoại và làm chậm mạng, khó hơn bản máy tính. Stack đã có service `lighthouse` trong Compose (1,5 GB RAM, chỉ chạy khi cần).

A. Hồ sơ điện thoại (mặc định), ba lần chạy lấy trung vị, trên năm trang: trang chủ, danh sách dự án, một chi tiết dự án, CV, chính sách; cả hai ngôn ngữ ở trang chủ; bốn hạng mục đều ≥ 95 (đề xuất)
B. Hồ sơ máy tính, một lần chạy mỗi trang
C. Điện thoại cho trang chủ và CV, máy tính cho các trang còn lại
X. Other (please specify)

[Answer]: A

## Q6. [Quan sát] Log của web

API đã ghi log có cấu trúc tới console và Seq (NFR10.1, NFR10.2). Web cần ghi các lỗi gọi API, lỗi chữ ký làm mới và lỗi dựng trang.

A. Web ghi JSON ra console và gửi lỗi (mức Warning trở lên) tới Seq qua HTTP bất đồng bộ, thời gian chờ 5 giây, kèm tên service và `traceId`; log không chứa IP thô, cookie, chữ ký hay chuỗi truy vấn `utm_*` (đề xuất)
B. Chỉ JSON ra console, đọc bằng `docker logs`
X. Other (please specify)

[Answer]: A

## Q7. [Công nghệ] Thư viện sinh CV PDF trong API (.NET)

Phải dựng đúng dấu tiếng Việt, bố cục một cột A4, miễn phí (NFR11.1), chạy trong container không root.

A. QuestPDF (giấy phép Community miễn phí cho cá nhân và doanh thu dưới ngưỡng, API dựng bố cục dễ, nhúng phông); phông tiếng Việt do mình đóng gói theo giấy phép mở (đề xuất)
B. PDFsharp và MigraDoc (giấy phép MIT, ít ràng buộc giấy phép, bố cục viết tay nhiều hơn)
C. Dựng HTML rồi in PDF bằng trình duyệt không giao diện (nặng, thêm một thành phần lớn vào image api)
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifacts?

Câu trả lời của bạn:

- CV PDF giữ trong bộ nhớ api theo ngôn ngữ và dấu nhận dạng nội dung; p95 ≤ 500 ms khi đã có, ≤ 3 giây khi sinh mới; một lần sinh đồng thời cho mỗi ngôn ngữ
- Tải CV giới hạn 10 yêu cầu mỗi phút mỗi IP, chính sách riêng
- Web gọi API chờ 2 giây và thử lại một lần; API gọi làm mới cache chờ 2 giây, tối đa 3 lần
- Header bảo mật chặt: CSP có băm SHA-256 cho đoạn sáng/tối và địa chỉ Umami, frame-ancestors 'none', HSTS một năm không preload, Permissions-Policy
- Lighthouse hồ sơ điện thoại, ba lần lấy trung vị, năm trang, bốn hạng mục ≥ 95
- Log web: JSON ra console và lỗi mức Warning trở lên gửi tới Seq
- Thư viện PDF: QuestPDF Community, phông tiếng Việt đóng gói theo giấy phép mở

[Answer]: Looks correct
