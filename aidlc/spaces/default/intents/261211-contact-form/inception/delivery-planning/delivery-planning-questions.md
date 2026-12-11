# Delivery Planning – Câu hỏi (U8 liên hệ)

Căn cứ: ba Unit u1-contact-api, u2-admin-inbox, u3-contact-page (u2 và u3 cùng phụ thuộc u1), quyết định đã có "một nhánh, một Pull Request cho cả intent" và Construction tuần tự theo từng Unit (`team.md`). **Bolt** là một lượt xây một phần của công việc, kết thúc bằng thứ chạy được và kiểm chứng được.

## Q1. [Hỏi người dùng] Thứ tự xây hai Unit sau u1

u1 xây đầu tiên (cả hai Unit còn lại cần API). Sau đó:

- A. u2 (admin inbox) trước, rồi u3 (trang liên hệ): xong luồng nhận và đọc tin trước, trang công khai ra sau cùng
- B. u3 (trang liên hệ) trước, rồi u2: người xem gửi được tin sớm, admin đọc sau
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q2. [Hỏi người dùng] Ranh giới Bolt

- A. Mỗi Unit là một Bolt (ba Bolt), mỗi Bolt có checkpoint riêng trên cùng một nhánh
- B. Gộp u2 và u3 thành một Bolt (hai Bolt)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Hỏi người dùng] Việc bên ngoài có thể làm chậm

Cần khóa Turnstile thật (site key, secret key) và route Cloudflare Tunnel cho `/api/public/contact` ở lần deploy; khóa test của Cloudflare dùng cho dev và E2E.

- A. Chấp nhận: khóa thật do chủ dự án lấy trong Cloudflare dashboard ở giai đoạn Operation; Construction chỉ dùng khóa test
- B. Cần chuẩn bị khóa thật trước khi xong u1
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q4. [Hỏi người dùng] Rủi ro cần xử lý sớm

- A. Thứ tự rate limit và giới hạn body (FR2.4a) trong u1: viết test cho thứ tự này ngay trong u1
- B. Trang liên hệ trên Next.js với Turnstile và CSP: kiểm tra ngay trong u3
- C. Không có gì đặc biệt, theo thứ tự thường
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
