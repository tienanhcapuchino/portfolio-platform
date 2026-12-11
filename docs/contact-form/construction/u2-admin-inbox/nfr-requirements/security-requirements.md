# Security Requirements – u2-admin-inbox

Đầu vào: `requirements.md` (NFR1, NFR3, NFR9, NFR10), `rules.md`, `functional-spec.md`, `contract-summary.md` C2.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR1.1 | Log, audit và Seq không bao giờ chứa tên, email, nội dung tin, hash IP, salt hay địa chỉ IP khi phục vụ endpoint inbox, kể cả khi lỗi (BR6.2) | Test log cho mọi endpoint và nhánh lỗi |
| NFR1.2 | Mọi endpoint inbox yêu cầu phiên admin; không có phiên thì 401 và không trả dữ liệu (BR1.1) | Test API cho từng endpoint |
| NFR1.3 | Thao tác ghi yêu cầu bảo vệ chống CSRF của nhóm admin và chịu giới hạn body 4 KB (BR1.2, BR1.3) | Test API: thiếu header, sai Origin, body quá lớn |
| NFR1.4 | Phản hồi không chứa hash IP hay salt (BR6.2) | Test hình dạng phản hồi và kiểm tra hợp đồng |
| NFR1.5 | Tên, email, nội dung luôn hiển thị như chữ thuần; không diễn giải HTML, không tạo liên kết (BR6.1) | Test thành phần và E2E với tin chứa chuỗi giống HTML |
| NFR1.6 | Dữ liệu tin không được lưu vào bộ nhớ bền của trình duyệt (localStorage, sessionStorage, IndexedDB); URL chỉ chứa số trang và mã tin (BR7.2) | Test thành phần |
| NFR1.7 | Dữ liệu tin mẫu cho E2E chỉ tạo được trong môi trường test, dùng dữ liệu giả; không có endpoint hay cờ seed nào trong image production | Kiểm cấu hình Compose và test khởi động |

Mối đe dọa chính: nội dung tin do người lạ gửi gây XSS trong trang admin (NFR1.5), truy cập hay xóa tin khi không có phiên hoặc qua CSRF (NFR1.2, NFR1.3), lộ dữ liệu cá nhân qua log (NFR1.1).

## Sources

- `requirements.md` NFR1, FR4; `rules.md` BR1, BR6, BR7.

## Assumptions & Open Questions

### Assumptions

- NFR1.6 và NFR1.7 là đề xuất của bước này, không phải câu trả lời của chủ dự án.

### Open questions

None.
