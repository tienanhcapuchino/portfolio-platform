# Risk and Sequencing Rationale – U8 Liên hệ

Đầu vào: `bolt-plan.md` (cùng thư mục), `unit-of-work-dependency.md`, `requirements.md` và [Q1], [Q4] trong `delivery-planning-questions.md`. **Bolt** là một lượt xây một Unit of Work, kết thúc bằng thứ chạy được; **walking skeleton** là lát cắt mỏng đầu tiên chạy xuyên suốt các điểm tích hợp.

## Thứ tự và lý do

1. **u1-contact-api trước (bắt buộc và đúng lập luận rủi ro đầu tiên).** Cả u2 và u3 phụ thuộc API và bảng `ContactMessage`; ngoài ra u1 chứa phần rủi ro kỹ thuật cao nhất: thứ tự giới hạn tần suất và body (FR2.4a), Turnstile phía máy chủ, quyền riêng tư (không lưu IP thô). Theo [Q4] = A, test thứ tự này đặt ngay trong u1 để lỗi lộ sớm. Làm u1 đầu tiên cũng khớp lập luận walking skeleton: lát cắt từ HTTP đến cơ sở dữ liệu.
2. **u3-contact-page tiếp theo ([Q1] = B, lập luận theo giá trị).** Trang công khai là thứ người xem thấy; xong sớm thì luồng gửi tin dùng được từ đầu đến cuối và kiểm chứng được cả Turnstile, CSP và đường cùng nguồn gốc qua E2E. u2 chỉ là phía đọc của chủ site.
3. **u2-admin-inbox cuối.** Không chặn Bolt nào; thêm giá trị sau khi đã có tin để đọc.

Thứ tự này là một thứ tự topo hợp lệ (u3 và u2 chỉ phụ thuộc u1) và không lệch khỏi đồ thị. Phương pháp: chấm điểm định tính theo ý tưởng WSJF (giá trị cộng khẩn cấp cộng giảm rủi ro, chia kích thước), không dùng số liệu giả; hai Unit u2 và u3 có kích thước tương đương (M) nên chênh lệch chủ yếu ở giá trị cho người xem.

## Rủi ro chính và cách xử lý

| Rủi ro | Bolt | Cách xử lý |
|---|---|---|
| Rate limit đếm nhầm yêu cầu bị từ chối sớm (413, JSON sai, cờ tắt) | 1 | Cơ chế ở `contract-summary.md` C1; test bắt buộc ([Q4] = A) |
| Hạn mức 3/giờ làm E2E và Lighthouse thất bại | 1, 2 | Cấu hình test tách riêng (C6); production giữ mặc định và có test riêng |
| Turnstile bị CSP chặn trên web | 2 | Thêm `challenges.cloudflare.com` vào CSP; E2E với khóa test |
| Nội dung tin chạy mã trong admin | 3 | Hiển thị chữ thuần (FR4.5); test với nội dung có thẻ HTML |
| Docker không chạy nên `verify.ps1` không chạy hết | tất cả | Bật Docker Desktop trước mỗi checkpoint; nêu rõ nếu thiếu |
