# Câu hỏi thiết kế NFR – u3-public-site

Đầu vào: `nfr-requirements/*` và `functional-design/*` của U3, cùng mã hiện có của U1 (`apps/web/src/proxy.ts`, `apps/web/src/lib/security-headers.ts`). Trả lời bằng cách điền chữ cái vào dòng trả lời của từng câu.

## Câu 1. Chính sách CSP: nonce theo từng yêu cầu hay băm cố định?

Phát hiện khi đọc mã: U1 đã chạy CSP **nonce theo từng yêu cầu** trong `proxy.ts` (mỗi yêu cầu một nonce, Next.js gắn nonce vào mọi script nó sinh ra). NFR6.26 của U3 (đã duyệt) lại ghi "băm SHA-256, không nonce". Hai cách khác nhau về hệ quả:

- Nonce: trang phải dựng động cho mỗi yêu cầu (không dùng được bộ nhớ đệm toàn trang của Next.js); dữ liệu API vẫn được cache bằng `fetch` có thẻ và `revalidateTag`, nên yêu cầu NFR2 (nội dung mới ≤ 10 giây) vẫn đạt, và nhiệm vụ dựng HTML chỉ tốn CPU nhẹ. Đã chạy được trong U1, không có rủi ro khả thi.
- Băm: trang có thể được cache toàn bộ; nhưng các đoạn script nội tuyến Next.js sinh ra (dữ liệu nạp trang) thay đổi theo từng trang nên băm cố định có thể không khả thi; cần thử trên bản build thật và có thể phải nới `script-src`.

A. Giữ nonce theo từng yêu cầu như U1; sửa NFR6.26 thành "nonce, không `unsafe-inline`", đoạn sáng/tối chạy sớm cũng dùng nonce; đo lại NFR1.13 (p95 ≤ 200 ms) với trang dựng động. (Khuyến nghị)
B. Băm cố định, trang cache toàn bộ; thử trên bản build thật, không khả thi thì quay lại hỏi.
C. Nonce, nhưng nới NFR1.13 lên p95 ≤ 400 ms.
X. Other (please specify)

[Answer]: A

## Câu 2. Ánh xạ ngôn ngữ vào đường dẫn

Tiếng Anh ở `/`, tiếng Việt ở `/vi` (PS1: ngôn ngữ chỉ do đường dẫn quyết định).

A. Một cây `app/[locale]/...` với `locale` là `en` hoặc `vi`; `proxy.ts` viết lại (rewrite nội bộ) `/…` thành `/en/…` và giữ nguyên URL hiển thị; `/en/...` truy cập trực tiếp bị chuyển hướng 308 về `/...` để mỗi trang chỉ có một URL chuẩn. (Khuyến nghị)
B. Hai cây thư mục riêng `app/(en)/…` và `app/vi/…`, dùng chung thành phần; trùng lặp tệp trang.
C. Thư viện i18n (ví dụ `next-intl`) quản lý đường dẫn; thêm một phụ thuộc.
X. Other (please specify)

[Answer]: A

## Câu 3. Đường đi của `cv.pdf` từ trình duyệt tới API

API không publish port và không có host công khai riêng; trình duyệt chỉ nói chuyện với web.

A. Web có route handler `GET /cv.pdf` (cùng nguồn gốc) chuyển tiếp sang API trong mạng Compose, truyền luồng PDF về, đặt thời gian chờ riêng 12 giây cho lời gọi này (không dùng 2 giây của NFR3.10) và truyền địa chỉ khách theo quy tắc proxy tin cậy để giới hạn tần suất của API đếm đúng. (Khuyến nghị)
B. Cloudflare Tunnel định tuyến riêng `/api/public/cv.pdf` thẳng tới API; cần thêm route ingress cho API và CORS không cần (cùng host).
X. Other (please specify)

[Answer]: A

## Câu 4. Ghi log của web

A. Bộ ghi log nhỏ tự viết trong `apps/web/src/lib/logger.ts`: JSON ra console, lỗi Warning trở lên gửi Seq bằng `fetch` bất đồng bộ (chờ 5 giây, không chặn); không thêm phụ thuộc. (Khuyến nghị)
B. `pino` (JSON ra console) cộng `pino-seq` để gửi Seq; thêm hai phụ thuộc.
X. Other (please specify)

[Answer]: A

## Câu 5. Giấy phép QuestPDF và phông tiếng Việt cho CV

Đã tra trang chính thức: giấy phép QuestPDF Community (v3.0) miễn phí cho cá nhân và tổ chức có doanh thu năm dưới 1.000.000 USD, trong đó không áp dụng cho cơ quan nhà nước hay công ty niêm yết; dự án cá nhân này đủ điều kiện, và đã ghi vào assumption để rà soát lại nếu hoàn cảnh đổi.

A. Dùng QuestPDF Community với phông "Be Vietnam Pro" (OFL) đóng gói trong ảnh Docker của API (tệp phông nằm trong repo cùng giấy phép). (Khuyến nghị)
B. Dùng QuestPDF Community với phông "Noto Sans" (OFL, hỗ trợ tiếng Việt, dung lượng lớn hơn).
C. Bỏ QuestPDF, dùng PDFsharp/MigraDoc (MIT) để tránh điều khoản doanh thu; tự viết bố cục nhiều hơn.
X. Other (please specify)

[Answer]: A

## Câu 6. Thẻ cache và bộ nhớ đệm khi chạy nhiều tiến trình web

Hiện web chạy một container, một tiến trình, nên bộ nhớ đệm của Next.js nằm trong bộ nhớ/đĩa của container đó.

A. Giữ mặc định của Next.js (cache trên đĩa trong container, mất khi container khởi động lại, dựng lại khi có yêu cầu đầu); không thêm Redis. Chỉ một bản web chạy nên đủ. (Khuyến nghị)
B. Thêm bộ xử lý cache dùng chung (Redis) để giữ cache qua lần khởi động lại; thêm dịch vụ vào Compose.
X. Other (please specify)

[Answer]: A

## Nguồn tham chiếu

- `construction/u3-public-site/nfr-requirements/*`, `functional-design/*`
- `apps/web/src/proxy.ts`, `apps/web/src/lib/security-headers.ts`
- https://questpdf.com/license/community.html
- Giả định: giấy phép QuestPDF Community đủ điều kiện cho dự án cá nhân dưới 1.000.000 USD doanh thu; web chạy đúng một container nên không cần cache dùng chung.

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifacts?

Câu trả lời của bạn (đều theo khuyến nghị):

1. CSP: giữ nonce theo từng yêu cầu như U1 (không `unsafe-inline` cho script); NFR6.26 được sửa tương ứng; trang dựng động, dữ liệu cache bằng `fetch` có thẻ; đo lại p95 ≤ 200 ms.
2. Ngôn ngữ: cây `app/[locale]`, `proxy.ts` viết lại `/…` thành `/en/…`, `/en/...` trực tiếp chuyển 308 về `/...`.
3. `cv.pdf`: route handler của web chuyển tiếp sang API trong mạng Compose, chờ riêng 12 giây, truyền địa chỉ khách theo quy tắc proxy tin cậy.
4. Log web: bộ ghi log nhỏ tự viết, JSON ra console, Warning trở lên gửi Seq bất đồng bộ.
5. PDF: QuestPDF Community với phông Be Vietnam Pro (OFL) đóng gói trong ảnh API.
6. Cache: mặc định của Next.js trong container, không thêm Redis.

[Answer]: Looks correct
