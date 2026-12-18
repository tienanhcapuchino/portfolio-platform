# Infrastructure Design – Câu hỏi (U11 `u11-site-branding`)

Đầu vào: `nfr-design/*` (sáu tài liệu), `components.md`, `functional-spec.md`, `contract-summary.md` (C11, C8b), `deploy/README.md` mục 3.4 (route Cloudflare Tunnel) và U6 (`docs/u6-admin-content/construction/u6-admin-content/infrastructure-design/`). Hạ tầng không đổi phần lớn: ba image `api`, `web`, `admin` và `migrator` đã có, PostgreSQL và RustFS đã có, không thêm tiến trình, không thêm port, không thêm bí mật, không thêm kích thước tài nguyên (cài đặt là một bản ghi nhỏ). Việc duy nhất ngoài mã là mở rộng route 4 của Tunnel thành `^/api/(admin|public/(media|branding))/` (đã ghi ở Contract Design). Chỉ hỏi ba điểm.

## Q1. [Triển khai] Khi nào mở rộng route 4 của Tunnel so với lần deploy U11?

Route mới chỉ thêm đường `public/branding` tới `api`. Trước khi API có endpoint, đường đó trả 404 từ API (không phải JSON hợp lệ của hợp đồng), nên trang đăng nhập Admin dùng mặc định như thiết kế; không gây hại.

- A. Mở rộng route trước lần deploy (bước chuẩn bị trong runbook), rồi deploy (an toàn vì trước deploy chỉ cho mặc định, và sau deploy hiện cấu hình ngay)
- B. Mở rộng sau khi deploy xong và đã thấy API chạy (trang đăng nhập Admin dùng mặc định trong khoảng giữa)
- X. Other (please specify)

[Answer]: A

## Q2. [Triển khai] Kiểm tra route 4 sau khi mở rộng bằng cách nào?

Host admin đứng sau Cloudflare Access nên smoke test chạy từ VPS hay từ CI không gọi được; test E2E dùng nginx e2e đã chuyển mọi `/api/` nên không bắt được lỗi.

- A. Bước tay trong runbook: sau khi đăng nhập Access, mở `/api/public/branding` trên host admin trong trình duyệt và thấy JSON (không phải trang HTML); ghi kết quả vào checklist deploy
- B. Như A, cộng một dòng kiểm tra trong `deploy.yml` hay `smoke` chạy từ VPS gọi thẳng `http://api:8080/api/public/branding` để chắc API trả JSON (không kiểm được route Tunnel nhưng kiểm được API)
- X. Other (please specify)

[Answer]: A

## Q3. [Quan sát] Seq cần thêm tìm kiếm đã lưu cho U11 không?

U6 thêm hai tìm kiếm đã lưu và hai biểu đồ cài thủ công theo runbook.

- A. Thêm hai tìm kiếm đã lưu (cảnh báo web dùng mặc định `public-read-fallback`, lưu cài đặt thất bại/làm mới thất bại theo thẻ `branding`), cài thủ công theo runbook như U6
- B. Không thêm gì mới (dùng tìm kiếm tay khi cần)
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Q1: Mở rộng route 4 của Tunnel thành `^/api/(admin|public/(media|branding))/` trước lần deploy U11, như một bước chuẩn bị trong runbook.
- Q2: Kiểm tra route bằng bước tay trong runbook: sau khi đăng nhập Access, mở `/api/public/branding` trên host admin và thấy JSON; ghi vào checklist deploy.
- Q3: Thêm hai tìm kiếm đã lưu ở Seq (cảnh báo web dùng mặc định; lưu cài đặt hoặc làm mới thất bại theo thẻ `branding`), cài tay theo runbook như U6.

- Looks correct
- Request changes

[Answer]: Looks correct
