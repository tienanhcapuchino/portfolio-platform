# NFR Requirements – Câu hỏi (U11 `u11-site-branding`)

Đầu vào: `functional-design/functional-spec.md`, `rules.md` (BR21 đến BR27), `requirements.md` (NFR2, NFR5, NFR8, NFR12, NFR21 đến NFR25), `contract-summary.md` (C8b, C11, C12) và các NFR đã chốt ở U6 (`NFR2.2`: trang công khai tự hết hạn cache tối đa 5 phút làm lưới an toàn khi mất tín hiệu làm mới). Các câu dưới chốt các con số còn bỏ ngỏ ở Contract Design cho endpoint đọc công khai `GET /api/public/branding`. Phần còn lại kế thừa từ U6 nên không hỏi lại: coverage ≥ 80%, `verify.ps1` xanh, Lighthouse và axe, giới hạn thân yêu cầu, ghi log không chứa bí mật, migration tương thích ngược. API đã có chính sách giới hạn tần suất `public-read` đọc địa chỉ client qua proxy tin cậy (Cloudflare Tunnel), nên endpoint mới dùng lại chính sách đó và không cần cơ chế địa chỉ client mới.

## Q1. [Hiệu năng] Public site chờ API cài đặt tối đa bao lâu trước khi dùng mặc định? (NFR22)

Trang chủ và mọi trang đều đọc cài đặt ở layout gốc, nên thời hạn này cộng thẳng vào thời gian dựng trang khi API chậm.

- A. 1 giây (trang không bao giờ chậm quá 1 giây vì cài đặt; chậm hơn thì hiện mặc định tạm thời và không lưu cache kết quả đó)
- B. 2 giây
- C. 500 ms
- X. Other (please specify)

[Answer]: A

## Q2. [Hiệu năng] Trang đăng nhập Admin chờ endpoint công khai tối đa bao lâu? (NFR22, FR27.2)

Đăng nhập không được bị chặn hay chậm hơn; trang hiện ngay bằng giao diện mặc định và chỉ đổi sang giá trị cấu hình khi có phản hồi.

- A. 1,5 giây, và trang không chờ: hiện mặc định ngay rồi áp giá trị khi về (có thể nháy một lần, đã chấp nhận ở mockups S6)
- B. 1,5 giây, và trang chờ kết quả rồi mới hiện (không nháy nhưng chậm tới 1,5 giây khi API lỗi)
- X. Other (please specify)

[Answer]: A
## Q3. [Hiệu năng] Bộ nhớ đệm của endpoint công khai và của Public site? (NFR2, NFR23)

Mất tín hiệu làm mới thì giá trị cũ còn hiện tới khi hết hạn. Yêu cầu: giá trị mới hiện ≤ 10 giây khi tín hiệu tới nơi (đã có), và lưới an toàn khi mất tín hiệu.

- A. Public site hết hạn cache cài đặt sau tối đa 5 phút (như U6); phản hồi API có `Cache-Control: public, max-age=60`, để Cloudflare và trình duyệt giữ tối đa 1 phút (bên trong 10 giây vẫn đạt vì Public site gọi API trực tiếp, không qua Cloudflare)
- B. Như A nhưng phản hồi API là `no-store` (không cache ở Cloudflare và trình duyệt, mỗi lần tải trang đăng nhập Admin đều chạm API)
- C. Như A nhưng `max-age=300` (ít tải hơn, lưới an toàn dài hơn, trang đăng nhập Admin có thể thấy giá trị cũ tới 5 phút)
- X. Other (please specify)

[Answer]: A
## Q4. [Hiệu năng] Hạn mức tần suất của endpoint công khai? (NFR23)

Dùng chính sách `public-read` hiện có (tính theo địa chỉ client và endpoint). Mỗi lần xem trang đăng nhập Admin hoặc dựng một trang Public site chưa cache đều gọi endpoint này.

- A. Dùng nguyên cấu hình hiện có của `public-read`, không thêm chính sách riêng (đơn giản nhất; nếu giá trị hiện có quá thấp cho trang đăng nhập thì chỉnh ở cấu hình)
- B. Thêm chính sách riêng `public-branding`, cho phép 120 yêu cầu mỗi phút mỗi địa chỉ (rộng hơn vì trang đăng nhập tải lại nhiều)
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Public site chờ API cài đặt tối đa 1 giây; quá hạn thì dùng mặc định tạm thời và không lưu cache kết quả đó.
- Q2: Trang đăng nhập Admin hiện mặc định ngay và áp giá trị cấu hình khi phản hồi về trong 1,5 giây; không chờ.
- Q3: Public site hết hạn cache cài đặt tối đa 5 phút; phản hồi API có Cache-Control public, max-age=60.
- Q4: Dùng nguyên chính sách public-read hiện có, không thêm chính sách riêng.

- Looks correct
- Request changes

[Answer]: Looks correct
