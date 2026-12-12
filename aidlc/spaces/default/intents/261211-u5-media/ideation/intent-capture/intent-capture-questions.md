# Câu hỏi Intent Capture – U5 Media

## Sources

- [desc] Initial description: "làm tiếp cho u5 media: tách Unit u5-media thành công việc riêng, theo docs/inception và docs/ hiện có"
- [scope] Workflow-selected scope: `feature`.

## Q1. [Chủ sản phẩm] Phạm vi U5 có còn đúng như tài liệu đã duyệt không?

`docs/inception/units-generation/unit-of-work.md` mô tả U5 như sau: tải ảnh JPEG, PNG, WebP, GIF tối đa 5 MB; nén và chuyển sang WebP; lưu vào RustFS; đường dẫn công khai ổn định; mô tả ảnh (alt) hai ngôn ngữ; theo dõi ảnh đang dùng và chặn xóa; màn hình Media trong admin và thành phần tải ảnh lên.

A. Giữ nguyên
B. Giữ nguyên nhưng có thay đổi (nói rõ thay đổi nào)
C. Not yet defined (chưa chốt, cần bàn lại)
X. Other (please specify)

[Answer]: A

## Q2. [Chủ sản phẩm] Vì sao làm U5 lúc này, và nó giải quyết việc gì cho bạn? (select all that apply)

A. Để đi tiếp theo kế hoạch: U6 (quản lý nội dung trong admin) cần có Media trước
B. Cần đưa ảnh thật của dự án lên site đang chạy
C. Muốn site thể hiện được phần lưu trữ ảnh tự vận hành như một case study
D. Not yet defined
X. Other (please specify)

[Answer]: A, B, C

## Q3. [Chủ sản phẩm] Ai liên quan và ai quyết định phạm vi?

A. Chỉ mình bạn quyết định và dùng phần admin; người xem site (nhà tuyển dụng) là người thấy ảnh; không cần báo cáo định kỳ
B. Có người khác góp ý hoặc cần được báo cáo (nói rõ là ai)
C. Not identified
X. Other (please specify)

[Answer]: A

## Q4. [Chủ sản phẩm] Khi nào coi U5 là thành công?

Kế hoạch đã duyệt yêu cầu: tải được một ảnh, đường dẫn công khai hoạt động, xóa ảnh đang dùng thì bị chặn, độ phủ test từ 80% và `scripts/verify.ps1` xanh.

A. Đạt đúng các điểm trên khi chạy trên máy của bạn là đủ
B. Đạt các điểm trên, và đã deploy lên production, tải được ảnh thật ở đó
C. Not yet defined
X. Other (please specify)

[Answer]: B

## Q5. [Chủ sản phẩm] Bản đầu của U5 bỏ ra ngoài những gì?

Theo tài liệu, việc gắn ảnh vào bài viết và dự án thuộc U6 và U7, còn sao lưu ảnh lên R2 (ngoài VPS) là việc hạ tầng, không thuộc U5.

A. Bỏ cả hai, đúng như tài liệu
B. Chỉ bỏ phần gắn ảnh vào nội dung; làm luôn sao lưu ảnh lên R2 trong việc này
C. None (không bỏ phần nào trong hai phần trên)
X. Other (please specify)

[Answer]: X. chỉ bỏ việc sao lưu vào R2, còn vẫn có gắn ảnh vào bài, dự án

## Q6. [Chủ sản phẩm] Gắn ảnh vào bài và dự án ở mức nào?

Admin hiện chưa có màn hình sửa dự án hay bài viết (thuộc U6 và U7), và site chưa có trang blog. Muốn gắn ảnh trong việc này thì phải chọn làm thêm đến đâu.

A. Mức tối thiểu cho dự án: trong admin chọn ảnh bìa cho dự án đã có và site hiển thị ảnh đó; chưa làm trình sửa nội dung; bài viết để U7
B. Cả dự án và bài viết: chọn ảnh bìa cho cả hai trong admin, dù chưa có trang blog để xem bài
C. Làm luôn trình quản lý nội dung (U6) và blog (U7) trong việc này
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Giữ nguyên phạm vi U5 như tài liệu đã duyệt.
- Q2: Làm U5 để mở đường cho U6, để có ảnh thật của dự án trên site đang chạy, và làm case study về lưu trữ ảnh.
- Q3: Chỉ chủ site quyết định và dùng admin; người xem site là người thấy ảnh; không cần báo cáo định kỳ.
- Q4: Thành công khi đạt các mốc đã duyệt, đã deploy lên production và tải được ảnh thật ở đó.
- Q5: Chỉ bỏ việc sao lưu ảnh lên R2; có gắn ảnh vào nội dung.
- Q6: Gắn ảnh ở mức tối thiểu cho dự án: chọn ảnh bìa cho dự án đã có trong admin và site hiển thị ảnh đó; chưa làm trình sửa nội dung; bài viết để U7.

- Looks correct
- Request changes

[Answer]: Looks correct
