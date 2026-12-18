# Contract Design – Câu hỏi (U11 `u11-site-branding`)

Đầu vào: `inception/units-generation/unit-of-work.md` và `unit-of-work-dependency.md` (một Unit U11, không có cạnh liên Unit), `inception/domain-design/components.md` và `decisions.md` (ADR-U11-001 đến ADR-U11-007), `inception/requirements-analysis/requirements.md`, và các hợp đồng đã chốt: `docs/u6-admin-content/inception/contract-design/contract-summary.md` (quy ước `If-Match`, `409 version_conflict`, `application/problem+json`), C8 của chương trình (thẻ làm mới cache) và C9 của U5 (đăng ký chỗ dùng ảnh).

## Kế hoạch đề xuất (không cần hỏi)

U11 có năm ranh giới hợp đồng, đều kế thừa quy ước sẵn có:

- **C11 – Đọc giao diện công khai** (Branding → PublicSite và trang đăng nhập Admin): `GET /api/public/branding`, không cần đăng nhập, trả giá trị đã quyết kèm kích thước ảnh (ADR-U11-003).
- **C12 – Ghi cài đặt** (Branding → AdminApp): `GET` và `PUT /api/admin/branding`, số phiên bản gửi bằng `If-Match`, `409 version_conflict` kèm bản hiện tại, lỗi theo `application/problem+json` (quy ước của U6).
- **C8u – Thẻ làm mới cache** (CacheRefresh → web): thêm một thẻ `branding` vào tập thẻ của C8.
- **C9u – Loại chỗ dùng ảnh mới** (Media → Branding, trong tiến trình): giá trị `sitesettings` với vai trò `logo` và `favicon`, thêm truy vấn kích thước ảnh theo mã.
- **C13 – Enum mã theme** (shared schema giữa Branding và gói token): `claude`, `ocean`, `forest`, `violet`, `slate`.

## Q1. [Kiến trúc] Trang đăng nhập Admin lấy giá trị giao diện từ đâu?

Máy chủ nginx của Admin đã chuyển mọi đường `/api/` sang API, nên `GET /api/public/branding` gọi được từ host admin mà không đổi cấu hình hạ tầng.

- A. Dùng chính endpoint công khai C11 qua host admin (cùng nguồn gốc, không cần đăng nhập, không đổi nginx hay Cloudflare)
- B. Một endpoint ẩn danh riêng dưới `/api/admin/branding/public` chỉ cho Admin (thêm một route chỉ để lặp lại cùng dữ liệu)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Dùng chính endpoint công khai C11 qua host admin (cùng nguồn gốc, không cần đăng nhập, không đổi nginx hay Cloudflare)

## Q2. [Kiến trúc] Lần lưu đầu tiên (chưa có bản ghi nào) đi qua đâu?

Domain Design chốt: chưa có bản ghi thì đọc trả mặc định với số phiên bản 0, lần lưu đầu tạo bản ghi ở số phiên bản 1.

- A. Cùng `PUT /api/admin/branding` với `If-Match: 0`; nếu hai lần lưu đầu chạy song song thì lần sau nhận `409 version_conflict` (một endpoint, một quy tắc)
- B. Có thêm `POST` riêng để tạo bản ghi đầu rồi `PUT` cho các lần sau (hai endpoint, phải xử lý khi bản ghi đã có)
- C. Chưa xác định
- X. Other (please specify)

[Answer]: A. Cùng `PUT /api/admin/branding` với `If-Match: 0`; nếu hai lần lưu đầu chạy song song thì lần sau nhận `409 version_conflict` (một endpoint, một quy tắc)

## Consolidated Summary Confirmation

- Q1: Trang đăng nhập Admin dùng chính endpoint công khai C11 qua host admin (cùng nguồn gốc, không đổi nginx hay Cloudflare).
- Q2: Lần lưu đầu dùng cùng `PUT /api/admin/branding` với `If-Match: 0`; lưu song song thì lần sau nhận `409 version_conflict`.

- Looks correct
- Request changes

[Answer]: Looks correct
