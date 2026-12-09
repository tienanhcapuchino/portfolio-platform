# Approval & Handoff – Câu hỏi: trang admin (đăng nhập và khung quản trị)

Bối cảnh: stage này chốt phase Ideation. Market research và feasibility không chạy cho piece of work này (feasibility bị bỏ qua theo kế hoạch; team formation bị bỏ qua vì dự án một người). Bốn góp ý của người xem lại ở Rough Mockups (R-01 đến R-04) chưa được sửa trong wireframes; Q2 dưới đây chốt cách xử lý chúng.

## Q1. [Sản phẩm] Chủ dự án có đồng ý với intent và phạm vi đã duyệt không?

Phạm vi bản đầu: đăng nhập bằng mật khẩu, TOTP 2FA và 10 mã khôi phục, khóa đăng nhập sai (5 lần, 60 phút), phiên và đăng xuất, khung admin có điều hướng trống. Ngoài phạm vi: quản lý nội dung, media, form liên hệ và Turnstile, blog, thống kê.

- A. Đồng ý, chuyển sang Inception
- B. Cần chỉnh phạm vi trước (ghi rõ ở mục Other)
- X. Other (please specify)

[Answer]: A. Đồng ý, chuyển sang Inception

## Q2. [Sản phẩm] Các rủi ro từ Rough Mockups được xử lý thế nào?

Bốn góp ý còn mở: (R-01, Major) chưa nói TOTP có hiệu lực từ lúc nào, nên nếu bỏ dở ở bước 3 thì có TOTP mà chưa thấy mã khôi phục; (R-02) chưa có trạng thái còn 0 mã khôi phục, khi đó mất thiết bị TOTP là bị khóa vĩnh viễn vì bản đầu không có tạo bộ mã mới; (R-03) đếm 5 lần sai chung hay riêng từng bước và thời gian sống của phiên chưa chốt; (R-04) thông báo lỗi do API trả về được bản địa hóa ở đâu và ngôn ngữ có được nhớ không.

- A. Thừa nhận cả bốn; chốt chúng ở Requirements Analysis và User Stories (ví dụ: TOTP chỉ có hiệu lực sau khi tick "đã lưu mã"; trạng thái hết mã; cách đếm lần sai; phiên; bản địa hóa) và vẽ lại ở Refined Mockups
- B. Sửa wireframes ngay bây giờ trước khi sang Inception (ghi rõ ở mục Other)
- X. Other (please specify)

[Answer]: A. Thừa nhận cả bốn; chốt ở Requirements Analysis và User Stories, vẽ lại ở Refined Mockups

## Q3. [Dự án] Nguồn lực và cam kết thời gian thế nào?

- A. Một người làm, không có ngày cứng; làm trước U8 (form liên hệ), tiến độ theo thời gian rảnh của chủ dự án
- B. Có cam kết khác (ghi rõ ở mục Other)
- X. Other (please specify)

[Answer]: A. Một người làm, không có ngày cứng; làm trước U8 (form liên hệ), tiến độ theo thời gian rảnh của chủ dự án

## Q4. [Thiết kế] Các wireframe có phản ánh đúng tầm nhìn chung không?

Wireframes gồm 6 màn: đăng nhập bước 1, bước 2 (TOTP hoặc mã khôi phục), trạng thái bị khóa, phiên hết hạn, thiết lập TOTP lần đầu, khung admin và trang đầu.

- A. Có, đủ để sang Inception; chi tiết hoàn thiện ở Refined Mockups
- B. Chưa, cần chỉnh wireframe trước (ghi rõ ở mục Other)
- X. Other (please specify)

[Answer]: A. Có, đủ để sang Inception; chi tiết hoàn thiện ở Refined Mockups

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
