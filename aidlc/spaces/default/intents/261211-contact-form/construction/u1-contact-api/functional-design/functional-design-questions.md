# Functional Design – Câu hỏi (u1-contact-api)

Căn cứ: `unit-of-work.md` (U1), `requirements.md` (FR2, FR3, NFR1, NFR7), `stories.md` (US1.2–US1.4, US2.1–US2.4, US4.1), `contract-summary.md` (C1, C3–C7) và codekb. Phần lớn đã được chốt ở Requirements và Contract Design; chỉ hỏi những điểm còn thiếu để thiết kế quy tắc.

## Q1. [Hỏi người dùng] Xác định IP của người gửi

Production đi qua Cloudflare Tunnel; yêu cầu FR2.4 chỉ dùng IP tin cậy, nếu không có thì HTTP 400 `untrusted_client`.

- A. Đọc header `CF-Connecting-IP` do Cloudflare đặt; chỉ tin khi cấu hình bật (ở test dùng một header giả lập); không có header thì 400
- B. Dùng địa chỉ kết nối trực tiếp của yêu cầu (sau tunnel luôn là địa chỉ nội bộ, chỉ dùng được ở test)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Hỏi người dùng] Nơi giữ bộ đếm giới hạn tần suất

API chạy một bản duy nhất trên VPS.

- A. Trong bộ nhớ của tiến trình API (mất khi khởi động lại; đủ cho một bản duy nhất)
- B. Trong PostgreSQL (bền qua khởi động lại, thêm bảng và ghi mỗi yêu cầu)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Hỏi người dùng] Giờ chạy tác vụ xóa hằng ngày

- A. Chạy một lần khi API khởi động rồi lặp mỗi 24 giờ
- B. Chạy lúc 03:00 UTC mỗi ngày (và một lần khi khởi động nếu bỏ lỡ)
- C. Not yet defined
- X. Other (please specify)

[Answer]: X. Chạy cố định lúc 01:00 UTC+7 (18:00 UTC) mỗi ngày, không chạy khi khởi động

## Q4. [Hỏi người dùng] Quy tắc email dùng chung cho trình duyệt và API

- A. Một quy tắc đơn giản, mô tả bằng chữ trong spec (đúng một `@`, hai phần không rỗng, tên miền có dấu chấm, không khoảng trắng, ≤ 254 ký tự) và hai bên cài đặt riêng, cùng bộ ca test trong spec
- B. Dùng bộ kiểm tra email có sẵn của .NET ở API và quy tắc riêng ở trình duyệt
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
