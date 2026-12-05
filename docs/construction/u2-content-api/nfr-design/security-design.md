# Security Design – u2-content-api

Đầu vào: `security-requirements.md`, `performance-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md` và [Q1]–[Q2] trong `nfr-design-questions.md`. Thiết kế bảo mật của U1 (ranh giới tin cậy, header, xử lý lỗi, log) vẫn áp dụng.

## Ranh giới tin cậy

Có hai đường vào API đọc:

- Internet → Cloudflare → `cloudflared` (proxy tin cậy) → api: khách bên ngoài, bị giới hạn tần suất.
- web → api trong mạng Compose: lời gọi nội bộ, địa chỉ kết nối không phải proxy tin cậy, không bị giới hạn.

U2 không có đăng nhập và không có endpoint ghi. Sáu đường dẫn chỉ ánh xạ phương thức GET; phương thức khác nhận lỗi chuẩn của U1 (NFR6.16).

## Nội dung chưa công khai (NFR6.17, NFR6.18)

- Điều kiện công khai (BR1.1, BR1.3) được viết ở **một chỗ** trong tầng truy cập dữ liệu và dùng cho mọi truy vấn danh sách và chi tiết; thời điểm hiện tại lấy một lần cho mỗi yêu cầu.
- Chi tiết dùng một truy vấn duy nhất lọc theo slug cùng điều kiện công khai; không kiểm tra tồn tại riêng. Không có kết quả thì trả cùng một lỗi 404 `not_found`.
- Phản hồi dựng từ kiểu dữ liệu riêng cho public (chỉ các khóa trong `functional-spec.md`), không tuần tự hóa thực thể database.

## Giới hạn tần suất (NFR6.20, NFR6.21, NFR9.13) [Q1]

Khung của U1 được mở rộng bằng hai thuộc tính cấu hình cho mỗi chính sách; giá trị mặc định giữ nguyên hành vi hiện có.

| Thuộc tính chính sách | Mặc định | Chính sách `public-read` |
|---|---|---|
| Phạm vi đếm | theo từng endpoint | chung cho mọi endpoint gắn chính sách |
| Đối tượng đếm | mọi yêu cầu | chỉ yêu cầu đến từ proxy tin cậy |
| Hạn mức, cửa sổ | – | 120 yêu cầu, 1 phút (cửa sổ cố định của U1) |

- Địa chỉ kết nối không nằm trong danh sách proxy tin cậy: không đếm. Khách bên ngoài không đổi được địa chỉ kết nối, nên gửi hay bỏ header không giúp né giới hạn.
- Địa chỉ kết nối là proxy tin cậy: đếm theo địa chỉ khách lấy từ `CF-Connecting-IP` (NFR6.8). Thiếu hoặc sai header thì đếm theo địa chỉ proxy, tức một hạn mức chung.
- Yêu cầu 304 và 404 trên sáu đường dẫn đều bị đếm. Đường dẫn không khớp endpoint nào không thuộc chính sách.
- Cấu hình mặc định của `public-read` nằm trong file cấu hình đi kèm image api, ghi đè được bằng biến môi trường. Bước sinh tài liệu OpenAPI lúc build không có cấu hình, nên khung phải cho bước đó qua mà không đòi chính sách.
- Danh sách proxy tin cậy trống (máy dev, E2E) thì không yêu cầu nào bị đếm; production vẫn bắt buộc có danh sách như U1.
- Rủi ro còn lại: nếu địa chỉ `cloudflared` trong Compose đổi mà danh sách không đổi theo, khách bên ngoài sẽ không bị giới hạn. Phép kiểm file Compose trong `verify.ps1` đối chiếu địa chỉ cố định của `cloudflared` với danh sách proxy tin cậy.

## Đầu vào và đầu ra

| NFR | Thiết kế |
|---|---|
| NFR6.19 | Slug được so với mẫu của BR3.1 trước khi truy vấn; không khớp thì trả cùng lỗi 404. `lang` chỉ nhận `vi`, `en` (BR2.3). Truy vấn qua EF Core, luôn tham số hóa; không nối chuỗi SQL |
| NFR6.22 | Phản hồi là JSON với `X-Content-Type-Options: nosniff` (header của U1); Markdown trả nguyên văn. Bộ mã hóa JSON giữ chữ tiếng Việt ở dạng UTF-8, vẫn thoát các ký tự nhạy cảm với HTML |
| NFR6.23 | Đối tượng miền kiểm tra giao thức của đường dẫn ngoài khi được tạo (BR5.1); lệnh nạp mẫu và các thao tác ghi sau này đều đi qua đó |
| NFR6.7 | Lỗi đi qua bộ xử lý lỗi duy nhất của U1; không lộ truy vấn hay cấu hình |

## Dữ liệu mẫu (NFR6.24) [Q2]

- Là một chế độ lệnh của image api, chạy tay bên trong container api đang chạy (`docker compose exec api dotnet Portfolio.Api.dll seed-sample`), hoặc `dotnet run --project src/Portfolio.Api -- seed-sample` ở máy dev. Chế độ này không mở cổng HTTP. Không dùng `docker compose run api`, vì container mới sẽ xin trùng địa chỉ cố định của api.
- Chỉ chạy khi biến `ASPNETCORE_ENVIRONMENT` khai rõ `Development`, `Testing` hoặc `E2E`. Không khai thì từ chối, kể cả khi nền tảng tự coi là giá trị mặc định nào khác.
- Stack E2E: `scripts/e2e.ps1` nạp dữ liệu mẫu (không gồm bộ quy mô) sau khi stack healthy; nạp lại không tạo bản trùng.
- Phép đo: bộ quy mô chỉ được nạp vào PostgreSQL tạm (xem `performance-design.md`), không vào database của máy.
- Bộ dữ liệu quy mô để đo (NFR9.10) là một tùy chọn của cùng lệnh, cùng chốt chặn.
- Ứng dụng khi phục vụ, migrator và bước deploy không gọi lệnh này.

## Dữ liệu cá nhân (NFR7.3)

U2 không thêm trường nào chứa dữ liệu của khách xem. Địa chỉ khách chỉ là khóa đếm trong bộ nhớ, bị loại khi cửa sổ hết (NFR9.6), và không vào log (NFR7.1).

## Assumptions & Open Questions

### Assumptions

- Tên chính sách `public-read`, cách mở rộng khung và phép kiểm địa chỉ proxy trong `verify.ps1` là đề xuất của bước này. [assumption]

### Open questions

- C1 trong `contract-summary.md` chưa khai 429, 422 và 500 cho API đọc; ghi là phần bổ sung khi sinh mã.
