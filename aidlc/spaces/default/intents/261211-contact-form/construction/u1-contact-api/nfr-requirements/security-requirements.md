# Security Requirements – u1-contact-api

Đầu vào: `requirements.md` (NFR1, NFR2, NFR9, NFR10), `rules.md` và `contract-summary.md`. CSP của web (NFR3) thuộc `u3-contact-page`.

| ID | Yêu cầu | Cách kiểm |
|---|---|---|
| NFR1.1 | Log, audit và Seq không bao giờ chứa tên, email, nội dung tin hay IP, kể cả khi lỗi phân tích body (BR7.1) | Test log cho mọi nhánh phản hồi và tác vụ xóa |
| NFR1.2 | Khóa mới (khóa bí mật Turnstile, cấu hình nguồn IP) chỉ cấp qua biến môi trường; không commit secret; thiếu khóa khi cờ bật thì API không khởi động (BR5.2) | Quét secret của `verify.ps1`; test khởi động |
| NFR1.3 | `ip_hash` dùng SHA-256 kèm salt riêng cho từng tin; không có IP thô trong bản ghi hay log (BR6.1) | Test bản ghi, hai tin cùng IP khác hash |
| NFR2.1 | Ba lớp chống lạm dụng cùng hoạt động ở máy chủ: Turnstile phía máy chủ, giới hạn 3 yêu cầu mỗi giờ mỗi IP, honeypot (BR2.2, BR3.1, BR5.1) | Test từng lớp và test thứ tự FR2.4a |
| NFR2.2 | Không có tin nào được lưu khi một lớp từ chối (BR3.1, BR4.1, BR5.1, BR5.2) | Test không có bản ghi sau mỗi nhánh từ chối |
| NFR2.3 | Header IP chỉ được tin khi kết nối đến từ proxy tin cậy; cấu hình IP giả lập hay hạn mức khác 3 bị từ chối ở production (BR2.1, BR2.3) | Test khởi động ở cấu hình production |
| NFR2.4 | Xác minh Turnstile đóng khi lỗi: dịch vụ không khả dụng thì 503, không bỏ qua xác minh (BR5.2) | Test với Cloudflare giả lỗi và quá hạn |
| NFR9.1 | Dữ liệu người gửi không được giữ quá 6 tháng lịch cộng 1 ngày: tác vụ xóa hằng ngày (BR9.1, BR9.2) | Test tác vụ xóa với đồng hồ giả |

Ghi chú: vế "chỉ có cookie của Turnstile sau khi tải `/contact`" của NFR9 do Unit `u3-contact-page` kiểm; Unit này chỉ chịu trách nhiệm vế giữ dữ liệu không quá hạn (NFR9.1).

Mối đe dọa chính: giả mạo header IP để né hạn mức (NFR2.3), lạm dụng bằng bot (NFR2.1), lộ dữ liệu cá nhân qua log (NFR1.1), giữ dữ liệu quá lâu (NFR9.1).

## Sources

- `requirements.md` NFR1, NFR2, NFR9; `rules.md`.

## Assumptions & Open Questions

### Assumptions

None.

### Open questions

None.
