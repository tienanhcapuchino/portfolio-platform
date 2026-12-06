# Performance Design – u3-public-site

Đầu vào: `nfr-requirements/performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-design/functional-spec.md`, và các quyết định ở `nfr-design-questions.md` (Q1–Q6). Tài liệu này mô tả mẫu thiết kế, không phải mã hoàn chỉnh.

## 1. Kiến trúc cache của web (PD1)

Phục vụ NFR1.1, NFR1.10, NFR1.13, NFR2.1, NFR2.2, NFR2.3.

- **Hai lớp.** (a) Cache dữ liệu của Next.js: mọi lời gọi API của web là `fetch` có thẻ (`tags`) và `revalidate: 60` (thời gian sống an toàn 60 giây, PS21). (b) Không cache HTML toàn trang: do CSP dùng nonce theo từng yêu cầu (Q1 = A, xem SD1), mỗi trang được dựng động cho mỗi yêu cầu từ dữ liệu đã cache ở lớp (a). Dựng HTML từ dữ liệu cache chỉ tốn CPU nhẹ (thành phần máy chủ, không gọi mạng).
- **Thẻ.** Tám thẻ của PS21: `projects`, `posts`, `profile`, `pages`, `rss`, `sitemap`, `project:<slug>`, `post:<slug>`. Mỗi hàm lấy dữ liệu (`getProjects`, `getProject(slug)`…) gắn đúng thẻ theo bảng PS37; không nơi nào khác gọi `fetch` tới API.
- **Làm mới.** `/internal/revalidate` (PS22) gọi `revalidateTag(tag, { expire: 0 })` cho từng thẻ trong thân lệnh (hết hạn ngay; xem SD3). Lần yêu cầu kế tiếp lấy dữ liệu mới và dựng lại, nên NFR2 không bị người xem đầu tiên nhận bản cũ. Không có HTML cache cần làm mới thêm, nên `revalidatePath` không dùng và trường `paths` bị bỏ qua. Test NFR2.2 ở Code Generation kiểm: sau lệnh làm mới, yêu cầu kế tiếp nhận dữ liệu mới. Cách gọi chính xác trên Next.js 16.4 (chữ ký `revalidateTag`, cơ chế `fetch` có thẻ, `AbortSignal` không hủy việc làm mới nền) được kiểm bằng một spike đầu Code Generation trước khi viết phần còn lại; nếu khác thiết kế thì chỉnh tài liệu này.
- **Bản dữ liệu tốt cuối (last-good) khi lỗi.** Cơ chế phục vụ bản cũ khi API lỗi KHÔNG dựa vào cache của Next.js (vì `expire: 0` xóa bản cũ và bộ ngắt mạch chạy trước `fetch`). `apiFetch` giữ một kho trong bộ nhớ tiến trình: khóa = URL, giá trị = phản hồi thành công gần nhất (tối đa 200 mục, bỏ mục cũ nhất). Lỗi (hết thời gian, mạng, 5xx) hoặc mạch đang mở: trả mục last-good nếu có và ghi log `outcome=fallback`; không có thì ném lỗi để trang trả 503 (NFR3.10, PS20). Bản làm mới nền do lần yêu cầu kế tiếp sau khi API hồi phục (nửa mở) thực hiện.
- **Bộ nhớ đệm không dùng chung** (Q6 = A): cache dữ liệu của Next.js nằm trong thư mục `.next/cache` (tmpfs của container, tính vào RAM, xem PD5) và kho last-good nằm trong heap; cả hai mất khi khởi động lại; yêu cầu đầu sau khi khởi động chậm hơn (đủ một lượt gọi API song song, ≤ 3 giây theo NFR2.2) rồi nhanh trở lại. Chấp nhận vì chỉ có một container web.
- **Sinh trước (warm-up).** Sau khi web khởi động, một tác vụ nền gọi nội bộ vào các điểm đọc chính (profile, danh sách dự án, bài viết nổi bật) để nạp cache, tránh để khách đầu tiên chịu độ trễ lạnh. Lỗi warm-up chỉ ghi log.

## 2. Ngân sách độ trễ và đo (PD2)

