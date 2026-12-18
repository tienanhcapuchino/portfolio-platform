# Performance Design – u11-site-branding

Đầu vào: `nfr-requirements/performance-requirements.md`, `scalability-requirements.md`, `tech-stack-decisions.md`, `functional-design/functional-spec.md`, `contract-summary.md` (C8b, C11, C12), `nfr-design-questions.md` ([Q1], [Q2]); mã hiện có (`HttpRevalidationNotifier`, `SAFE_REVALIDATE_SECONDS = 60` trong `apps/web/src/lib/api/api-fetch.ts`, `RateLimitingRegistration`).

## Quyết định thiết kế

| ID | Giải pháp | Đáp ứng | Lý do |
|---|---|---|---|
| D-P1 | Làm mới theo thẻ: sau khi giao dịch lưu hoàn tất, API gửi yêu cầu có chữ ký tới tuyến làm mới của web kèm thẻ `branding` (BR21.6); gửi sau commit, không giữ giao dịch chờ mạng | NFR2.7, NFR22.4 | Đúng thẻ nên chỉ phần dựa vào cài đặt bị làm mới; đã có hạ tầng từ U6 |
| D-P2 | Lưới an toàn: dữ liệu web lấy từ API có thời gian sống 60 giây (`SAFE_REVALIDATE_SECONDS`); U11 giữ nguyên và thêm test cấu hình khẳng định không vượt 300 giây | NFR2.8, NFR2.2 | Đáp ứng chặt hơn mục tiêu 5 phút mà không thêm cơ chế |
| D-P3 | Public site đọc C11 bằng một hàm đọc riêng, **không dùng `apiFetch`** (vì `apiFetch` có thời hạn 2 giây mỗi lần thử, thử lại một lần, tổng 4,5 giây, bộ ngắt mạch dùng chung toàn tiến trình và trả bản `lastGood` hoặc ném `ApiUnavailableError`, mâu thuẫn với Q1 = A). Hàm riêng dùng `fetch` của Next.js với `next: { tags: ['branding', 'profile'], revalidate: SAFE_REVALIDATE_SECONDS }`, tín hiệu hủy `AbortSignal.timeout(1000)`, không thử lại, không bộ ngắt mạch; quá hạn, lỗi mạng, 4xx, 5xx, nội dung không phải JSON hoặc sai lược đồ thì hàm bọc ngoài trả mặc định [Q1] | NFR22.1 | Chỉ thời hạn chờ và mặc định (Q1 = A); trang chậm tối đa 1 giây khi API chết |
| D-P4 | Trang đăng nhập Admin hiện ngay bằng giao diện mặc định, gọi C11 một lần với thời hạn chờ 1,5 giây và `credentials: 'omit'`; về trước hạn thì áp logo, theme, bản quyền; không nhớ bản đọc lần trước [Q2] | NFR22.2 | Đăng nhập không chờ; nháy một lần đã được chấp nhận ở mockups S6 |
| D-P5 | Endpoint C11 làm hai việc nhỏ trong một yêu cầu: đọc bản ghi duy nhất (khóa chính cố định) và `GetDimensionsAsync` cho tối đa 8 mã ảnh bằng một truy vết `WHERE id IN`; tên Hồ sơ chỉ đọc khi Tên site trống (khi đó là truy vấn thứ ba trên khóa chính duy nhất, vẫn trong ngân sách 50 ms); trả `Cache-Control: public, max-age=60` | NFR22.3, NFR23.1, NFR2.12 | Không quét bảng; trang đăng nhập thấy giá trị mới sau tối đa 60 giây, khung Admin sau lưu đọc lại ngay |
| D-P6 | Lưu: kiểm tra trường, đọc kích thước ảnh một lần, một giao dịch ghi bản ghi và thay dòng đăng ký ảnh (xóa và chèn hàng loạt, tối đa 8 dòng), gửi tín hiệu sau commit | NFR22.4 | Ngân sách p95 ≤ 500 ms với nhiều dư địa |
| D-P7 | Theme là biến CSS của `packages/design-tokens`: mỗi theme chỉ là một khối giá trị màu cho hai chế độ, chọn bằng một thuộc tính trên `<html>`; không thêm JavaScript phía khách để áp theme; bộ kiểm tra tương phản chạy trong `verify.ps1`; ma trận Lighthouse và axe 5 × 2 ở `test.yml`; logo có `width`, `height` | NFR21.1 đến NFR21.4 | Giữ bundle và CLS; theme claude sinh đúng CSS cũ |
| D-P8 | Cổng chất lượng: `verify.ps1` (coverage ≥ 80%, bundle, hợp đồng), `ci.yml` và `test.yml` trước merge | NFR5.3, NFR5.4 | Theo cách chia hiện có |
| D-P9 | A7 dùng khối shadcn đã có vai trò chuẩn (nhóm radio cho thẻ theme, hộp thoại có bẫy tiêu điểm); xem trước dựng ở trình duyệt từ cùng bộ token; E2E bàn phím, axe và Lighthouse | NFR24.1 | Dùng lại khối đã kiểm chứng; không thêm phụ thuộc |

## Ngân sách thời gian lưu

| Bước | Ngân sách |
|---|---|
| Kiểm tra trường và chuỗi bản quyền | 20 ms |
| Đọc kích thước ảnh | 30 ms |
| Giao dịch ghi và đồng bộ đăng ký ảnh | 150 ms |
| Tín hiệu làm mới sau commit (không tính vào thời gian trả lời) | 0 |
| Dự phòng | 300 ms |

## Sources

- `nfr-requirements/performance-requirements.md`, `scalability-requirements.md`, `tech-stack-decisions.md`
- `functional-design/rules.md` (BR21.3, BR21.6, BR22.7, BR27.2), `contract-summary.md` (C8b, C11, C12)
- Mã hiện có: `apps/web/src/lib/api/api-fetch.ts`, `src/Portfolio.Infrastructure/Revalidation/HttpRevalidationNotifier.cs`
- `nfr-design-questions.md` ([Q1], [Q2])

## Assumptions & Open Questions

- Tín hiệu hủy yêu cầu 1 giây áp ở lớp đọc của web; cách dựng chính xác (tách hàm có cache khỏi hàm mặc định) chốt ở Code Generation. [assumption]
