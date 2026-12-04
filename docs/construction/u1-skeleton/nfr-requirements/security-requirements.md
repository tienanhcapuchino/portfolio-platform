# Security Requirements – u1-skeleton

Đầu vào: `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` và [Q1]–[Q5] trong `nfr-requirements-questions.md`.

## Xác thực và phân quyền

U1 không có endpoint nghiệp vụ hay đăng nhập; đăng nhập admin và `RequireAdmin` thuộc U4. Endpoint health là ẩn danh và chỉ lộ trạng thái (BR1.2, BR8.2). Kết quả health trong U1 không chứa phiên bản, chuỗi kết nối hay thông điệp lỗi.

## Yêu cầu

| ID | Yêu cầu | Cách kiểm chứng |
|---|---|---|
| NFR6.1 | Không có secret trong repo; quét secret chạy trong `verify.ps1` và `ci.yml` và chặn khi có phát hiện (BR6.2) | verify, ci |
| NFR6.2 | Secret chỉ nằm trong `.env` (quyền 600 trên VPS) hoặc GitHub Environments; thiếu biến thì dừng khởi động, không in giá trị (BR5.4) | Test khởi động thiếu biến |
| NFR6.3 | Image deploy không có lỗ hổng mức Critical theo Trivy | `test.yml`, `deploy.yml` (CI Pipeline) |
| NFR6.4 | Container api, web, admin, migrator chạy bằng user không phải root. seq là image bên thứ ba: chạy non-root nếu image hỗ trợ, nếu không thì ghi lý do ngoại lệ trong file Compose | Kiểm tra image và cấu hình |
| NFR6.5 | Không file Compose nào publish port (BR6.1) | verify, ci |
| NFR6.6 | User database của portfolio không có thuộc tính SUPERUSER, CREATEDB, CREATEROLE, REPLICATION hay BYPASSRLS và không là thành viên của vai trò nào khác. migrator thoát khác 0 và `/health/ready` trả 503 khi vi phạm (BR5.1) | Test tích hợp: một user cho mỗi thuộc tính và một user là thành viên vai trò khác đều bị từ chối |
| NFR6.13 | User portfolio bị chặn kết nối tới mọi database khác (gồm của Odoo) bằng cấu hình xác thực của host | Bước kiểm tra đạt/không đạt: thử kết nối bằng user portfolio tới database `postgres`, phải bị từ chối (không thử vào database Odoo). Chạy trong script chuẩn bị database trên máy dev và trong checklist deploy trên VPS trước lần deploy đầu và sau mỗi lần đổi cấu hình database |
| NFR6.14 | Container portfolio không dùng `network_mode: host`, không privileged, không mount docker socket. Chỉ api và migrator được khai báo đường tới host, để dùng PostgreSQL; giới hạn các cổng khác của host với mạng container chốt ở Infrastructure Design | Kiểm tra file Compose trong verify |
| NFR6.15 | Endpoint gắn chính sách giới hạn trả 429 `rate_limited` kèm Retry-After; cấu hình chính sách sai thì API không khởi động (BR4.1, BR4.3). Ngưỡng số của tải CV và form liên hệ do U3 và U8 chốt (`contract-summary.md`, C2 và C3) | Test tích hợp với endpoint chỉ có trong host test |
| NFR6.7 | Phản hồi lỗi không lộ stack, truy vấn hay cấu hình (BR2.2) | Test hợp đồng lỗi |
| NFR6.8 | Địa chỉ client chỉ tin `CF-Connecting-IP` từ proxy tin cậy; production dừng khởi động khi danh sách trống. Stack máy dev và E2E khai báo môi trường không phải production và để danh sách trống (BR4.2, BR4.3) | Test giả mạo header và test khởi động |
| NFR6.9 | web và api đặt header bảo mật tại một chỗ; U1 có tối thiểu `X-Content-Type-Options` và `Referrer-Policy`; CSP, HSTS và danh sách đầy đủ chốt ở NFR Design (BR10.1) | Test header |
| NFR6.10 | Seq ở production bật xác thực và chỉ vào được qua Cloudflare Access; máy dev và E2E tắt xác thực [Q5] | Cấu hình theo môi trường; kiểm tra khi deploy |
| NFR6.11 | Tài liệu OpenAPI và giao diện tra cứu API không mở công khai ở production | Test cấu hình production |
| NFR6.12 | Phụ thuộc NuGet, npm, Docker, Actions được Dependabot theo dõi; action của GitHub pin theo commit SHA | Kiểm tra file cấu hình |
| NFR7.1 | Log không chứa mật khẩu, token, cookie, chuỗi kết nối, thân request hay IP thô (BR3.2) | Test log của request mẫu |
| NFR7.2 | Log trong Seq giữ 7 ngày rồi xóa [Q4] | Cấu hình retention |

## Dữ liệu và tuân thủ

U1 không lưu dữ liệu cá nhân. Địa chỉ client chỉ nằm trong bộ nhớ của khung giới hạn tần suất và mất khi bộ đếm hết cửa sổ (BR4.1). Chính sách riêng tư và hash IP của form liên hệ thuộc U3 và U8. Đây là mô tả kỹ thuật, không phải tư vấn pháp lý.

## Mối đe dọa chính

| Mối đe dọa | Biện pháp |
|---|---|
| Giả mạo `CF-Connecting-IP` để né giới hạn | NFR6.8 |
| Lộ secret qua repo hoặc log | NFR6.1, NFR6.2, NFR7.1 |
| Portfolio bị chiếm rồi lan sang Odoo qua database, mạng host hoặc cổng mở | NFR6.4, NFR6.5, NFR6.6, NFR6.13, NFR6.14 |
| Lạm dụng endpoint để gây tải | NFR6.15, NFR9.9 |
| Dò thông tin nội bộ qua lỗi, health hoặc trang chủ | NFR6.7, BR8.2 |
| Phụ thuộc hoặc image có lỗ hổng | NFR6.3, NFR6.12 |

## Assumptions & Open Questions

### Assumptions

- NFR6.4, NFR6.11, NFR6.13, NFR6.14 và việc kiểm tra các thuộc tính ngoài superuser trong readiness là đề xuất của bước này, mở rộng từ NFR6, NFR9 và BR5.1. [assumption]
- Cho phép Seq không xác thực ở máy dev và E2E vì không port nào được publish [Q5].

### Open questions

- Danh sách proxy tin cậy production và cấu hình xác thực PostgreSQL của host chốt ở Infrastructure Design.
- Danh sách mã lỗi C10 trong `contract-summary.md` chưa có năm mã U1 thêm (`bad_request`, `unauthenticated`, `forbidden`, `method_not_allowed`, `request_too_large`); nguồn đúng hiện là `rules.md` và tài liệu OpenAPI sinh ra.
