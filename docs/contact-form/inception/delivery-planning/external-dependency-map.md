# External Dependency Map – U8 Liên hệ

Đầu vào: `bolt-plan.md` (cùng thư mục), `contract-summary.md` và [Q3] trong `delivery-planning-questions.md`. **Bolt** là một lượt xây một Unit of Work, kết thúc bằng thứ chạy được; **phụ thuộc ngoài** là thứ nằm ngoài code mà một Bolt cần có.

Theo [Q3] = A, Construction chỉ dùng khóa test của Cloudflare; mọi thao tác trên Cloudflare và VPS dùng chung (với Odoo `odoo-school` và site `tienanh2709.id.vn`) dồn vào giai đoạn Operation.

| Phụ thuộc | Chủ | Thời gian | Bolt dùng | Nếu chậm |
|---|---|---|---|---|
| Khóa Turnstile test của Cloudflare (công khai) | Cloudflare (đã có) | Không | 1, 2 | Không chặn |
| Khóa Turnstile thật (site key, secret key) trong Cloudflare dashboard và GitHub Environment `production` | Chủ dự án | Khoảng 30 phút | Không Bolt nào (Operation) | Không chặn Construction; chặn deploy thật, giữ `FEATURE_CONTACT` tắt |
| Route Cloudflare Tunnel `/api/public/contact` tới API (cùng route `/api/public/*` đã có) | Chủ dự án | Không đổi nếu route `/api/public/*` đã chuyển thẳng tới API | Không Bolt nào (Operation) | Kiểm tra ở Operation; nếu thiếu, thêm route |
| Docker Desktop chạy trên máy dev (Testcontainers, E2E) | Chủ dự án | Vài phút | 1, 2, 3 | Không chạy được test tích hợp và E2E; bật Docker trước checkpoint |
| Quyền chạy `test.yml` và duyệt GitHub Environment | Chủ dự án | Không | Trước merge | Không chặn Construction |