Phục vụ NFR1.13, NFR10.12, NFR9.3.

- Trang dựng động từ dữ liệu đã có (cache của Next.js hoặc last-good): p95 ≤ 200 ms ở 50 yêu cầu mỗi giây. Node chạy JavaScript trên một luồng, nên "1,5 CPU" thực chất tối đa khoảng 1 lõi: ở 50 rps mỗi yêu cầu chỉ được dùng **≤ 20 ms CPU** (trung bình). Ngân sách CPU mỗi yêu cầu: proxy (nonce, header, viết lại) ≤ 1 ms; lấy dữ liệu từ cache ≤ 2 ms; trang danh sách/trang chủ ≤ 10 ms; trang chi tiết có Markdown ≤ 15 ms (đã tính bộ đệm Markdown dưới đây); còn lại dự phòng.
- **Bộ đệm biên dịch Markdown (quyết định ngay, không để sau):** kết quả cây phần tử React của một nội dung Markdown được giữ trong LRU trong bộ nhớ, khóa = SHA-256 của nguồn Markdown + ngôn ngữ, tối đa 100 mục; vì nội dung đổi thì hash đổi nên không cần làm mới riêng. Nhờ đó chi phí phân tích Markdown chỉ phát sinh một lần mỗi nội dung.
- **Phương án dự phòng nếu số đo vẫn vượt 20 ms CPU:** (1) giảm bớt khối render động ở các trang nặng; (2) khi đó cần nới NFR1.13 hoặc đổi sang CSP băm (Q1 = B): cả hai thay đổi yêu cầu đã duyệt nên phải hỏi lại chủ dự án, không tự thực hiện.
- **Đo (sửa lại cho khả thi):** `proxy.ts` chạy trước khi dựng và Next.js không cung cấp điểm cuối phản hồi hay trạng thái cache của `fetch` cho mã ứng dụng, nên web không ghi `durationMs` hay `cache` theo từng yêu cầu trang. Thay vào đó: (a) `scripts/measure-web.ps1` (mới ở U3) chạy tải 50 rps trong 60 giây từ một container trong mạng Compose và tính p95 từ thời gian phía máy khách; (b) `apiFetch` ghi log mỗi lời gọi API gồm `apiDurationMs`, `outcome` (`ok`, `retry`, `fallback`, `breaker-open`) và `route` (LC7, NFR10.12); (c) `docker stats` ghi CPU. Không đưa vào `verify.ps1` (phụ thuộc máy). Do đó NFR1.13 đo ở phía máy khách trong mạng Compose, không phải đo ở máy chủ.

## 3. Chống dồn tải khi API ngừng (PD3)

Phục vụ NFR3.1, NFR3.6, NFR3.9, NFR3.10, NFR3.12.

- Mọi lời gọi **đọc dữ liệu nội dung** của web đi qua một hàm `apiFetch` duy nhất (LC3): thời gian chờ 2 giây (`AbortSignal.timeout`), thử lại một lần sau 200 ms chỉ khi lỗi mạng, hết thời gian hoặc 5xx (không thử lại 4xx), và hạn tổng của lần dựng 4,5 giây (một `AbortController` chung cho các lời gọi song song của trang). Ngoại lệ có chủ đích duy nhất là LC5 (`/cv.pdf`, PD4): không đi qua `apiFetch`, không tính vào bộ ngắt mạch, không dùng last-good.
- **Bộ ngắt mạch** trong bộ nhớ tiến trình: đếm lỗi liên tiếp (hết thời gian, mạng, 5xx); đạt 5 thì mở trong 10 giây: `apiFetch` không gọi mạng mà trả ngay mục last-good (PD1) nếu có, không có thì ném lỗi (trang 503); hết 10 giây cho qua một lời gọi thử (nửa mở), thành công thì đóng. Lỗi 4xx không tính. Vì last-good nằm trong `apiFetch` nên mạch mở không làm mất khả năng phục vụ bản cũ.
- Kết quả: khi API ngừng, 50 rps không tạo hơn 1 lời gọi thử mỗi 10 giây tới API, và các trang đã từng dựng thành công vẫn trả ngay từ last-good.
- Quy tắc này thay NFR1.4 và NFR3.3 của U1 cho các trang U3 (trang không còn trả 200 "unavailable": trả last-good hoặc 503), như đã ghi ở NFR3.10.

