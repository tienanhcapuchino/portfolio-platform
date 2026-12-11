# Intent Capture – Câu hỏi làm rõ (U8 liên hệ)

## Sources

- [desc] Initial description: "bắt đầu U8 contact"
- [scope] Workflow-selected scope: `feature`.

Ngữ cảnh đã có trong tài liệu dự án (kế hoạch bolt, yêu cầu FR4/FR10, user story US1.11–US1.13) chỉ được đưa vào các artifact khi bạn xác nhận ở các câu hỏi dưới đây.

## Q1. [Chủ sản phẩm] Vấn đề cần giải quyết

Công việc này là Unit U8 `u8-contact` của lộ trình: form liên hệ chống lạm dụng và hộp thư (inbox) trong trang admin. Vấn đề chính nào U8 giải quyết?

- A. Nhà tuyển dụng, khách hàng có cách liên hệ chủ site ngay trên site mà không lộ email cá nhân, và chủ site nhận được tin trong admin
- B. Chặn spam và bot ở kênh liên hệ (Turnstile, giới hạn tần suất, hash IP) để kênh liên hệ dùng được
- C. Cả A và B: có kênh liên hệ trên site và kênh đó phải chống lạm dụng ngay từ đầu
- D. Not yet defined
- X. Other (please specify)

[Answer]: C

## Q2. [Chủ sản phẩm] Người gửi tin và nhu cầu của họ

Ai sẽ dùng form này nhiều nhất?

- A. Nhà tuyển dụng, HR muốn mời phỏng vấn
- B. Nhà tuyển dụng, HR và khách hàng tiềm năng cần thuê làm dự án
- C. Đồng nghiệp, người đọc blog muốn trao đổi kỹ thuật, kèm các nhóm ở A và B
- D. Not yet defined
- X. Other (please specify)

[Answer]: C

## Q3. [Chủ sản phẩm] Thế nào là thành công

Chọn các chỉ số đo được cho lần ra mắt đầu của U8 (chọn tất cả phù hợp, ví dụ `A, C`).

- A. Tin hợp lệ gửi từ trang công khai đến được inbox admin, không mất tin nào khi lỗi tạm thời (người gửi vẫn giữ nội dung đã nhập)
- B. Spam và bot bị chặn mà người gửi thật không bị chặn nhầm trong lần kiểm tay trước khi ra mắt
- C. Chủ site mở inbox, đọc, đánh dấu đã đọc và xóa được một tin trong thao tác kiểm tay
- D. Not yet defined
- X. Other (please specify)

[Answer]: A, B, C

## Q4. [Chủ sản phẩm] Điều gì khiến làm U8 vào lúc này

- A. Là bolt kế tiếp theo kế hoạch (sau khi đăng nhập và khung admin của U4 đã chạy), và chủ site muốn có kênh liên hệ sớm
- B. Cần kênh liên hệ để dùng khi gửi site cho nhà tuyển dụng
- C. Không có lý do khẩn: chỉ là thứ tự trong kế hoạch
- D. Not yet defined
- X. Other (please specify)

[Answer]: C

## Q5. [Chủ sản phẩm] Ai quyết định và nhận thông tin

Ai quyết định phạm vi và độ ưu tiên của U8, và chủ site muốn biết có tin mới bằng cách nào ở lần ra mắt đầu?

- A. Chủ dự án (một người) quyết định tất cả; biết tin mới bằng cách mở inbox trong admin, không có email báo
- B. Chủ dự án quyết định tất cả; muốn có email báo tin mới ngay trong U8
- C. Chủ dự án quyết định; email báo tin mới làm sau ra mắt (là mục Should trong phạm vi hiện có)
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q6. [Chủ sản phẩm] Lần đầu này KHÔNG làm gì

Chọn những thứ lần ra mắt đầu của U8 không làm (chọn tất cả phù hợp, ví dụ `A, B`).

- A. Trả lời tin từ trong admin (chủ site trả lời bằng email riêng bên ngoài)
- B. Đính kèm file trong form
- C. Email báo tin mới, phân luồng thư, gắn nhãn hay tìm kiếm trong inbox
- D. None: chưa muốn loại gì thêm ngoài các mục đã nêu ở phạm vi chương trình
- X. Other (please specify)

[Answer]: A, B, C

## Q7. [Bảo mật và vận hành] Xác minh bot và giới hạn tần suất

Với form liên hệ ở trang công khai, nên làm thế nào?

- A. Dùng lại khóa Cloudflare Turnstile đang có ở trang đăng nhập admin
- B. Tạo widget Turnstile riêng cho trang công khai
- C. Chưa chọn: để Domain Design hoặc NFR quyết, nhưng giới hạn tần suất ở API vẫn là lớp thứ hai độc lập với Cloudflare
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q8. [Bảo mật và vận hành] Dữ liệu lưu và thời gian giữ

Xác nhận quy tắc dữ liệu cho tin nhắn liên hệ.

- A. Chỉ lưu tên, email, nội dung và hash IP (không lưu IP thô); tự xóa sau 6 tháng kể từ ngày nhận; chủ site xóa tay được bất kỳ lúc nào
- B. Như A nhưng thời gian giữ khác (ghi ở Other)
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
