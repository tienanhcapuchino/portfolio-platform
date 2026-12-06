# Security Design – u3-public-site

Đầu vào: `nfr-requirements/security-requirements.md`, `functional-spec.md`, `nfr-design-questions.md` (Q1–Q4), mã U1 `apps/web/src/proxy.ts` và `lib/security-headers.ts`. Mô tả mẫu thiết kế; đoạn mã chỉ minh họa.

## SD1. CSP theo nonce (thay đổi so với NFR6.26)

Phục vụ NFR6.1, NFR6.24, NFR6.26, NFR6.31.

**Quyết định (Q1 = A):** giữ cơ chế nonce theo từng yêu cầu của U1 thay vì băm SHA-256. Lý do: Next.js App Router sinh script nội tuyến khác nhau theo trang nên băm cố định không bảo đảm khả thi; nonce đã chạy trong U1 và Next.js tự gắn nonce vào script nó sinh ra khi thấy header CSP của yêu cầu. Đánh đổi đã được chủ dự án chấp nhận: trang dựng động mỗi yêu cầu (PD1, PD2).

Chính sách ở `apps/web/src/lib/security-headers.ts` (nơi duy nhất định nghĩa, `proxy.ts` áp dụng) được mở rộng từ bản U1:

| Chỉ thị | Giá trị ở production |
|---|---|
| `default-src` | `'self'` |
| `script-src` | `'self' 'nonce-<nonce>'` và nguồn script Umami `UMAMI_SCRIPT_ORIGIN` khi bật; không `unsafe-inline`, không `unsafe-eval`; không `strict-dynamic` |
| `style-src` | `'self' 'unsafe-inline'` (kiểu nội tuyến của Tailwind và Next.js) |
| `img-src` | `'self' data:` |
| `font-src` | `'self'` |
| `connect-src` | `'self'` và nguồn nhận số liệu của Umami `UMAMI_SCRIPT_ORIGIN` khi bật |
| `frame-ancestors` | `'none'` |
| `object-src` | `'none'` |
| `base-uri` | `'self'` |
| `form-action` | `'self'` |

