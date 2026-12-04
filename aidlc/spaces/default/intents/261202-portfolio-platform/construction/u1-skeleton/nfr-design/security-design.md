# Security Design – u1-skeleton

Đầu vào: `security-requirements.md`, `performance-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md` và [Q1]–[Q3] trong `nfr-design-questions.md`.

## Ranh giới tin cậy

Internet → Cloudflare → cloudflared → web, api, admin (mạng Compose) → PostgreSQL của host. Không port nào được publish (NFR6.5). U1 không có đăng nhập; mọi endpoint của U1 là health, ẩn danh và chỉ trả trạng thái. Bảo vệ admin hai lớp thuộc U4.

## Cách ly database (NFR6.6, NFR6.13)

- Script chuẩn bị database tạo user portfolio không có thuộc tính đặc quyền và không là thành viên vai trò nào; chỉ tạo hoặc sửa database và user của portfolio.
- Chặn kết nối sang database khác bằng cấu hình xác thực của host, chỉ thêm dòng cho user portfolio; các dòng đứng trước quy tắc rộng hơn để được áp trước. Không sửa database Odoo. Nội dung dòng cụ thể chốt ở Infrastructure Design.
- **Phép thử cách ly** [Q1]: chạy từ một container nằm trong cùng mạng Compose với api (cùng địa chỉ nguồn):
  1. Đăng nhập database portfolio bằng user portfolio và lấy danh sách mọi database cho phép kết nối trên instance. Bước này phải thành công, để chứng minh đường mạng và mật khẩu đúng.
  2. Với mỗi database khác, kể cả Odoo, thử đăng nhập bằng cùng user. Không chạy truy vấn nào; nếu lỡ kết nối được thì đóng ngay.
  3. Đạt khi mọi lần thử bị máy chủ từ chối vì quy tắc xác thực. Một lần thành công, hoặc lỗi mạng, quá giờ hay lỗi khác không kết luận được, đều là không đạt.
  - Chạy trong script chuẩn bị database trên máy dev, và trong checklist deploy trên VPS trước lần deploy đầu, sau mỗi lần đổi cấu hình database và khi thêm database mới trên instance.
- Thuộc tính vai trò: migrator và readiness từ chối khi vi phạm NFR6.6.

**Thay thế so với NFR Requirements:** theo [Q1] của bước này, phép thử trên thay cho cách kiểm chứng ghi ở NFR6.13 (chỉ thử `postgres`, không thử Odoo); và NFR6.14 được mở rộng thêm một service được có đường tới host là `db-isolation-check`. Khi hai nơi khác nhau, tài liệu này là bản đúng.

## Header và CSP (NFR6.9)

Header đặt tại một chỗ trong mỗi ứng dụng: middleware của web, middleware của api, cấu hình nginx của admin.

| Header | web | api | admin |
|---|---|---|---|
| Content-Security-Policy (chặn thật) [Q2] | `default-src 'self'; script-src 'self' 'nonce-…'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` | `default-src 'none'; frame-ancestors 'none'` | `default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'` |
| Strict-Transport-Security | `max-age=31536000` | như web | như web |
| X-Content-Type-Options | `nosniff` | như web | như web |
| Referrer-Policy | `strict-origin-when-cross-origin` | `no-referrer` | `no-referrer` |
| Permissions-Policy | tắt camera, microphone, geolocation, payment | như web | như web |
| X-Frame-Options | `DENY` | `DENY` | `DENY` |

- HSTS không dùng `includeSubDomains` và không preload: tên miền còn phục vụ dịch vụ khác, và thiết kế này không được ảnh hưởng chúng.
- web sinh nonce mới cho mỗi request và gắn vào mọi script, gồm script chọn giao diện sáng/tối. Vì nonce đòi dựng động, ở U1 toàn bộ web dựng theo từng request, kể cả trang chủ và trang 404; không dùng dựng sẵn hay Partial Prerendering.
- Chính sách cho môi trường phát triển (`pnpm dev`) thêm `'unsafe-eval'` vào `script-src` và nguồn websocket cùng máy vào `connect-src`. Bản build production không bao giờ có hai phần này (test kiểm tra).
- api ngoài production: riêng các đường dẫn tài liệu API (Scalar) dùng `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'`, tài nguyên của Scalar phục vụ từ chính api, không dùng CDN. Ở production các đường dẫn này không được ánh xạ và test xác nhận điều đó.
- Unit sau cần nguồn ngoài (Turnstile ở U8, Umami ở U9, ảnh ở U5) thì thêm đúng nguồn đó tại chỗ cấu hình chung.
- Kiểm chứng: test header cho từng ứng dụng; E2E mở trang chủ (sáng và tối), trang 404 của web và trang giữ chỗ của admin, và thất bại nếu console có vi phạm CSP.

