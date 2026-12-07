# Approval & Handoff – Câu hỏi: làm lại giao diện public site kiểu Magic UI

Bối cảnh: stage này chốt phase Ideation. Hai góp ý lớn còn mở từ Rough Mockups (R-01 dock thay header, R-02 nút Liên hệ) được đưa vào đây để chốt trước khi sang Inception. Từ code: nút Liên hệ ở Hero chỉ hiện khi `FEATURE_CONTACT` bật và trỏ tới `/contact`, nhưng route `/contact` chưa tồn tại trong `apps/web`.

## Q1. [Sản phẩm] Chủ site có đồng ý với intent và phạm vi đã duyệt không?

- A. Đồng ý, chuyển sang Inception
- B. Cần chỉnh phạm vi trước (ghi rõ ở mục Other)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q2. [Sản phẩm] Các rủi ro chính đã được thừa nhận chưa?

Rủi ro đã biết: hiệu ứng có thể làm Lighthouse giảm và vướng CSP; dock thay header có thể làm mất chỗ cho tên site và các mục Liên hệ/Blog; 5 góp ý của reviewer ở Rough Mockups chưa được sửa trong wireframes.

- A. Đã thừa nhận; giảm thiểu bằng cách đo Lighthouse trên trang chủ EN/VI sau khi thêm hiệu ứng và chốt dock/liên hệ ở Refined Mockups
- B. Chưa; cần thêm biện pháp giảm thiểu (ghi rõ ở mục Other)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q3. [Sản phẩm] Nguồn lực và cam kết thời gian thế nào?

- A. Một người làm, không có ngày cứng, tiến độ theo thời gian rảnh của chủ site
- B. Có cam kết khác (ghi rõ ở mục Other)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q4. [Thiết kế] Khi dock thay header, tên/thương hiệu site đặt ở đâu trên các trang trong? (làm rõ R-01)

- A. Tên site là mục đầu bên trái trong dock, bấm vào về trang chủ
- B. Một thanh nhỏ trên cùng chỉ có tên site, không phải header đầy đủ
- C. Không hiển thị tên site ngoài trang chủ; dock có nút Trang chủ
- D. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q5. [Thiết kế] Nút Liên hệ hoạt động thế nào? (làm rõ R-02)

- A. Chỉ hiện khi `FEATURE_CONTACT` bật và trỏ tới `/contact` như hiện nay; khi tắt thì ẩn; bản này không tạo trang `/contact` mới
- B. Luôn hiện và mở email của chủ site (liên kết `mailto:`), không cần trang riêng
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Q6. [Sản phẩm] Các mockup (wireframe) có phản ánh đúng tầm nhìn chung không?

- A. Có, đủ để sang Inception; chi tiết hoàn thiện ở Refined Mockups
- B. Chưa, cần chỉnh wireframe trước (ghi rõ ở mục Other)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
