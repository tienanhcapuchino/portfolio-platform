# Refined Mockups – Câu hỏi (U11 `u11-site-branding`)

Đầu vào: `requirements.md` (FR21–FR27, NFR21–NFR25) và 8 câu đã trả lời ở Requirements Analysis. Các câu dưới chỉ hỏi phần thiết kế chưa được chốt. Bốn bảng màu mới do AI đề xuất (FR24.3); độ tương phản đã được đo trên chính các màu này: mọi cặp chữ/nền, chữ/thẻ, nút chính, chữ liên kết và chữ phụ đều ≥ 4,5 đến 1 ở cả chế độ sáng và tối (thấp nhất 4,92 đến 1).

| Theme | Nền sáng | Chữ sáng | Nút chính sáng | Nền tối | Nút chính tối |
|---|---|---|---|---|---|
| Claude (hiện tại, mặc định) | #faf9f5 | #141413 | #b3573a | #181715 | #cc785c |
| Ocean (xanh dương) | #f6f9fc | #0f1c2e | #1d5fb8 | #0f1722 | #5b9ae6 |
| Forest (xanh lá) | #f6f8f3 | #14201a | #2d6a3e | #121a15 | #6bbf84 |
| Violet (tím) | #f9f7fc | #1e1530 | #6b3fb0 | #16111f | #a98be0 |
| Slate (xám trung tính) | #f7f7f8 | #16181d | #2f3640 | #121316 | #c9ced6 |

## Q1. [Thiết kế] Chủ site chọn theme bằng cách nào?

- A. Một hàng thẻ (card) cho mỗi theme: có ô màu mẫu, tên theme và dấu "đang chọn" bằng chữ; chọn bằng một lần bấm (nhóm nút radio có nhãn)
- B. Danh sách thả xuống (dropdown) chỉ có tên theme
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Một hàng thẻ (card) cho mỗi theme: có ô màu mẫu, tên theme và dấu "đang chọn" bằng chữ; chọn bằng một lần bấm (nhóm nút radio có nhãn)
## Q2. [Thiết kế] Khung xem trước (FR26.3) trông thế nào?

Xem trước phải phản ánh cả giá trị chưa lưu (logo, theme, bản quyền đang chọn).

- A. Hai khung thu nhỏ dựng ngay trong màn hình Cài đặt: một khung giả lập header và footer của Public site, một khung giả lập thanh bên và trang đăng nhập của Admin; có công tắc xem ở chế độ sáng hoặc tối
- B. Mở trang thật trong tab mới với giá trị đang chọn (cần cơ chế xem trước ở phía API và Public site, nhiều việc hơn)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Hai khung thu nhỏ dựng ngay trong màn hình Cài đặt: một khung giả lập header và footer của Public site, một khung giả lập thanh bên và trang đăng nhập của Admin; có công tắc xem ở chế độ sáng hoặc tối
## Q3. [Thiết kế] Bốn bảng màu mới ở bảng trên có dùng không?

- A. Dùng đúng như đề xuất (Ocean, Forest, Violet, Slate); chỉnh nhỏ ở bước Code Generation nếu nhìn thực tế chưa ưng
- B. Đổi một hoặc vài theme (ghi rõ theme nào và màu mong muốn ở ô Other)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Dùng đúng như đề xuất (Ocean, Forest, Violet, Slate); chỉnh nhỏ ở bước Code Generation nếu nhìn thực tế chưa ưng
## Q4. [Chủ sản phẩm] Nút Lưu hoạt động thế nào? (làm rõ nhận xét R-09 của bước đánh giá)

Có bốn nhóm: Logo, Favicon, Theme, Bản quyền; mỗi nhóm có nút khôi phục riêng.

- A. Một nút Lưu duy nhất cho cả màn hình, lưu cả bản một lần; nếu một nhóm không hợp lệ thì không lưu gì cả, báo lỗi ngay tại nhóm đó và giữ nguyên mọi giá trị đang chọn
- B. Mỗi nhóm có nút Lưu riêng, nhóm nào hợp lệ thì lưu nhóm đó
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Một nút Lưu duy nhất cho cả màn hình, lưu cả bản một lần; nếu một nhóm không hợp lệ thì không lưu gì cả, báo lỗi ngay tại nhóm đó và giữ nguyên mọi giá trị đang chọn

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