## Secret, image và cấu hình

| NFR | Thiết kế |
|---|---|
| NFR6.1 | Quét secret là một bước của `verify.ps1` và `ci.yml`; ngoại lệ nằm trong file được commit kèm lý do |
| NFR6.2 | Cấu hình đọc từ biến môi trường, kiểm tra một lần lúc khởi động; thiếu thì dừng, chỉ in tên biến |
| NFR6.3 | Image nền tối giản, pin phiên bản; Trivy trong `test.yml`, `deploy.yml` |
| NFR6.4 | Image api, web, migrator đặt user không phải root; admin dùng nginx-unprivileged; seq theo ngoại lệ đã nêu ở yêu cầu |
| NFR6.5, NFR6.14 | Kiểm tra file Compose trong `verify.ps1` và `ci.yml`: không `ports`, không `network_mode: host`, không privileged, không mount docker socket; chỉ ba service `api`, `migrator`, `db-isolation-check` được có đường tới host |
| NFR6.10 | Seq production bật xác thực và chỉ được mở ra ngoài qua một route Cloudflare Tunnel đặt sau Cloudflare Access. Trước lần deploy đầu, chủ dự án tạo khóa ghi và khóa đọc trong giao diện Seq (qua Access) theo checklist và đặt vào `.env` cùng mật khẩu quản trị; thiếu khóa ghi thì api vẫn chạy và log ra console. Máy dev và E2E tắt xác thực |
| NFR6.11 | Tài liệu OpenAPI và Scalar chỉ ánh xạ ngoài production; tài liệu OpenAPI cho client được sinh lúc build |
| NFR6.12 | Cấu hình Dependabot cho bốn hệ sinh thái; action pin theo SHA |

## Đầu vào, lỗi và log

- NFR6.7: một bộ xử lý lỗi duy nhất chuyển mọi lỗi thành ProblemDetails theo `rules.md`; chi tiết ngoại lệ chỉ vào log.
- NFR6.8: danh sách proxy tin cậy là cấu hình; chỉ khi địa chỉ kết nối nằm trong danh sách mới đọc `CF-Connecting-IP`.
- NFR6.15: giới hạn tần suất cắm vào Rate Limiting của ASP.NET Core bằng một bộ giới hạn cửa sổ cố định tự viết, phân vùng theo (chính sách, endpoint, địa chỉ client). Mỗi phân vùng giữ mốc bắt đầu cửa sổ, nên Retry-After là thời gian còn lại làm tròn lên giây (BR4.1); bộ giới hạn dựng sẵn không dùng vì ở .NET 10.0.0 nó trả theo độ dài cả cửa sổ. Phân vùng hết cửa sổ bị loại theo định kỳ. Test: gửi request vượt hạn ở giữa cửa sổ và kiểm giá trị Retry-After; test phân vùng bị loại.
- NFR7.1: log request chỉ ghi các trường đã liệt kê (danh sách cho phép), không ghi header, thân hay địa chỉ.
- NFR7.2: retention 7 ngày đặt bởi bước khởi tạo của Seq (xem `observability-design.md`).

## Assumptions & Open Questions

### Assumptions

- Giá trị cụ thể của các header, cách phân biệt lỗi từ chối xác thực và việc `style-src` cho phép nội tuyến (template dùng style nội tuyến) là đề xuất của bước này. [assumption]

### Open questions

- CSP dùng nonce đòi dựng trang lúc phục vụ. U3 dùng ISR cho trang public, mà trang cache không mang nonce theo request được; NFR Design của U3 phải chốt cách giữ CSP chặn (ví dụ hash của script) hoặc xin chủ dự án nới.
- `Strict-Transport-Security` có thể còn được đặt ở Cloudflare; chốt ở Infrastructure Design.