## 4. Tải CV PDF (PD4)

Phục vụ NFR1.14, NFR1.15, NFR1.16, NFR1.17, NFR1.18, NFR9.15, NFR9.16.

- **Đường đi (Q3 = A).** Trình duyệt → `GET /cv.pdf?lang=` của web (route handler cùng nguồn gốc) → `GET /api/public/cv.pdf` của API trong mạng Compose. Route handler chuyển tiếp luồng, đặt thời gian chờ riêng 12 giây (lớn hơn thời gian sinh tối đa 10 giây của NFR1.18 và độc lập với 2 giây của `apiFetch`), không thử lại (tránh sinh hai lần), chuyển tiếp mã 4xx/429/422 và các header liên quan nguyên vẹn, thêm `Cache-Control: no-store` (NFR1.17), và chuyển nguyên header `CF-Connecting-IP` (khi là IP hợp lệ) sang API theo chuỗi tin cậy ở SD4 (NFR6.8) để giới hạn tần suất ở API đếm đúng từng khách.
- **Một lần sinh mỗi ngôn ngữ.** API giữ một `ConcurrentDictionary<string, Lazy<Task<CvDocument>>>` theo ngôn ngữ (`en`, `vi`): yêu cầu đến sau chờ cùng `Task` của lần đang sinh (single-flight). `CvDocument` = { dấu nhận dạng, byte PDF, tên tệp }.
- **Dấu nhận dạng.** SHA-256 của chuỗi chuẩn hóa các trường dùng để sinh PDF (Profile, Experience, Skill đã lọc theo ngôn ngữ, thứ tự và số lượng); tính bằng một truy vấn đọc (chỉ các cột cần). Mỗi yêu cầu `cv.pdf` tính dấu (rẻ, một truy vấn); khác dấu của mục trong bộ nhớ thì sinh lại. Vì không dựa vào `updated_at`, xóa hay đổi thứ tự cũng đổi dấu.
- **Bộ nhớ.** Tối đa hai mục (mỗi ngôn ngữ một), thay mục cũ khi dấu đổi; không tăng theo số lượt tải (NFR9.16).
- **Thời gian chờ và lỗi (NFR1.18).** QuestPDF sinh đồng bộ và không tôn trọng `CancellationToken`, nên sinh chạy bằng `Task.Run(...)` rồi `WaitAsync(TimeSpan.FromSeconds(10))`, không dùng token của yêu cầu HTTP (lần sinh dùng chung giữa nhiều yêu cầu). Hết hạn hoặc lỗi: loại mục khỏi từ điển (không cache lỗi; công việc nền còn chạy tiếp được chặn bởi một cổng `SemaphoreSlim(1)` toàn cục nên không dồn nhiều lần sinh bị treo), trả 500 `internal_error` (C10); các yêu cầu đang chờ cùng lần sinh nhận cùng lỗi, không treo.
- **Bộ nhớ khi sinh (NFR9.15).** QuestPDF sinh vào `byte[]` trong bộ nhớ; tài liệu một trang A4 nhỏ hơn 1 MB; phông Be Vietnam Pro nạp một lần khi khởi động (`FontManager.RegisterFont`) từ tệp trong ảnh Docker.
- **Giấy phép và phụ thuộc gốc (NFR12.15).** Đã kiểm trang giấy phép chính thức của QuestPDF (xem `nfr-design-questions.md`, Q5): bản Community miễn phí cho cá nhân và tổ chức có doanh thu năm dưới 1.000.000 USD; dự án cá nhân đủ điều kiện. Thư viện dùng SkiaSharp với thư viện gốc Linux: ảnh API (chạy `read_only`, người dùng không phải root) cần các gói gốc tương ứng (ví dụ `libfontconfig1`); ghi lại để Infrastructure Design và Code Generation kiểm trên ảnh thật.
- **`cv/availability` (NFR1.16).** Cùng điều kiện PS14 chạy trên dữ liệu, không sinh PDF; một truy vấn đọc, trả `{en, vi}`; p95 ≤ 300 ms (NFR1.2).

