# Tuyên bố ý định – U5 Media

## Vấn đề cần giải quyết

- Chủ site cần Unit `u5-media` được làm thành một công việc riêng, dựa trên tài liệu Inception và tài liệu hiện có. [desc]
- U5 cần có để U6 (quản lý nội dung trong admin) đi tiếp được, để site đang chạy có ảnh thật của dự án, và để làm case study về lưu trữ ảnh. [Q2]

## Người hưởng lợi

- Chủ site: tải và quản lý ảnh trong admin. [Q3]
- Người xem site, như nhà tuyển dụng: thấy ảnh trên site. [Q3]

## Thước đo thành công

- Tải được một ảnh và đường dẫn công khai của ảnh hoạt động. [Q4]
- Xóa một ảnh đang được dùng thì bị chặn. [Q4]
- Độ phủ test từ 80% và `scripts/verify.ps1` xanh. [Q4]
- Đã deploy lên production và tải được ảnh thật ở đó. [Q4]

## Vì sao làm lúc này

- Đây là việc đi tiếp của kế hoạch: mở đường cho U6, đồng thời đưa ảnh thật lên site và bổ sung nội dung case study. [Q2]

## Initial Scope Signal

Phạm vi quy trình (workflow-selected): `feature`. [scope]

Ranh giới sản phẩm người dùng đã xác nhận: [Q1] [Q5] [Q6]

- Trong phạm vi: nhận ảnh JPEG, PNG, WebP, GIF tối đa 5 MB; nén và chuyển sang WebP; lưu vào RustFS; đường dẫn công khai ổn định; mô tả ảnh hai ngôn ngữ; theo dõi ảnh đang dùng và chặn xóa; màn hình Media trong admin và thành phần tải ảnh lên. [Q1]
- Trong phạm vi: trong admin, chọn ảnh bìa cho dự án đã có, và site hiển thị ảnh đó. [Q5] [Q6]
- Ngoài phạm vi: sao lưu ảnh lên R2. [Q5]
- Ngoài phạm vi: trình sửa nội dung dự án; ảnh cho bài viết để lại U7. [Q6]

## Assumptions & Open Questions

None.