Đoạn chuyển sáng/tối chạy sớm (PS29) là thẻ `<script nonce={nonce}>` trong `layout.tsx`, nonce đọc từ header `x-nonce` do `proxy.ts` đặt; nên **không** cần băm và không phải tính lại khi đoạn đổi. Header khác giữ như U1 (`staticSecurityHeaders`: HSTS một năm không preload, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: DENY`).

**Cập nhật yêu cầu (đã áp dụng):** NFR6.26 trong `security-requirements.md` đã được sửa thành "nonce theo từng yêu cầu, không `unsafe-inline` cho script" theo câu trả lời Q1; NFR1.13 và NFR12.13 cũng đã được chỉnh lời cho khớp (dựng động từ dữ liệu cache, không cache HTML toàn trang; không dùng `revalidatePath`). Kiểm: test header trên từng loại trang (có `nonce-` và không có `unsafe-inline` ở `script-src`); Playwright kiểm không có vi phạm CSP trong console ở mọi trang U3, gồm chuyển ngôn ngữ và menu (NFR6.26).

## SD2. Markdown an toàn

Phục vụ NFR6.27.

- `react-markdown` (không `rehype-raw`, không MDX) cho ra phần tử React, không chuỗi HTML; HTML thô trong nguồn bị bỏ.
- Danh sách phần tử cho phép tường minh qua `allowedElements`: đoạn, tiêu đề, danh sách, trích dẫn, mã, bảng (GFM), liên kết, ảnh, nhấn mạnh, đường kẻ.
- `urlTransform` tùy chỉnh: liên kết chỉ nhận `http:`, `https:`, `mailto:` và đường dẫn tương đối bắt đầu bằng đúng một `/` (hoặc `#`, `?`); `javascript:`, `data:`, đường dẫn bắt đầu `//`, chứa `\` hoặc ký tự điều khiển bị thay bằng rỗng (đưa vào bộ test XSS). Ảnh chỉ nhận đường dẫn Media công khai cùng nguồn gốc (`/media/...`); ảnh từ miền khác bị bỏ (khớp `img-src 'self' data:`). Ảnh không có `alt` được dựng với `alt=""` (PS11).
- Liên kết ra ngoài có `rel="noopener noreferrer nofollow"`.
- Test với bộ dữ liệu XSS thông dụng và MDX có biểu thức (NFR6.27).

## SD3. `/internal/revalidate`

Phục vụ NFR6.2, NFR6.28, NFR6.29, NFR7.1.

- **Ký (phía API, C8 sửa theo NFR6.28):** `signature = HMAC-SHA256(key, "<X-Timestamp>.<body>")`, hex thường; header `X-Timestamp` (giây Unix) và `X-Signature`. Khóa `REVALIDATE_SECRET` đọc từ môi trường (`.env` quyền 600 / GitHub Environments).
- **Kiểm (phía web, route handler `POST /internal/revalidate`):** theo thứ tự: giới hạn thân 4 KB (đọc có hạn, vượt thì 401); thiếu header thì 401; `|now − timestamp| ≤ 60` giây; tính HMAC trên `timestamp + "." + body` và so với `X-Signature` bằng `crypto.timingSafeEqual` (độ dài khác nhau thì 401 trước khi so); chỉ khi hợp lệ mới phân tích JSON và gọi `revalidateTag(tag, { expire: 0 })` (hết hạn ngay, không phục vụ bản cũ cho người xem đầu tiên; dạng một đối số hoặc profile `'max'` là stale-while-revalidate nên không dùng) cho từng thẻ thuộc danh sách tám thẻ (thẻ lạ bị bỏ qua). Trường `paths` của thân lệnh (PS22) được chấp nhận và bỏ qua vì không có HTML cache; chỉ đếm để ghi log. Cách gọi chính xác trên Next.js 16.4 được kiểm bằng test ở Code Generation (xem PD1). Mọi lỗi trả cùng một 401, không thân, không lý do.
- **Khóa bắt buộc:** ở `NODE_ENV=production`, web dừng khởi động nếu `REVALIDATE_SECRET` rỗng hoặc dưới 32 ký tự (kiểm trong `instrumentation.ts`, NFR6.2); API cũng dừng khởi động với cùng điều kiện khi bật `RevalidationNotifier` ở production.
- **Chặn ở biên (NFR6.29):** `proxy.ts` (chạy trên Node trong Next.js 16) trả 404 cho mọi yêu cầu `/internal/*` có header `Host` (bỏ phần cổng khi so) không thuộc danh sách `INTERNAL_HOSTS` (cấu hình, mặc định `web,localhost,127.0.0.1`; stack E2E/Lighthouse đặt thêm host của chúng) hoặc có header `CF-Connecting-IP`/`CF-Ray` (dấu hiệu đi qua Cloudflare Tunnel); bổ sung ở Infrastructure Design: Tunnel không định tuyến `/internal/*`. Hai lớp độc lập; E2E có test qua host công khai giả lập.
- **Đường dẫn loại khỏi viết lại ngôn ngữ và chuyển 308 (Q2):** `/internal`, `/cv.pdf`, `/api` (gồm `/api/health` của healthcheck), `/_next`, `/media`, `/sitemap.xml`, `/rss.xml`, `/robots.txt`, `/icon.svg`.
- **Log:** không ghi thân, chữ ký, khóa; chỉ ghi số thẻ và kết quả (NFR7.4).

## SD4. Giới hạn tần suất và nguồn IP của tải CV

Phục vụ NFR6.8, NFR6.15, NFR6.25, NFR6.32.

- API thêm chính sách `cv-download` vào `AddRateLimiter` hiện có: `AnchoredFixedWindowLimiter` như `public-read` (cửa sổ 1 phút, 10 yêu cầu), phân vùng theo `ClientAddress.Resolve`, chỉ áp cho endpoint `cv.pdf` (không áp cho `cv/availability`), tách khỏi `public-read` (U2). Cấu hình đọc từ `appsettings` với kiểm hợp lệ khi khởi động: giá trị sai thì API không khởi động (NFR6.15).
- **Chuỗi tin cậy IP khách (khớp mã hiện có).** `ClientAddress.Resolve` của API chỉ đọc header `CF-Connecting-IP` và chỉ tin nó khi kết nối tới từ địa chỉ trong `ClientAddress__TrustedProxies` (hiện chỉ cloudflared `172.30.0.10`). Do đó: (1) route handler `/cv.pdf` của web chuyển nguyên giá trị `CF-Connecting-IP` nhận từ cloudflared sang API **dưới cùng tên header** (chỉ khi giá trị là địa chỉ IP hợp lệ; không hợp lệ hoặc vắng thì không gửi header), không dùng `X-Forwarded-For`; (2) Infrastructure Design cấp cho web một địa chỉ tĩnh trong mạng Compose (vd. `172.30.0.14`) và thêm vào `ClientAddress__TrustedProxies` của api; (3) web không đọc địa chỉ ngang hàng (Next.js route handler không thấy), nên tính tin cậy của header dựa vào ràng buộc cấu hình: web không publish port và chỉ cloudflared nhận lưu lượng ngoài (các dịch vụ kiểm tra như `smoke`, `lighthouse` không gửi header này). Test tích hợp: hai IP khác nhau gọi qua web, mỗi IP có hạn mức riêng; yêu cầu tự đặt `CF-Connecting-IP` tới API trực tiếp từ container không tin cậy bị bỏ qua.
- 429 `rate_limited` với `Retry-After` được web chuyển nguyên vẹn tới trình duyệt.
- Kết hợp single-flight (PD4) nên một khách không thể cạn CPU bằng sinh PDF.

## SD5. Tham số và phản hồi của `cv.pdf`

Phục vụ NFR6.30, NFR7.5.

- Web: `lang` chỉ chấp nhận `en`/`vi` (khác thì 400 `validation_failed` từ chính route handler, không gọi API); `utm_campaign` được chuẩn hóa theo PS34 (cắt 64 ký tự, ký tự cho phép `[A-Za-z0-9._-]`, khác thì bỏ) trước khi chuyển; `utm_campaign` không ảnh hưởng nội dung hay tên tệp.
- API: phản hồi `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="<ten-ascii>.pdf"` (tên cố định theo ngôn ngữ, ví dụ `cv-en.pdf`), `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`.
- Sự kiện `CvDownloaded` (PS33) chứa `utm_campaign` đã chuẩn hóa; U3 không lưu nó ở nơi khác (NFR7.5).

## SD6. Bên thứ ba, cookie và quyền riêng tư

Phục vụ NFR6.31, NFR7.1, NFR7.3, NFR7.4, NFR7.5.

- Không đặt cookie: web không gọi `cookies().set`; `Set-Cookie` không xuất hiện ở bất kỳ phản hồi nào (test). Umami cấu hình chế độ không cookie.
- Script ngoài duy nhất: Umami, nạp từ `UMAMI_SCRIPT_ORIGIN` khi cả ID website và địa chỉ được cấu hình (PS27); thiếu thì không chèn thẻ.
- `utm_campaign` hợp lệ lưu ở `sessionStorage` (PS28), không ở cookie hay máy chủ.
- **Logger của web** (`apps/web/src/lib/logger.ts`, Q4 = A): mỗi dòng JSON có `ts`, `level`, `service: "web"`, `msg`, `traceId` và các trường ngữ cảnh thuộc danh sách cho phép (`route`, `status`, `durationMs`, `cache`, `tagCount`). Trường ngoài danh sách bị loại. Không ghi IP, `Cookie`, `X-Signature`, khóa, chuỗi truy vấn `utm_*`, thân yêu cầu (NFR7.4). Warning trở lên gửi Seq qua `fetch` bất đồng bộ (chờ 5 giây, lỗi nuốt, không chặn dựng trang). Test log với yêu cầu mẫu có `utm_campaign`, `Cookie`, chữ ký, khẳng định không xuất hiện.
- Log API về U3 theo cùng quy tắc (không ghi IP thô, theo NFR7.1/NFR7.3 đã có).

## Mối đe dọa → biện pháp

| Mối đe dọa | Biện pháp thiết kế |
|---|---|
| XSS qua Markdown/MDX | SD2 và nonce CSP SD1 |
| Phát lại hoặc giả lệnh làm mới | SD3 (HMAC có dấu thời gian, 60 giây, chặn ở biên hai lớp) |
| Cạn CPU bằng tải CV | SD4 và PD4 |
| Clickjacking | SD1 (`frame-ancestors 'none'`) |
| Tham số lạ qua `cv.pdf` | SD5 |
| Lộ dữ liệu khách trong log | SD6 |

## Assumptions & Open Questions

### Assumptions

- Next.js 16.4 đọc nonce từ header `Content-Security-Policy` của yêu cầu và gắn vào script nó sinh ra như U1 đang chạy; được xác nhận bằng test header và Playwright ở Code Generation. [assumption]
- Phân biệt yêu cầu qua Tunnel bằng header `CF-Connecting-IP`/`CF-Ray` và `Host` (SD3) là lớp phụ; lớp chính là cấu hình ingress ở Infrastructure Design. [assumption]
- Web nhận `CF-Connecting-IP` chỉ từ cloudflared vì không có đường vào nào khác từ ngoài mạng Compose (không publish port); địa chỉ tĩnh của web và việc thêm vào `TrustedProxies` làm ở Infrastructure Design. [assumption]

### Open questions

- Hostname nội bộ của web trong mạng Compose và cách API gọi tới web chốt ở Infrastructure Design.

## Sources

- `construction/u3-public-site/nfr-requirements/security-requirements.md`
- `construction/u3-public-site/functional-design/functional-spec.md` (PS11, PS22, PS27–PS29, PS33, PS34)
- `construction/u3-public-site/nfr-design/nfr-design-questions.md` (Q1, Q3, Q4)
- `apps/web/src/proxy.ts`, `apps/web/src/lib/security-headers.ts`