## 5. Tài nguyên (PD5)

Phục vụ NFR9.1, NFR9.14, NFR9.15, NFR9.17.

- Web giữ `mem_limit: 448m`, `cpus: 1.5`. Compose hiện đặt `.next/cache` là tmpfs (RAM, tính vào `mem_limit`) và container `read_only`. Ngân sách RAM của container: heap Node `--max-old-space-size=224` (đặt qua `NODE_OPTIONS`) + bộ nhớ ngoài heap của Node (~80 MB) + tmpfs `.next/cache` có `size=64m` (Infrastructure Design đặt `size` trong Compose) + `/tmp` nhỏ, tổng ≤ 380 MB, chừa dự phòng khoảng 68 MB dưới 448 MB. NFR9.17 do đó đo bằng `docker stats` của cả container (gồm tmpfs): ≤ 380 MB và không khởi động lại. Kho last-good (≤ 200 mục) và LRU Markdown (≤ 100 mục) nằm trong heap, kích thước nhỏ.
- API giữ 448 MB. PDF và hai mục cache chiếm vài MB; đỉnh khi sinh ≤ 64 MB (NFR9.15) được kiểm bằng `docker stats`.
- Giới hạn Lighthouse (service `lighthouse` 1536 MB) giữ nguyên.

## 6. Hiệu năng phía trình duyệt (PD6)

Phục vụ NFR1.11, NFR1.12.

- Mọi trang là thành phần máy chủ; chỉ các thành phần tương tác của PS30 là `'use client'` (chuyển sáng/tối, menu ngăn, nút tải CV, lọc tag). Markdown không gửi thư viện biên dịch xuống trình duyệt.
- Ngân sách JS mỗi trang ≤ 150 KB đã nén, kiểm bằng `scripts/check-bundle-size.ps1` (mới ở U3) đọc kích thước theo route từ kết quả `next build` và thất bại khi vượt; gắn vào `verify.ps1`.
- Phông: `geist` tự lưu qua `next/font` (không gọi bên thứ ba); ảnh dùng `next/image` với kích thước khai báo để tránh dịch chuyển bố cục; script Umami nạp `async`, không chặn dựng trang.
- Lighthouse: chạy bằng service `lighthouse` hiện có, hồ sơ điện thoại, ba lần mỗi trang lấy trung vị, năm trang (NFR1.11).

## Assumptions & Open Questions

### Assumptions

- Dựng HTML động cho mỗi yêu cầu vẫn đạt p95 ≤ 200 ms ở 50 rps với ≤ 20 ms CPU mỗi yêu cầu (mục 2); chưa đo, đo ở Code Generation; không đạt thì áp phương án dự phòng ở mục 2 (cần hỏi lại chủ dự án). [assumption]
- Warm-up khi khởi động, `--max-old-space-size=224` và tmpfs 64 MB là đề xuất của bước này. [assumption]
- Hành vi chính xác của `revalidateTag(tag, { expire: 0 })`, cache `fetch` có thẻ và việc hủy bằng `AbortSignal` trên Next.js 16.4 chưa được kiểm với tài liệu chính thức trong bước này (công cụ tra tài liệu thư viện không dùng được); kiểm bằng spike đầu Code Generation. [assumption]
- `scripts/measure-web.ps1` và `scripts/check-bundle-size.ps1` là script mới do Code Generation viết. [assumption]

### Open questions

- Kết quả spike Next.js 16.4 và số đo CPU mỗi yêu cầu ở Code Generation có thể buộc điều chỉnh tài liệu này.

## Sources

- `construction/u3-public-site/nfr-requirements/performance-requirements.md`, `tech-stack-decisions.md`
- `construction/u3-public-site/functional-design/functional-spec.md` (PS14, PS20–PS22, PS30, PS36, PS37)
- `construction/u3-public-site/nfr-design/nfr-design-questions.md` (Q1, Q3, Q6)
- `apps/web/src/proxy.ts`
