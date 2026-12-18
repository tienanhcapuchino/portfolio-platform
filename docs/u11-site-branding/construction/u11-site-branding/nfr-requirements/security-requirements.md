# Security Requirements – u11-site-branding

Đầu vào: `functional-design/rules.md`, `requirements.md` (NFR23), `contract-summary.md` (C11, C12), `nfr-requirements-questions.md` ([Q4]) và `project.md` (các điều NEVER về bí mật và log).

| ID | Yêu cầu | Mục tiêu | Cách kiểm tra | Nguồn |
|---|---|---|---|---|
| NFR23.2 | Endpoint ghi và đọc dạng thô dưới `/api/admin/branding` chỉ cho quản trị viên đã đăng nhập (chính sách RequireAdmin) và qua bộ lọc yêu cầu admin hiện có (header và Origin) | Thiếu quyền trả 401; thiếu header hoặc Origin sai trả 403 | Test bảo mật ở mức API | NFR23, BR21.2 |
| NFR23.3 | Endpoint công khai `GET /api/public/branding` chỉ trả giá trị hiển thị: đường dẫn ảnh Media công khai, mã theme, kiểu hiển thị, tên site, chuỗi bản quyền, favicon | Không có số phiên bản, thời điểm sửa, mã ảnh dạng trường riêng, thông tin người dùng hay cờ nội bộ | Test hợp đồng so khớp phản hồi với lược đồ; test không có trường lạ | NFR23, BR21.2 |
| NFR23.4 | Chuỗi tên site và bản quyền là văn bản thuần: lưu nguyên văn, thoát ký tự khi hiển thị ở Public site và Admin; không bao giờ chèn như HTML | Mẫu tấn công (`<script>`, `<img onerror>`, `javascript:`) hiển thị nguyên chữ và không thực thi ở cả hai site | Test giao diện và E2E với chuỗi tấn công | NFR23, BR25.4 |
| NFR23.5 | Ảnh logo và favicon chỉ lấy từ Media bằng mã ảnh; cài đặt không nhận địa chỉ ảnh bên ngoài và không nhận SVG | Không gọi ra bên thứ ba; không có đường thực thi script qua ảnh | Test API từ chối địa chỉ lạ và mã không tồn tại | NFR23, BR22.6 |
| NFR23.6 | Không nới lỏng chính sách bảo mật nội dung (CSP) hiện có; ảnh logo và favicon cùng nguồn gốc với trang | Không thêm nguồn ảnh ngoài vào `img-src`; kiểm tra CSP của hai site không đổi | Test tiêu đề CSP của web và admin | NFR23 |
| NFR23.7 | Theme chỉ là mã trong danh sách năm giá trị; không nhận CSS, màu hay phông chữ tùy ý | Mã lạ bị từ chối 422 `invalid_theme`; giao diện chỉ áp biến màu của token | Test API và test giao diện | NFR23, BR24.1, BR24.4 |
| NFR23.8 | Endpoint công khai dùng chính sách giới hạn tần suất `public-read` hiện có (phạm vi Shared, chỉ áp cho lượt đi qua proxy tin cậy là cloudflared, 120 yêu cầu mỗi phút mỗi địa chỉ client); không thêm chính sách riêng. Hạn mức vì vậy chỉ áp cho lượt qua Tunnel (trang đăng nhập Admin); lời gọi dựng trang của Public site đi thẳng nội bộ và được bảo vệ bằng bộ nhớ đệm và thời hạn chờ, không bằng hạn mức | Vượt hạn mức qua Tunnel trả 429 kèm `Retry-After`; mọi lượt xem không chung một bộ đếm | Test hạn mức với proxy tin cậy giả; kiểm tra cấu hình proxy tin cậy hiện có | [Q4], NFR23 |
| NFR23.9 | Chống ghi đè và ghi lặp: lưu cần `If-Match`; một yêu cầu cho cả bản | Bản cũ bị từ chối 409; bấm đúp không tạo hai lần lưu | Test API và test giao diện | BR21.1, BR26.5 |
| NFR23.10 | Không có bí mật trong cài đặt; không ghi mật khẩu, mã TOTP, mã khôi phục, mã phiên hay cookie vào log, audit hay Seq; nội dung chuỗi bản quyền không ghi vào log | Quét log của test E2E không thấy các giá trị này | Test cấu hình Serilog và quét log | project.md, NFR6.3 |
| NFR23.11 | Lỗi trả ra ngoài dùng định dạng lỗi chuẩn (`application/problem+json`), không lộ chi tiết nội bộ | Test các mã lỗi của hợp đồng C12 | Test API | contract-summary.md |
| NFR23.12 | Trang đăng nhập Admin đọc endpoint công khai bằng `fetch` với `credentials: 'omit'`, nên không gửi cookie phiên hay thông tin nhạy cảm và không làm lộ trạng thái đăng nhập | Yêu cầu không có header `Cookie`; phản hồi giống nhau cho mọi người xem | Test giao diện khẳng định lời gọi dùng `credentials: 'omit'` và không có header `Cookie` | NFR23 |

## Mối đe dọa chính

| Mối đe dọa | Biện pháp |
|---|---|
| Script chèn qua tên site hoặc bản quyền (XSS lưu trữ) | NFR23.4: văn bản thuần, thoát khi hiển thị, BR25.4 |
| Ảnh ngoài hoặc SVG chứa script dùng làm logo, favicon | NFR23.5, NFR23.6 |
| Chủ site bị lừa ghi bằng phiên từ trang khác (CSRF) | NFR23.2: bộ lọc header và Origin hiện có |
| Làm quá tải API qua endpoint công khai mà trang nào cũng gọi | Đường qua Tunnel: hạn mức NFR23.8; đường nội bộ của Public site: bộ nhớ đệm 5 phút và thời hạn chờ 1 giây (NFR22.1, NFR2.8) |
| Mất dữ liệu do ghi đè bản cũ | NFR23.9: khóa phiên bản |
| Lộ thông tin nội bộ qua phản hồi công khai | NFR23.3 |

## Sources

- `inception/requirements-analysis/requirements.md` (NFR23)
- `functional-design/rules.md` (BR21.1, BR21.2, BR22.6, BR24.1, BR24.4, BR25.4, BR26.5)
- `nfr-requirements-questions.md` ([Q4]); `aidlc/spaces/default/memory/project.md` (các điều NEVER)

## Assumptions & Open Questions

- Phiên bản hiện có của chính sách `public-read` đọc địa chỉ client đúng qua proxy tin cậy của Tunnel (đã dùng cho các endpoint công khai khác); kiểm lại ở Code Generation bằng test hạn mức. [assumption]
