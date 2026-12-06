# Logical Components – u3-public-site

Đầu vào: `performance-design.md`, `security-design.md`, `functional-design/frontend-components.md`. Đây là bản đồ thành phần logic nơi các mẫu NFR được áp dụng, làm đầu vào cho Infrastructure Design. U3 là Unit loại `ui`, nên không có tài liệu scalability, reliability, observability riêng (chỉ áp dụng cho `service`); các nội dung đó nằm trong NFR3.10–NFR3.12 (PD3), logger LC7 và Infrastructure Design.

## Danh mục thành phần

| ID | Thành phần | Nơi chạy | Vai trò | Mẫu NFR áp dụng |
|---|---|---|---|---|
| LC1 | `proxy.ts` | web (chạy trên Node trong Next.js 16) | Nonce CSP, header bảo mật, viết lại `/…` → `/en/…`, chuyển 308 `/en/...` → `/...` (trừ các đường dẫn loại ở SD3), chặn `/internal/*` ở biên | SD1, SD3, Q2 |
| LC2 | Cây `app/[locale]` | web | Trang public (thành phần máy chủ), ngôn ngữ theo đường dẫn | PD1, PD6 |
| LC3 | `apiFetch` + bộ ngắt mạch + kho last-good | web | Điểm duy nhất đọc nội dung từ API (ngoại lệ: LC5): chờ 2 giây, thử lại, hạn tổng, ngắt mạch, gắn thẻ cache, giữ bản tốt cuối để phục vụ khi lỗi | PD1, PD3 |
| LC4 | Route handler `POST /internal/revalidate` | web | Nhận lệnh làm mới có chữ ký | SD3 |
| LC5 | Route handler `GET /cv.pdf` | web | Chuyển tiếp tải CV sang API (không qua LC3, không tính vào bộ ngắt mạch), chờ 12 giây, chuyển `CF-Connecting-IP` | PD4, SD4, SD5 |
| LC6 | Bộ dựng Markdown | web | `react-markdown` + `remark-gfm` với danh sách cho phép và `urlTransform` | SD2 |
| LC7 | `logger.ts` | web | Log JSON, gửi Seq Warning+, bộ lọc trường | SD6, NFR10.12 |
| LC8 | `instrumentation.ts` | web | Kiểm khóa khi khởi động, warm-up cache | SD3, PD1 |
| LC9 | Endpoint `GET /api/public/cv.pdf` | api | Sinh PDF (QuestPDF + Be Vietnam Pro), single-flight, cache hai mục, chính sách `cv-download` | PD4, SD4, SD5 |
| LC10 | Endpoint `GET /api/public/cv/availability` | api | Điều kiện PS14 cho cả hai ngôn ngữ, không sinh PDF | PD4 |
| LC11 | `RevalidationNotifier` (Infrastructure) | api | Sau khi lưu thành công, gọi `/internal/revalidate` (2 giây, tối đa 3 lần), lỗi chỉ ghi log | SD3, NFR3.11 |
| LC12 | `CvDownloaded` publisher/handler (`ICvDownloadedPublisher`) | api | Phát sự kiện chỉ cho GET 200 đầy đủ | SD5 |
| LC13 | Umami script | trình duyệt (bên thứ ba) | Số liệu không cookie, nạp có điều kiện | SD6 |

## Miền lỗi và bán kính ảnh hưởng

| Sự cố | Miền ảnh hưởng | Hành vi đã thiết kế |
|---|---|---|
| API ngừng | Trang cần dữ liệu mới | Phục vụ last-good của LC3, không có thì 503; bộ ngắt mạch ngăn dồn tải |
| Web ngừng | Toàn bộ trang public | Cloudflare trả lỗi; API và admin không ảnh hưởng; Docker khởi động lại web |
| Lệnh làm mới không tới | Độ mới nội dung | Tối đa 60 giây theo thời gian sống an toàn (NFR2.3) |
| Sinh PDF lỗi/quá hạn | Chỉ nút tải CV | 500 `internal_error`, không cache lỗi; trang khác bình thường |
| Seq ngừng | Chỉ quan sát | Logger nuốt lỗi gửi; console vẫn có log |
| Umami ngừng | Chỉ số liệu | Script `async`, không chặn dựng; CSP chỉ cho phép nguồn cấu hình |
| Cache web mất khi khởi động lại | Độ trễ yêu cầu đầu | Warm-up (LC8); chấp nhận (Q6) |

## Tài nguyên dùng chung và ranh giới

- Dùng chung với U1/U2: database PostgreSQL (chỉ API chạm), mạng Compose, Seq, `apps/web` và `src/Portfolio.*`.
- Ranh giới: web không truy cập database; web chỉ gọi API qua LC3 (đọc) và LC5 (CV); API chỉ gọi web qua LC11 (lệnh làm mới). Mọi hướng khác bị cấm.
- Không thêm container hay dịch vụ mới (Q6: không Redis). Tệp phông Be Vietnam Pro nằm trong ảnh API. Yêu cầu cho Infrastructure Design: địa chỉ tĩnh của web thêm vào `ClientAddress__TrustedProxies` của api; tmpfs `.next/cache` có `size=64m`; gói gốc cho QuestPDF/SkiaSharp trong ảnh API.
- Không publish port; web nhận lưu lượng qua Cloudflare Tunnel như U1.

## Assumptions & Open Questions

### Assumptions

- Danh mục thành phần ánh xạ 1-1 vào mã ở Code Generation (tên tệp chốt ở đó). [assumption]
- U3 không có tài liệu scalability/reliability/observability riêng vì loại Unit `ui` không sinh chúng; các nhu cầu tương ứng được phủ trong PD3, SD6 và bảng miền lỗi trên. [assumption]

### Open questions

- Hostname nội bộ của web trong mạng Compose, cách API gọi LC4, route ingress chặn `/internal/*` và địa chỉ dò sống chốt ở Infrastructure Design.

## Sources

- `construction/u3-public-site/nfr-design/performance-design.md`, `security-design.md`
- `construction/u3-public-site/functional-design/frontend-components.md`
- `construction/u3-public-site/nfr-requirements/performance-requirements.md`
